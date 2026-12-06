import type { ModelNote, NoteRecord, PublicNote } from "./types.ts";

export function toPublicNote(
  note: NoteRecord,
  viewerId: string | null,
  myVoteIds: string[],
): PublicNote {
  const base: PublicNote = {
    id: note.id,
    columnId: note.columnId,
    body: note.body,
    anonymous: note.anonymous,
    createdAt: note.createdAt,
    voteCount: note.voteCount,
    myVoteIds,
    mine: viewerId !== null && note.authorId === viewerId,
    whenKey: null,
    whenLabel: null,
  };
  if (note.anonymous) return base;
  return { ...base, authorName: note.authorName ?? "Someone" };
}

export function notesForModel(notes: NoteRecord[]): ModelNote[] {
  return notes.map((note) => ({
    id: note.id,
    column: note.columnTitle,
    body: note.body,
    votes: note.voteCount,
    authorName: note.anonymous ? null : note.authorName,
  }));
}
