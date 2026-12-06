import { randomUUID } from "node:crypto";
import { toPublicNote } from "../shared/anonymity.ts";
import { normalizeGoals } from "../shared/goals.ts";
import { LIMITS } from "../shared/limits.ts";
import { isPeriodKind, periodCopy, resolvePeriod } from "../shared/period.ts";
import { canAddNote, canEditBoard, canVote, isPhase, nextPhase, stepOf } from "../shared/phases.ts";
import { TEMPLATES, isTemplateId } from "../shared/templates.ts";
import { cleanBody, cleanLine } from "../shared/text.ts";
import type { BoardResponse, Goal, NoteRecord, PeriodKind, Phase, RevealView, StoryResponse } from "../shared/types.ts";
import { isTeamType, teamPreset } from "../shared/teams.ts";
import { bucketByKey, timelineBuckets } from "../shared/timeline.ts";
import { canCastVote } from "../shared/votes.ts";
import { acceptRewrite, keepOriginal, loadFacets, persistFacets, publicBrief } from "./facets.ts";
import {
  budgetDecision,
  composeReveal,
  fallbackReveal,
  hashIp,
  loadAiCounts,
  recordAiUse,
  resolveAiMode,
  revealInputFromNotes,
  type StoredReveal,
} from "./ai.ts";
import { getDb, withTx } from "./db.ts";
import { HttpError } from "./errors.ts";
import { isUuid, newToken, safeEqual } from "./tokens.ts";

type RoomRow = {
  id: string;
  teamName: string;
  phase: Phase;
  votesPerPerson: number;
  periodKind: PeriodKind;
  periodStart: unknown;
  periodEnd: unknown;
  isDemo: boolean;
  teamType: string;
  anonymousDefault: boolean;
  regenerateUsed: boolean;
  goalsAccepted: boolean;
  goals: unknown;
  joinToken: string;
  storyToken: string;
  adminToken: string;
};

function asIsoTime(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  return new Date(String(value)).toISOString();
}

function asIsoDate(value: unknown): string {
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}

function asGoals(value: unknown): Goal[] | null {
  if (!value) return null;
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  return normalizeGoals(parsed);
}

async function assertWriteRate(ipHash: string, action: string, limit: number, window: "hour" | "10min"): Promise<void> {
  const db = getDb();
  const rows = window === "hour"
    ? await db.sql<{ n: number }>`
        SELECT count(*)::int AS n FROM write_events
        WHERE ip_hash = ${ipHash} AND action = ${action} AND created_at > now() - interval '1 hour'`
    : await db.sql<{ n: number }>`
        SELECT count(*)::int AS n FROM write_events
        WHERE ip_hash = ${ipHash} AND action = ${action} AND created_at > now() - interval '10 minutes'`;
  if (Number(rows[0]?.n ?? 0) >= limit) {
    throw new HttpError(429, "Too many requests. Wait a moment and try again.", "RATE_LIMIT");
  }
  await db.sql`INSERT INTO write_events (ip_hash, action) VALUES (${ipHash}, ${action})`;
}

async function loadRoom(roomId: string): Promise<RoomRow> {
  const [room] = await getDb().sql<RoomRow>`
    SELECT id,
           team_name AS "teamName",
           phase,
           votes_per_person AS "votesPerPerson",
           period_kind AS "periodKind",
           period_start AS "periodStart",
           period_end AS "periodEnd",
           is_demo AS "isDemo",
           team_type AS "teamType",
           anonymous_default AS "anonymousDefault",
           regenerate_used AS "regenerateUsed",
           goals_accepted AS "goalsAccepted",
           goals,
           join_token AS "joinToken",
           story_token AS "storyToken",
           admin_token AS "adminToken"
    FROM rooms WHERE id = ${roomId}
  `;
  if (!room) throw new HttpError(404, "Room not found.", "ROOM_NOT_FOUND");
  return room;
}

async function latestReveal(roomId: string): Promise<RevealView | null> {
  const [row] = await getDb().sql<{
    generation: number;
    source: RevealView["source"];
    message: string | null;
    payload: unknown;
  }>`
    SELECT generation, source, message, payload
    FROM ai_results WHERE room_id = ${roomId}
    ORDER BY generation DESC LIMIT 1
  `;
  if (!row) return null;
  const payload = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload;
  return { generation: Number(row.generation), source: row.source, message: row.message, payload };
}

export async function getBoard(roomId: string, viewerId: string): Promise<BoardResponse> {
  const room = await loadRoom(roomId);
  const db = getDb();
  const participants = await db.sql<{ displayName: string; isFacilitator: boolean; id: string }>`
    SELECT id, display_name AS "displayName", is_facilitator AS "isFacilitator"
    FROM participants WHERE room_id = ${roomId}
    ORDER BY is_facilitator DESC, created_at ASC
  `;
  const viewer = participants.find((person) => person.id === viewerId);
  if (!viewer) throw new HttpError(403, "Join this room to see the board.", "NOT_A_PARTICIPANT");
  const columns = await db.sql<{ id: string; title: string; position: number }>`
    SELECT id, title, position FROM columns WHERE room_id = ${roomId} ORDER BY position ASC, id ASC
  `;
  const noteRows = await db.sql<{
    id: string;
    columnId: string;
    columnTitle: string;
    body: string;
    anonymous: boolean;
    createdAt: unknown;
    occurredOn: unknown;
    authorId: string | null;
    authorName: string | null;
  }>`
    SELECT n.id,
           n.column_id AS "columnId",
           c.title AS "columnTitle",
           n.body,
           n.anonymous,
           n.created_at AS "createdAt",
           n.occurred_on AS "occurredOn",
           n.author_id AS "authorId",
           p.display_name AS "authorName"
    FROM notes n
    JOIN columns c ON c.id = n.column_id
    LEFT JOIN participants p ON p.id = n.author_id
    WHERE n.room_id = ${roomId}
    ORDER BY n.created_at ASC, n.id ASC
  `;
  const voteRows = await db.sql<{ id: string; noteId: string; participantId: string }>`
    SELECT id, note_id AS "noteId", participant_id AS "participantId"
    FROM votes WHERE room_id = ${roomId}
  `;
  const votesByNote = new Map<string, { count: number; mine: string[] }>();
  let yourVotesUsed = 0;
  for (const vote of voteRows) {
    const entry = votesByNote.get(vote.noteId) ?? { count: 0, mine: [] };
    entry.count += 1;
    if (vote.participantId === viewerId) {
      entry.mine.push(vote.id);
      yourVotesUsed += 1;
    }
    votesByNote.set(vote.noteId, entry);
  }
  const records: NoteRecord[] = noteRows.map((note) => {
    const votes = votesByNote.get(note.id);
    return {
      id: note.id,
      columnId: note.columnId,
      columnTitle: note.columnTitle,
      body: note.body,
      anonymous: note.anonymous,
      createdAt: asIsoTime(note.createdAt),
      authorId: note.authorId,
      authorName: note.authorName,
      voteCount: votes?.count ?? 0,
    };
  });
  const period = periodCopy(room.periodKind, asIsoDate(room.periodStart), asIsoDate(room.periodEnd));
  const facets = await loadFacets(roomId, period, noteRows.map((note) => ({
    id: note.id,
    body: note.body,
    anonymous: note.anonymous,
    authorName: note.anonymous ? null : note.authorName,
    occurredOn: note.occurredOn ? asIsoDate(note.occurredOn) : null,
  })));
  return {
    aiMode: resolveAiMode(),
    you: { displayName: viewer.displayName, isFacilitator: viewer.isFacilitator },
    room: {
      id: room.id,
      teamName: room.teamName,
      phase: room.phase,
      step: stepOf(room.phase),
      votesPerPerson: room.votesPerPerson,
      period,
isDemo: room.isDemo,
      readOnly: false,
      teamType: room.teamType || "software",
      anonymousDefault: Boolean(room.anonymousDefault),
      regenerateUsed: room.regenerateUsed,
      goalsAccepted: room.goalsAccepted,
      goals: asGoals(room.goals),
      joinPath: `/join/${room.joinToken}`,
      storyPath: `/story/${room.storyToken}`,
    },
    timeline: facets.timeline,
    milestones: facets.milestones,
    brief: facets.brief,
    participants: participants.map((person) => ({
      displayName: person.displayName,
      isFacilitator: person.isFacilitator,
    })),
    columns: columns.map((column) => ({ id: column.id, title: column.title, position: column.position })),
    notes: records.map((note) => {
      const pub = toPublicNote(note, viewerId, votesByNote.get(note.id)?.mine ?? []);
      const when = facets.whenById.get(note.id);
      return { ...pub, whenKey: when?.key ?? null, whenLabel: when?.label ?? null };
    }),
    yourVotesUsed,
    reveal: await latestReveal(roomId),
  };
}

async function requireFacilitator(roomId: string, viewerId: string): Promise<void> {
  const [row] = await getDb().sql<{ isFacilitator: boolean }>`
    SELECT is_facilitator AS "isFacilitator" FROM participants WHERE id = ${viewerId} AND room_id = ${roomId}
  `;
  if (!row?.isFacilitator) throw new HttpError(403, "Only the facilitator can do that.", "FACILITATOR_ONLY");
}

function assertDemoMutation(room: RoomRow, facilitator: boolean): void {
  if (room.isDemo && !facilitator) {
    throw new HttpError(403, "The demo room is read-only unless you have the facilitator link.", "DEMO_LOCKED");
  }
}

export async function createRoom(input: {
  teamName: unknown;
  facilitatorName: unknown;
  periodKind: unknown;
  teamType?: unknown;
  start?: unknown;
  end?: unknown;
  ipHash: string;
}): Promise<{ participantToken: string; adminPath: string; joinPath: string; storyPath: string; board: BoardResponse }> {
  const teamName = cleanLine(input.teamName, LIMITS.teamName);
  const facilitatorName = cleanLine(input.facilitatorName, LIMITS.displayName);
  if (!teamName) throw new HttpError(400, "Add a team name.", "TEAM_NAME");
  if (!facilitatorName) throw new HttpError(400, "Add your name.", "FACILITATOR_NAME");
  if (input.teamType !== undefined && !isTeamType(input.teamType)) throw new HttpError(400, "Choose a kind of team.", "TEAM_TYPE");
  const preset = teamPreset(input.teamType);
  if (!isPeriodKind(input.periodKind)) throw new HttpError(400, "Choose a period.", "PERIOD");
  if (!preset.periods.some((option) => option.kind === input.periodKind)) {
    throw new HttpError(400, "That period is not used for this kind of team.", "PERIOD");
  }
  const resolved = resolvePeriod(input.periodKind, {
    start: typeof input.start === "string" ? input.start : undefined,
    end: typeof input.end === "string" ? input.end : undefined,
  });
  if ("error" in resolved) throw new HttpError(400, resolved.error, "PERIOD");
  await assertWriteRate(input.ipHash, "create_room", LIMITS.roomCreatesPerHour, "hour");

  const roomId = randomUUID();
  const participantId = randomUUID();
  const participantToken = newToken();
  const adminToken = newToken();
  const joinToken = newToken();
  const storyToken = newToken();
  await withTx(async (client) => {
    await client.query(
      `INSERT INTO rooms (
         id, team_name, facilitator_name, period_kind, period_start, period_end,
         votes_per_person, admin_token, join_token, story_token, team_type, anonymous_default
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [roomId, teamName, facilitatorName, resolved.kind, resolved.start, resolved.end, LIMITS.defaultVotes, adminToken, joinToken, storyToken, preset.id, preset.anonymousDefault],
    );
    await client.query(
      `INSERT INTO participants (id, room_id, display_name, participant_token, is_facilitator)
       VALUES ($1,$2,$3,$4,true)`,
      [participantId, roomId, facilitatorName, participantToken],
    );
    for (const [index, column] of preset.columns.entries()) {
      await client.query(
        `INSERT INTO columns (id, room_id, title, position) VALUES ($1,$2,$3,$4)`,
        [randomUUID(), roomId, column.title, index],
      );
    }
  });
  const board = await getBoard(roomId, participantId);
  return {
    participantToken,
    adminPath: `/admin/${adminToken}`,
    joinPath: `/join/${joinToken}`,
    storyPath: `/story/${storyToken}`,
    board,
  };
}

export async function joinPreview(joinToken: string): Promise<{
  teamName: string;
  headerPeriod: string;
  phase: Phase;
  participantCount: number;
  isDemo: boolean;
}> {
  const [room] = await getDb().sql<{
    id: string;
    teamName: string;
    phase: Phase;
    periodKind: PeriodKind;
    periodStart: unknown;
    periodEnd: unknown;
    isDemo: boolean;
  }>`
    SELECT id, team_name AS "teamName", phase, period_kind AS "periodKind",
           period_start AS "periodStart", period_end AS "periodEnd", is_demo AS "isDemo"
    FROM rooms WHERE join_token = ${joinToken}
  `;
  if (!room) throw new HttpError(404, "That join link doesn't match a room.", "JOIN_NOT_FOUND");
  const [count] = await getDb().sql<{ n: number }>`
    SELECT count(*)::int AS n FROM participants WHERE room_id = ${room.id}
  `;
  const period = periodCopy(room.periodKind, asIsoDate(room.periodStart), asIsoDate(room.periodEnd));
  return {
    teamName: room.teamName,
    headerPeriod: period.headerPeriod,
    phase: room.phase,
    participantCount: Number(count?.n ?? 0),
    isDemo: room.isDemo,
  };
}

export async function joinRoom(joinToken: string, displayName: unknown, ipHash: string): Promise<{
  participantToken: string;
  board: BoardResponse;
}> {
  const name = cleanLine(displayName, LIMITS.displayName);
  if (!name) throw new HttpError(400, "Add the name you want the team to see.", "DISPLAY_NAME");
  const [room] = await getDb().sql<{ id: string; isDemo: boolean }>`
    SELECT id, is_demo AS "isDemo" FROM rooms WHERE join_token = ${joinToken}
  `;
  if (!room) throw new HttpError(404, "That join link doesn't match a room.", "JOIN_NOT_FOUND");
  await assertWriteRate(ipHash, "join", LIMITS.joinsPerHour, "hour");
  const [count] = await getDb().sql<{ n: number }>`
    SELECT count(*)::int AS n FROM participants WHERE room_id = ${room.id}
  `;
  const cap = room.isDemo ? LIMITS.demoMaxParticipants : LIMITS.maxParticipants;
  if (Number(count?.n ?? 0) >= cap) throw new HttpError(409, "This room is full.", "ROOM_FULL");
  const participantId = randomUUID();
  const participantToken = newToken();
  await getDb().sql`
    INSERT INTO participants (id, room_id, display_name, participant_token, is_facilitator)
    VALUES (${participantId}, ${room.id}, ${name}, ${participantToken}, false)
  `;
  await getDb().sql`UPDATE rooms SET updated_at = now() WHERE id = ${room.id}`;
  return { participantToken, board: await getBoard(room.id, participantId) };
}

export async function openAdmin(adminToken: string): Promise<{ participantToken: string; board: BoardResponse }> {
  const [room] = await getDb().sql<{ id: string; adminToken: string }>`
    SELECT id, admin_token AS "adminToken" FROM rooms WHERE admin_token = ${adminToken}
  `;
  if (!room || !safeEqual(room.adminToken, adminToken)) {
    throw new HttpError(404, "That facilitator link doesn't match a room.", "ADMIN_NOT_FOUND");
  }
  const [facilitator] = await getDb().sql<{ id: string; token: string }>`
    SELECT id, participant_token AS token
    FROM participants WHERE room_id = ${room.id} AND is_facilitator = true
    LIMIT 1
  `;
  if (!facilitator) throw new HttpError(500, "This room has no facilitator.", "NO_FACILITATOR");
  return { participantToken: facilitator.token, board: await getBoard(room.id, facilitator.id) };
}

async function viewer(roomId: string, participantToken: string): Promise<{ id: string; isFacilitator: boolean }> {
  if (!isUuid(roomId)) throw new HttpError(404, "Room not found.", "ROOM_NOT_FOUND");
  const [row] = await getDb().sql<{ id: string; isFacilitator: boolean; roomId: string }>`
    SELECT id, is_facilitator AS "isFacilitator", room_id AS "roomId"
    FROM participants WHERE participant_token = ${participantToken}
  `;
  if (!row || row.roomId !== roomId) throw new HttpError(401, "Join the room again to continue.", "AUTH");
  return row;
}

export async function boardForToken(roomId: string, participantToken: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  return getBoard(roomId, person.id);
}

function whenDate(room: RoomRow, when: unknown): string | null {
  if (typeof when !== "string" || !when) return null;
  const period = periodCopy(room.periodKind, asIsoDate(room.periodStart), asIsoDate(room.periodEnd));
  return bucketByKey(timelineBuckets(period), when)?.start ?? null;
}

export async function addNote(roomId: string, participantToken: string, body: {
  columnId?: unknown;
  body?: unknown;
  anonymous?: unknown;
  when?: unknown;
}, ipHash: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (!canAddNote(room.phase)) throw new HttpError(409, "Notes are closed. The room has moved on.", "PHASE");
  if (typeof body.columnId !== "string" || !isUuid(body.columnId)) {
    throw new HttpError(400, "Choose a column.", "COLUMN");
  }
  const text = cleanBody(body.body, LIMITS.noteBody);
  if (!text) throw new HttpError(400, `Write a note up to ${LIMITS.noteBody} characters.`, "NOTE_BODY");
  const anonymous = body.anonymous === true;
  await assertWriteRate(ipHash, "note", LIMITS.notesPer10Min, "10min");
  const [count] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM notes WHERE room_id = ${roomId}`;
  if (Number(count?.n ?? 0) >= LIMITS.maxNotes) throw new HttpError(409, "This board is full.", "NOTE_CAP");
  const [column] = await getDb().sql<{ id: string }>`
    SELECT id FROM columns WHERE id = ${body.columnId} AND room_id = ${roomId}
  `;
  if (!column) throw new HttpError(404, "That column isn't on this board.", "COLUMN");
  const occurred = whenDate(room, body.when);
  const noteId = randomUUID();
  await getDb().sql`
    INSERT INTO notes (id, room_id, column_id, body, anonymous, author_id, occurred_on)
    VALUES (${noteId}, ${roomId}, ${body.columnId}, ${text}, ${anonymous}, ${person.id}, ${occurred})
  `;
  if (occurred && typeof body.when === "string") {
    await getDb().sql`
      INSERT INTO note_placements (note_id, room_id, bucket_key, origin)
      VALUES (${noteId}, ${roomId}, ${body.when}, 'author')
    `;
  }
  await getDb().sql`UPDATE rooms SET updated_at = now() WHERE id = ${roomId}`;
  return getBoard(roomId, person.id);
}

export async function deleteNote(roomId: string, participantToken: string, noteId: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (!canAddNote(room.phase)) throw new HttpError(409, "Notes are closed.", "PHASE");
  if (!isUuid(noteId)) throw new HttpError(404, "Note not found.", "NOTE_NOT_FOUND");
  const [note] = await getDb().sql<{ authorId: string | null }>`
    SELECT author_id AS "authorId" FROM notes WHERE id = ${noteId} AND room_id = ${roomId}
  `;
  if (!note) throw new HttpError(404, "Note not found.", "NOTE_NOT_FOUND");
  if (note.authorId !== person.id) throw new HttpError(403, "You can only remove your own notes.", "NOT_AUTHOR");
  await getDb().sql`DELETE FROM notes WHERE id = ${noteId}`;
  await getDb().sql`UPDATE rooms SET updated_at = now() WHERE id = ${roomId}`;
  return getBoard(roomId, person.id);
}

export async function addColumn(roomId: string, participantToken: string, title: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (!canEditBoard(room.phase)) throw new HttpError(409, "Columns lock once voting starts.", "PHASE");
  const name = cleanLine(title, LIMITS.columnTitle);
  if (!name) throw new HttpError(400, "Name the column.", "COLUMN_TITLE");
  const [count] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM columns WHERE room_id = ${roomId}`;
  if (Number(count?.n ?? 0) >= LIMITS.maxColumns) throw new HttpError(409, "Eight columns is the limit.", "COLUMN_CAP");
  const [max] = await getDb().sql<{ n: number }>`SELECT coalesce(max(position), -1)::int AS n FROM columns WHERE room_id = ${roomId}`;
  await getDb().sql`
    INSERT INTO columns (id, room_id, title, position) VALUES (${randomUUID()}, ${roomId}, ${name}, ${Number(max?.n ?? -1) + 1})
  `;
  await getDb().sql`UPDATE rooms SET updated_at = now() WHERE id = ${roomId}`;
  return getBoard(roomId, person.id);
}

export async function renameColumn(roomId: string, participantToken: string, columnId: string, title: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (!canEditBoard(room.phase)) throw new HttpError(409, "Columns lock once voting starts.", "PHASE");
  const name = cleanLine(title, LIMITS.columnTitle);
  if (!name) throw new HttpError(400, "Name the column.", "COLUMN_TITLE");
  if (!isUuid(columnId)) throw new HttpError(404, "Column not found.", "COLUMN");
  const [column] = await getDb().sql<{ id: string }>`
    UPDATE columns SET title = ${name} WHERE id = ${columnId} AND room_id = ${roomId} RETURNING id
  `;
  if (!column) throw new HttpError(404, "Column not found.", "COLUMN");
  await getDb().sql`UPDATE rooms SET updated_at = now() WHERE id = ${roomId}`;
  return getBoard(roomId, person.id);
}

export async function deleteColumn(roomId: string, participantToken: string, columnId: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (!canEditBoard(room.phase)) throw new HttpError(409, "Columns lock once voting starts.", "PHASE");
  if (!isUuid(columnId)) throw new HttpError(404, "Column not found.", "COLUMN");
  const [count] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM columns WHERE room_id = ${roomId}`;
  if (Number(count?.n ?? 0) <= 1) throw new HttpError(409, "Keep at least one column.", "LAST_COLUMN");
  const [notes] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM notes WHERE column_id = ${columnId}`;
  if (Number(notes?.n ?? 0) > 0) throw new HttpError(409, "Move or remove the notes before deleting this column.", "COLUMN_NONEMPTY");
  const [removed] = await getDb().sql<{ id: string }>`
    DELETE FROM columns WHERE id = ${columnId} AND room_id = ${roomId} RETURNING id
  `;
  if (!removed) throw new HttpError(404, "Column not found.", "COLUMN");
  return getBoard(roomId, person.id);
}

export async function applyTemplate(roomId: string, participantToken: string, templateId: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (!canEditBoard(room.phase)) throw new HttpError(409, "Columns lock once voting starts.", "PHASE");
  if (!isTemplateId(templateId)) throw new HttpError(400, "Choose a template.", "TEMPLATE");
  const [notes] = await getDb().sql<{ n: number }>`SELECT count(*)::int AS n FROM notes WHERE room_id = ${roomId}`;
  if (Number(notes?.n ?? 0) > 0) {
    throw new HttpError(409, "You can change the template before any notes are added.", "TEMPLATE_LOCKED");
  }
  const titles = TEMPLATES[templateId];
  await withTx(async (client) => {
    await client.query("DELETE FROM columns WHERE room_id = $1", [roomId]);
    for (const [index, title] of titles.entries()) {
      await client.query(
        "INSERT INTO columns (id, room_id, title, position) VALUES ($1,$2,$3,$4)",
        [randomUUID(), roomId, title, index],
      );
    }
    await client.query("UPDATE rooms SET updated_at = now() WHERE id = $1", [roomId]);
  });
  return getBoard(roomId, person.id);
}

export async function setVotesPerPerson(roomId: string, participantToken: string, value: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (!canEditBoard(room.phase)) throw new HttpError(409, "Dots lock once voting starts.", "PHASE");
  const votes = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(votes) || votes < LIMITS.votesMin || votes > LIMITS.votesMax) {
    throw new HttpError(400, `Choose between ${LIMITS.votesMin} and ${LIMITS.votesMax} dots.`, "VOTES");
  }
  await getDb().sql`UPDATE rooms SET votes_per_person = ${votes}, updated_at = now() WHERE id = ${roomId}`;
  return getBoard(roomId, person.id);
}

async function saveReveal(roomId: string, generation: number, stored: StoredReveal): Promise<void> {
  const db = getDb();
  await db.sql`
    INSERT INTO ai_results (room_id, generation, source, message, model, payload)
    VALUES (
      ${roomId},
      ${generation},
      ${stored.source},
      ${stored.message},
      ${stored.model},
      ${JSON.stringify(stored.payload)}::jsonb
    )
  `;
  await db.sql`
    UPDATE rooms
    SET goals = ${JSON.stringify(stored.payload.goals)}::jsonb,
        regenerate_used = ${generation > 1},
        updated_at = now()
    WHERE id = ${roomId} AND goals_accepted = false
  `;
}

async function generateReveal(roomId: string, ipHash: string, generation: number): Promise<void> {
  const room = await loadRoom(roomId);
  const db = getDb();
  const noteRows = await db.sql<{
    id: string;
    columnId: string;
    columnTitle: string;
    body: string;
    anonymous: boolean;
    createdAt: unknown;
    authorId: string | null;
    authorName: string | null;
  }>`
    SELECT n.id, n.column_id AS "columnId", c.title AS "columnTitle", n.body, n.anonymous,
           n.created_at AS "createdAt", n.author_id AS "authorId",
           CASE WHEN n.anonymous THEN NULL ELSE p.display_name END AS "authorName"
    FROM notes n
    JOIN columns c ON c.id = n.column_id
    LEFT JOIN participants p ON p.id = n.author_id
    WHERE n.room_id = ${roomId}
  `;
  const voteRows = await db.sql<{ noteId: string; n: number }>`
    SELECT note_id AS "noteId", count(*)::int AS n FROM votes WHERE room_id = ${roomId} GROUP BY note_id
  `;
  const counts = new Map(voteRows.map((row) => [row.noteId, Number(row.n)]));
  const records: NoteRecord[] = noteRows.map((note) => ({
    id: note.id,
    columnId: note.columnId,
    columnTitle: note.columnTitle,
    body: note.body,
    anonymous: note.anonymous,
    createdAt: asIsoTime(note.createdAt),
    authorId: note.anonymous ? null : note.authorId,
    authorName: note.anonymous ? null : note.authorName,
    voteCount: counts.get(note.id) ?? 0,
  }));
  const period = periodCopy(room.periodKind, asIsoDate(room.periodStart), asIsoDate(room.periodEnd));
  const preset = teamPreset(room.teamType);
  const input = { ...revealInputFromNotes(room.teamName, period, records), voice: preset.voice, audience: preset.briefAudience };
  let stored: StoredReveal;
  if (resolveAiMode() === "live") {
    const decision = budgetDecision(await loadAiCounts(roomId, ipHash));
    if (!decision.ok) stored = fallbackReveal(input, decision.message);
    else {
      await recordAiUse(roomId, ipHash);
      stored = await composeReveal(input);
    }
  } else {
    stored = await composeReveal(input);
  }
  await saveReveal(roomId, generation, stored);
  const dated = await getDb().sql<{ id: string; body: string; occurredOn: unknown }>`
    SELECT id, body, occurred_on AS "occurredOn" FROM notes WHERE room_id = ${roomId}
  `;
  await persistFacets({
    roomId,
    ipHash,
    period,
    teamName: room.teamName,
    themes: stored.payload.themes,
    notes: dated.map((note) => ({
      id: note.id,
      body: note.body,
      occurredOn: note.occurredOn ? asIsoDate(note.occurredOn) : null,
    })),
    goals: stored.payload.goals,
    audience: preset.briefAudience,
  });
}

export async function advancePhase(roomId: string, participantToken: string, target: unknown, ipHash: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (!isPhase(target)) throw new HttpError(400, "Choose the next step.", "PHASE");
  const next = nextPhase(room.phase);
  if (!next || target !== next) throw new HttpError(409, "The room can only move one step forward.", "PHASE");
  await getDb().sql`UPDATE rooms SET phase = ${next}, updated_at = now() WHERE id = ${roomId}`;
  if (next === "reveal") {
    const existing = await latestReveal(roomId);
    if (!existing) await generateReveal(roomId, ipHash, 1);
  }
  return getBoard(roomId, person.id);
}

export async function regenerate(roomId: string, participantToken: string, ipHash: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (room.phase !== "reveal") throw new HttpError(409, "Reveal the story before regenerating.", "PHASE");
  if (room.goalsAccepted) throw new HttpError(409, "Goals are already accepted.", "GOALS_ACCEPTED");
  if (room.regenerateUsed) throw new HttpError(409, "This room already regenerated once.", "REGENERATE_USED");
  const existing = await latestReveal(roomId);
  if (!existing) throw new HttpError(409, "Generate the story before regenerating.", "NO_REVEAL");
  if (existing.generation >= 2) throw new HttpError(409, "This room already regenerated once.", "REGENERATE_USED");
  await generateReveal(roomId, ipHash, existing.generation + 1);
  return getBoard(roomId, person.id);
}

export async function updateGoals(roomId: string, participantToken: string, goals: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (room.phase !== "reveal") throw new HttpError(409, "Goals appear after the reveal.", "PHASE");
  if (room.goalsAccepted) throw new HttpError(409, "Goals are already accepted.", "GOALS_ACCEPTED");
  const normalized = normalizeGoals(goals);
  if (!normalized) throw new HttpError(400, "Send exactly 3 goals with a title, detail, owner, and metric.", "GOALS");
  await getDb().sql`
    UPDATE rooms SET goals = ${JSON.stringify(normalized)}::jsonb, updated_at = now() WHERE id = ${roomId}
  `;
  return getBoard(roomId, person.id);
}

export async function acceptGoals(roomId: string, participantToken: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (room.phase !== "reveal") throw new HttpError(409, "Reveal the story before accepting goals.", "PHASE");
  const goals = asGoals(room.goals);
  if (!goals) throw new HttpError(409, "There are no goals to accept yet.", "NO_GOALS");
  await getDb().sql`UPDATE rooms SET goals_accepted = true, updated_at = now() WHERE id = ${roomId}`;
  return getBoard(roomId, person.id);
}

export async function castVote(roomId: string, participantToken: string, noteId: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (!canVote(room.phase)) throw new HttpError(409, "Voting isn't open.", "PHASE");
  if (typeof noteId !== "string" || !isUuid(noteId)) throw new HttpError(400, "Choose a note.", "NOTE");
  await withTx(async (client) => {
    await client.query("SELECT id FROM participants WHERE id = $1 FOR UPDATE", [person.id]);
    const used = await client.query(
      "SELECT count(*)::int AS n FROM votes WHERE participant_id = $1 AND room_id = $2",
      [person.id, roomId],
    );
    const count = Number(used.rows[0]?.n ?? 0);
    if (!canCastVote(count, room.votesPerPerson)) {
      throw new HttpError(409, "No dots left.", "VOTE_LIMIT");
    }
    const note = await client.query("SELECT id FROM notes WHERE id = $1 AND room_id = $2", [noteId, roomId]);
    if (!note.rows[0]) throw new HttpError(404, "Note not found.", "NOTE_NOT_FOUND");
    await client.query(
      "INSERT INTO votes (id, room_id, note_id, participant_id) VALUES ($1,$2,$3,$4)",
      [randomUUID(), roomId, noteId, person.id],
    );
    await client.query("UPDATE rooms SET updated_at = now() WHERE id = $1", [roomId]);
  });
  return getBoard(roomId, person.id);
}

export async function removeVote(roomId: string, participantToken: string, voteId: string): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (!canVote(room.phase)) throw new HttpError(409, "Voting isn't open.", "PHASE");
  if (!isUuid(voteId)) throw new HttpError(404, "Vote not found.", "VOTE_NOT_FOUND");
  const [removed] = await getDb().sql<{ id: string }>`
    DELETE FROM votes WHERE id = ${voteId} AND room_id = ${roomId} AND participant_id = ${person.id} RETURNING id
  `;
  if (!removed) throw new HttpError(404, "Vote not found.", "VOTE_NOT_FOUND");
  return getBoard(roomId, person.id);
}

export async function getStory(storyToken: string): Promise<StoryResponse> {
  const [room] = await getDb().sql<{ id: string }>`SELECT id FROM rooms WHERE story_token = ${storyToken}`;
  if (!room) throw new HttpError(404, "That story link doesn't match a room.", "STORY_NOT_FOUND");
  const [anyParticipant] = await getDb().sql<{ id: string }>`
    SELECT id FROM participants WHERE room_id = ${room.id} ORDER BY is_facilitator DESC LIMIT 1
  `;
  if (!anyParticipant) throw new HttpError(404, "That story link doesn't match a room.", "STORY_NOT_FOUND");
  const board = await getBoard(room.id, anyParticipant.id);
  return {
    aiMode: board.aiMode,
    teamName: board.room.teamName,
    isDemo: board.room.isDemo,
    phase: board.room.phase,
    period: board.room.period,
    goalsAccepted: board.room.goalsAccepted,
    goals: board.room.goals,
    participants: board.participants.map((person) => ({ displayName: person.displayName })),
    notes: board.notes.map((note) => ({
      id: note.id,
      columnId: note.columnId,
      body: note.body,
      anonymous: note.anonymous,
      createdAt: note.createdAt,
      voteCount: note.voteCount,
      whenKey: note.whenKey,
      whenLabel: note.whenLabel,
      ...(note.anonymous ? {} : { authorName: note.authorName }),
    })),
    reveal: board.reveal,
    timeline: board.timeline,
    brief: board.brief,
  };
}

export async function listDemos(): Promise<Array<{ teamType: string; teamName: string; storyPath: string; briefPath: string; viewPath: string }>> {
  const rows = await getDb().sql<{ teamType: string; teamName: string; storyToken: string; briefToken: string | null }>`
    SELECT r.team_type AS "teamType", r.team_name AS "teamName", r.story_token AS "storyToken", b.brief_token AS "briefToken"
    FROM rooms r
    LEFT JOIN leadership_briefs b ON b.room_id = r.id
    WHERE r.is_demo = true
    ORDER BY r.created_at ASC
  `;
  return rows.map((row) => ({
    teamType: row.teamType,
    teamName: row.teamName,
    storyPath: `/story/${row.storyToken}`,
    briefPath: row.briefToken ? `/brief/${row.briefToken}` : "",
    viewPath: `/demo/${row.teamType}`,
  }));
}

export async function publicDemoBoard(teamType: string): Promise<BoardResponse> {
  if (!isTeamType(teamType) || teamType === "other") throw new HttpError(404, "There is no demo for that team.", "NO_DEMO");
  const [room] = await getDb().sql<{ id: string }>`
    SELECT id FROM rooms WHERE is_demo = true AND team_type = ${teamType} ORDER BY created_at ASC LIMIT 1
  `;
  if (!room) throw new HttpError(404, "There is no demo for that team.", "NO_DEMO");
  const [facilitator] = await getDb().sql<{ id: string }>`
    SELECT id FROM participants WHERE room_id = ${room.id} AND is_facilitator = true LIMIT 1
  `;
  if (!facilitator) throw new HttpError(404, "There is no demo for that team.", "NO_DEMO");
  const board = await getBoard(room.id, facilitator.id);
  return {
    ...board,
    you: { displayName: "Visitor", isFacilitator: false },
    yourVotesUsed: 0,
    notes: board.notes.map((note) => ({ ...note, mine: false, myVoteIds: [] })),
    room: { ...board.room, readOnly: true },
  };
}

export async function getDemo(): Promise<{ joinPath: string; storyPath: string; teamName: string; headerPeriod: string }> {
  const [room] = await getDb().sql<{
    joinToken: string;
    storyToken: string;
    teamName: string;
    periodKind: PeriodKind;
    periodStart: unknown;
    periodEnd: unknown;
  }>`
    SELECT join_token AS "joinToken", story_token AS "storyToken", team_name AS "teamName",
           period_kind AS "periodKind", period_start AS "periodStart", period_end AS "periodEnd"
    FROM rooms WHERE is_demo = true ORDER BY created_at ASC LIMIT 1
  `;
  if (!room) throw new HttpError(404, "The demo room isn't available.", "NO_DEMO");
  const period = periodCopy(room.periodKind, asIsoDate(room.periodStart), asIsoDate(room.periodEnd));
  return {
    joinPath: `/join/${room.joinToken}`,
    storyPath: `/story/${room.storyToken}`,
    teamName: room.teamName,
    headerPeriod: period.headerPeriod,
  };
}

export async function addMilestone(roomId: string, participantToken: string, title: unknown, when: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (!canAddNote(room.phase)) throw new HttpError(409, "Milestones close once voting starts.", "PHASE");
  const name = cleanLine(title, 80);
  const occurred = whenDate(room, when);
  if (!name || !occurred || typeof when !== "string") throw new HttpError(400, "Add a short milestone and when it happened.", "MILESTONE");
  await getDb().sql`
    INSERT INTO milestones (id, room_id, title, occurred_on) VALUES (${randomUUID()}, ${roomId}, ${name}, ${occurred})
  `;
  return getBoard(roomId, person.id);
}

export async function moveNote(roomId: string, participantToken: string, noteId: string, when: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  await requireFacilitator(roomId, person.id);
  if (room.phase !== "reveal" && room.phase !== "collect") throw new HttpError(409, "Notes can be moved while collecting or after the reveal.", "PHASE");
  if (!isUuid(noteId)) throw new HttpError(404, "Note not found.", "NOTE_NOT_FOUND");
  const occurred = whenDate(room, when);
  if (!occurred || typeof when !== "string") throw new HttpError(400, "Choose a point on the timeline.", "WHEN");
  const [note] = await getDb().sql<{ id: string }>`SELECT id FROM notes WHERE id = ${noteId} AND room_id = ${roomId}`;
  if (!note) throw new HttpError(404, "Note not found.", "NOTE_NOT_FOUND");
  await getDb().sql`UPDATE notes SET occurred_on = ${occurred} WHERE id = ${noteId}`;
  await getDb().sql`
    INSERT INTO note_placements (note_id, room_id, bucket_key, origin)
    VALUES (${noteId}, ${roomId}, ${when}, 'facilitator')
    ON CONFLICT (note_id) DO UPDATE SET bucket_key = EXCLUDED.bucket_key, origin = 'facilitator'
  `;
  return getBoard(roomId, person.id);
}

export async function updateBrief(roomId: string, participantToken: string, body: Record<string, unknown>): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  await requireFacilitator(roomId, person.id);
  const title = cleanLine(body.title, 80);
  const impact = cleanBody(body.impact, 400);
  const alreadyTried = cleanBody(body.alreadyTried, 400);
  const ask = cleanBody(body.ask, 300);
  const workaround = cleanBody(body.workaround, 300) ?? "";
  const replyBy = typeof body.replyBy === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.replyBy) ? body.replyBy : null;
  const evidence = Array.isArray(body.evidence)
    ? body.evidence.filter((item): item is string => typeof item === "string").map((item) => item.trim()).filter(Boolean).slice(0, 6)
    : [];
  if (!title || !impact || !alreadyTried || !ask) throw new HttpError(400, "The brief needs a title, impact, what you tried, and an ask.", "BRIEF");
  const [existing] = await getDb().sql<{ id: string }>`SELECT id FROM leadership_briefs WHERE room_id = ${roomId}`;
  if (!existing) throw new HttpError(404, "There is no brief yet.", "NO_BRIEF");
  await getDb().sql`
    UPDATE leadership_briefs
    SET title = ${title}, evidence = ${JSON.stringify(evidence)}::jsonb, impact = ${impact},
        already_tried = ${alreadyTried}, ask = ${ask}, reply_by = ${replyBy}, workaround = ${workaround}, updated_at = now()
    WHERE room_id = ${roomId}
  `;
  return getBoard(roomId, person.id);
}

const BRIEF_STATUSES = new Set(["draft", "sent", "answered", "declined", "no_reply"]);

export async function setBriefStatus(roomId: string, participantToken: string, status: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  await requireFacilitator(roomId, person.id);
  if (typeof status !== "string" || !BRIEF_STATUSES.has(status)) throw new HttpError(400, "Choose a brief status.", "BRIEF_STATUS");
  const [updated] = await getDb().sql<{ id: string }>`
    UPDATE leadership_briefs SET status = ${status}, updated_at = now() WHERE room_id = ${roomId} RETURNING id
  `;
  if (!updated) throw new HttpError(404, "There is no brief yet.", "NO_BRIEF");
  return getBoard(roomId, person.id);
}

export async function chooseRewrite(roomId: string, participantToken: string, index: unknown, choice: unknown, experiment: unknown): Promise<BoardResponse> {
  const person = await viewer(roomId, participantToken);
  const room = await loadRoom(roomId);
  assertDemoMutation(room, person.isFacilitator);
  if (room.goalsAccepted) throw new HttpError(409, "Goals are already accepted.", "GOALS_ACCEPTED");
  const goals = asGoals(room.goals);
  if (!goals || typeof index !== "number" || !Number.isInteger(index) || index < 0 || index > 2) {
    throw new HttpError(400, "Choose one of the three goals.", "GOAL");
  }
  const current = goals[index];
  if (!current) throw new HttpError(400, "Choose one of the three goals.", "GOAL");
  if (choice === "accepted") {
    if (experiment && typeof experiment === "object") {
      const record = experiment as Record<string, unknown>;
      const action = cleanLine(record.action, 80);
      const successSignal = cleanBody(record.successSignal, 400);
      const checkDate = typeof record.checkDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(record.checkDate) ? record.checkDate : current.experiment?.checkDate;
      if (action && successSignal && checkDate) current.experiment = { action, successSignal, checkDate };
    }
    goals[index] = acceptRewrite(current);
  } else if (choice === "kept") {
    goals[index] = keepOriginal(current);
  } else {
    throw new HttpError(400, "Accept the rewrite or keep the original.", "REWRITE");
  }
  await getDb().sql`UPDATE rooms SET goals = ${JSON.stringify(goals)}::jsonb, updated_at = now() WHERE id = ${roomId}`;
  return getBoard(roomId, person.id);
}

export async function readBrief(token: string) {
  const found = await publicBrief(token);
  if (!found) throw new HttpError(404, "That brief link doesn't match a room.", "BRIEF_NOT_FOUND");
  return found;
}

export function clientIpHash(ip: string): string {
  return hashIp(ip || "local");
}
