import { PHASES, type BoardResponse, type Goal } from "@shared/types";
import { nextPhase } from "@shared/phases";
import { timelineBuckets } from "@shared/timeline";
import { teamPreset } from "@shared/teams";
import type { TemplateId } from "@shared/templates";
import { votesRemaining } from "@shared/votes";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { DemoAiBadge, Dialog, Logo, MaskIcon, initials } from "../components/bits";
import { QrCode } from "../components/QrCode";
import { RevealView } from "../components/RevealView";

const PHASE_LABEL: Record<(typeof PHASES)[number], string> = {
  collect: "Collect",
  vote: "Vote",
  reveal: "Reveal",
};

const TEMPLATE_LABEL: Record<TemplateId, string> = {
  classic: "Wins / Pain / Learned / Shout-outs",
  startStopContinue: "Start / Stop / Continue",
  madSadGlad: "Mad / Sad / Glad",
  fourLs: "4Ls",
};

export function Board({
  initial,
  participantToken,
  adminToken,
}: {
  initial: BoardResponse;
  participantToken: string;
  adminToken?: string;
}) {
  const [board, setBoard] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [columnTitle, setColumnTitle] = useState("");
  const [milestone, setMilestone] = useState("");
  const [milestoneWhen, setMilestoneWhen] = useState("");
  const buckets = timelineBuckets(board.room.period);

  useEffect(() => {
    let stop = false;
    const tick = () => {
      if (stop || document.hidden) return;
      api.board(board.room.id, participantToken).then((next) => {
        if (!stop) setBoard(next);
      }).catch(() => undefined);
    };
    const id = window.setInterval(tick, 2000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, [board.room.id, participantToken]);

  async function run(action: () => Promise<BoardResponse>) {
    setBusy(true);
    setError(null);
    try {
      setBoard(await action());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  const phase = board.room.phase;
  const upcoming = nextPhase(phase);
  const facilitator = Boolean(adminToken) && board.you.isFacilitator;
  const remaining = votesRemaining(board.yourVotesUsed, board.room.votesPerPerson);
  const origin = window.location.origin;
  const joinUrl = `${origin}${board.room.joinPath}`;
  const storyUrl = `${origin}${board.room.storyPath}`;
  const adminUrl = adminToken ? `${origin}/admin/${adminToken}` : "";
  const canEditGoals = phase === "reveal" && !board.room.goalsAccepted && (!board.room.isDemo || facilitator);

  return (
    <>
      <a className="skip" href="#board">Skip to the board</a>
      <header className="topbar">
        <div className="brand-block">
          <Link className="brand" to="/">
            <Logo /> <span>Retro Room</span>
          </Link>
          <span className="vbar" aria-hidden="true" />
          <h1 className="team-period" data-testid="team-period">
            <span className="team">{board.room.teamName}</span>
            <span className="sep" aria-hidden="true"> · </span>
            <span>{board.room.period.headerPeriod}</span>
          </h1>
        </div>
        <div className="top-actions">
          {board.aiMode === "mock" ? <DemoAiBadge /> : null}
          {board.room.isDemo ? <span className="demo-room">Demo room</span> : null}
          <button type="button" className="btn btn-ghost" onClick={() => setInvite(true)}>Invite</button>
          <details className="menu">
            <summary>More</summary>
            <div className="menu-panel">
              <a href={board.room.storyPath}>Open story</a>
              <button type="button" onClick={() => navigator.clipboard.writeText(storyUrl)}>Copy story link</button>
              {phase === "reveal" ? (
                <button type="button" onClick={() => setShowNotes((value) => !value)}>
                  {showNotes ? "Hide notes" : "View notes"}
                </button>
              ) : null}
              {facilitator && phase === "collect" ? (
                <>
                  <label className="field">
                    <span>Dots per person</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={board.room.votesPerPerson}
                      onChange={(event) => run(() => api.settings(board.room.id, participantToken, Number(event.target.value)))}
                    />
                  </label>
                  {Object.entries(TEMPLATE_LABEL).map(([id, label]) => (
                    <button key={id} type="button" onClick={() => run(() => api.template(board.room.id, participantToken, id))}>
                      Template: {label}
                    </button>
                  ))}
                </>
              ) : null}
            </div>
          </details>
        </div>
      </header>
      <div className="subbar">
        <p className="step-label">{board.room.step.label}</p>
        <ol className="stepper" aria-label="Retro phases">
          {PHASES.map((item, index) => {
            const current = PHASES.indexOf(phase);
            const state = index === current ? "is-active" : index < current ? "is-done" : "";
            return (
              <li key={item} className={state} aria-current={index === current ? "step" : undefined}>
                <span className="phase-dot" aria-hidden="true" />
                {PHASE_LABEL[item]}
              </li>
            );
          })}
        </ol>
        <div className="people">
          <span className="avatars" aria-hidden="true">
            {board.participants.slice(0, 6).map((person, index) => (
              <span className="avatar" key={`${person.displayName}-${index}`} title={person.displayName}>
                {initials(person.displayName)}
              </span>
            ))}
          </span>
          <span>{board.participants.length} <span className="sr-only">people in the room</span></span>
        </div>
        {phase === "vote" ? <p className="dots-left" aria-live="polite">{remaining} dots left</p> : null}
        {facilitator && upcoming ? (
          <button
            type="button"
            className="btn btn-primary"
            data-testid="advance-phase"
            disabled={busy}
            onClick={() => run(() => api.phase(board.room.id, participantToken, upcoming))}
          >
            {phase === "collect" ? "Start voting" : "Reveal story"}
          </button>
        ) : null}
      </div>
      {error ? <p className="alert" role="alert">{error}</p> : null}
      <main id="board" className="board">
        {phase === "reveal" && !showNotes ? (
          <RevealView
            board={board}
            canEdit={canEditGoals}
            canRegenerate={facilitator && !board.room.regenerateUsed && !board.room.goalsAccepted}
            busy={busy}
            facilitator={facilitator}
            onRegenerate={() => run(() => api.regenerate(board.room.id, participantToken))}
            onSaveGoals={(goals: Goal[]) => run(() => api.goals(board.room.id, participantToken, goals))}
            onAccept={() => run(() => api.acceptGoals(board.room.id, participantToken))}
            onMove={(noteId, when) => run(() => api.moveNote(board.room.id, participantToken, noteId, when))}
            onCoach={(index, choice) => run(() => api.coach(board.room.id, participantToken, { index, choice }))}
            onSaveBrief={(brief) => run(() => api.updateBrief(board.room.id, participantToken, brief))}
            onBriefStatus={(status) => run(() => api.briefStatus(board.room.id, participantToken, status))}
          />
        ) : (
          <>
          {phase === "collect" ? (
            <form
              className="milestone-form"
              onSubmit={(event) => {
                event.preventDefault();
                void run(() => api.addMilestone(board.room.id, participantToken, milestone, milestoneWhen)).then(() => {
                  setMilestone("");
                });
              }}
            >
              <label className="field">
                <span>Milestone</span>
                <input data-testid="milestone-title" value={milestone} onChange={(event) => setMilestone(event.target.value)} maxLength={80} placeholder={teamPreset(board.room.teamType).milestoneExamples[0]} />
              </label>
              <label className="field">
                <span>When</span>
                <select data-testid="milestone-when" value={milestoneWhen} onChange={(event) => setMilestoneWhen(event.target.value)}>
                  <option value="">Choose</option>
                  {buckets.map((bucket) => <option key={bucket.key} value={bucket.key}>{bucket.label}</option>)}
                </select>
              </label>
              <button className="btn btn-ghost" type="submit">Add milestone</button>
            </form>
          ) : null}
          <div className="columns">
            {board.columns.map((column) => (
              <Column
                key={column.id}
                board={board}
                column={column}
                participantToken={participantToken}
                facilitator={facilitator}
                remaining={remaining}
                onChange={setBoard}
                onError={setError}
              />
            ))}
            {facilitator && phase === "collect" ? (
              <form
                className="column"
                onSubmit={(event) => {
                  event.preventDefault();
                  void run(() => api.addColumn(board.room.id, participantToken, columnTitle)).then(() => setColumnTitle(""));
                }}
              >
                <label className="field">
                  <span>New column</span>
                  <input value={columnTitle} onChange={(event) => setColumnTitle(event.target.value)} maxLength={40} />
                </label>
                <button className="add-note" type="submit" data-testid="add-column">+ Add column</button>
              </form>
            ) : null}
          </div>
          </>
        )}
      </main>
      {invite ? (
        <Dialog title="Invite the team" onClose={() => setInvite(false)}>
          <p>Anyone with this link can join and add notes.</p>
          <label className="field">
            <span>Join link</span>
            <input className="readonly" data-testid="join-url" readOnly value={joinUrl} onFocus={(event) => event.currentTarget.select()} />
          </label>
          <QrCode value={joinUrl} label={`QR code to join the ${board.room.teamName} retro`} />
          <div className="row-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigator.clipboard.writeText(joinUrl)}
            >
              Copy join link
            </button>
            <Link className="btn btn-ghost" to={`/poster/${board.room.joinPath.split("/").pop()}`}>Print staff poster</Link>
          </div>
          {adminUrl ? (
            <>
              <p className="warn">Facilitator link. Anyone with it can advance the room. Keep it private.</p>
              <input className="readonly" readOnly value={adminUrl} onFocus={(event) => event.currentTarget.select()} />
            </>
          ) : null}
        </Dialog>
      ) : null}
    </>
  );
}

function Column({
  board,
  column,
  participantToken,
  facilitator,
  remaining,
  onChange,
  onError,
}: {
  board: BoardResponse;
  column: BoardResponse["columns"][number];
  participantToken: string;
  facilitator: boolean;
  remaining: number;
  onChange: (board: BoardResponse) => void;
  onError: (message: string) => void;
}) {
  const notes = board.notes.filter((note) => note.columnId === column.id);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(board.room.anonymousDefault);
  const placeholder = teamPreset(board.room.teamType).columns.find((item) => item.title === column.title)?.placeholder;
  const [when, setWhen] = useState("");
  const buckets = timelineBuckets(board.room.period);
  const [title, setTitle] = useState(column.title);
  const phase = board.room.phase;

  useEffect(() => setTitle(column.title), [column.title]);

  async function mutate(action: () => Promise<BoardResponse>): Promise<boolean> {
    try {
      onChange(await action());
      onError("");
      return true;
    } catch (reason) {
      onError(reason instanceof Error ? reason.message : "Something went wrong.");
      return false;
    }
  }

  return (
    <section className="column" data-testid="column" aria-label={column.title}>
      {facilitator && phase === "collect" ? (
        <input
          className="column-title"
          aria-label={`Rename ${column.title}`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => {
            if (title.trim() && title !== column.title) {
              void mutate(() => api.renameColumn(board.room.id, participantToken, column.id, title));
            }
          }}
        />
      ) : (
        <h2 className="column-title">{column.title}</h2>
      )}
      {notes.length === 0 ? <p className="empty"><span className="empty-mark" aria-hidden="true" />Nothing here yet.</p> : null}
      {notes.map((note) => (
        <article key={note.id} className="note-card" data-testid="note-card">
          <p>{note.body}</p>
          <div className="note-meta">
            <span className="chips">
              {note.anonymous ? (
                <span className="chip chip-anon">
                  <MaskIcon /> Anonymous
                </span>
              ) : (
                <span className="chip">{note.authorName}</span>
              )}
              {note.whenLabel ? <span className="chip">{note.whenLabel}</span> : null}
            </span>
            <span>
              {phase === "vote" ? (
                <>
                  <button
                    type="button"
                    className="vote-btn"
                    data-testid="vote-button"
                    aria-label={`Add a vote. ${note.voteCount} total.`}
                    disabled={remaining <= 0}
                    onClick={() => mutate(() => api.vote(board.room.id, participantToken, note.id))}
                  >
                    <span className="vote-pips" aria-hidden="true">
                      {[0, 1, 2].map((pip) => <span key={pip} className={pip < note.voteCount ? "pip on" : "pip"} />)}
                    </span>
                    <span className="vote-count">{note.voteCount}</span>
                  </button>
                  {note.myVoteIds.length > 0 ? (
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => mutate(() => api.unvote(board.room.id, participantToken, note.myVoteIds[0]!))}
                    >
                      Remove dot
                    </button>
                  ) : null}
                </>
              ) : note.voteCount > 0 ? (
                <span className="vote-badge" aria-label={`${note.voteCount} votes`}>{note.voteCount}</span>
              ) : null}
            </span>
          </div>
          {note.mine && phase === "collect" ? (
            <button type="button" className="text-btn" onClick={() => mutate(() => api.deleteNote(board.room.id, participantToken, note.id))}>
              Remove note
            </button>
          ) : null}
        </article>
      ))}
      {phase === "collect" && !open ? (
        <button type="button" className="add-note" data-testid="add-note" onClick={() => { setAnonymous(board.room.anonymousDefault); setOpen(true); }}>
          + Add note
        </button>
      ) : null}
      {open ? (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            const saved = await mutate(() => api.addNote(board.room.id, participantToken, {
              columnId: column.id,
              body: text,
              anonymous,
              when,
            }));
            if (saved) {
              setText("");
              setAnonymous(board.room.anonymousDefault);
              setWhen("");
              setOpen(false);
            }
          }}
        >
          <label className="sr-only" htmlFor={`note-${column.id}`}>Note</label>
          <textarea
            id={`note-${column.id}`}
            data-testid="note-body"
            placeholder={placeholder}
            value={text}
            maxLength={500}
            required
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <label className="field">
            <span>When</span>
            <select data-testid="note-when" value={when} onChange={(event) => setWhen(event.target.value)}>
              <option value="">No date</option>
              {buckets.map((bucket) => <option key={bucket.key} value={bucket.key}>{bucket.label}</option>)}
            </select>
          </label>
          <label className="anon-toggle">
            <input
              type="checkbox"
              data-testid="anonymous-toggle"
              checked={anonymous}
              onChange={(event) => setAnonymous(event.target.checked)}
            />
            Post anonymously
          </label>
          <div className="composer-actions">
            <button className="btn btn-primary" type="submit">Add</button>
            <button className="btn btn-ghost" type="button" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
