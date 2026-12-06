export const PHASES = ["collect", "vote", "reveal"] as const;
export type Phase = (typeof PHASES)[number];

export const PERIOD_KINDS = ["sprint", "month", "quarter", "half", "year", "custom"] as const;
export type PeriodKind = (typeof PERIOD_KINDS)[number];

export type PeriodCopy = {
  kind: PeriodKind;
  start: string;
  end: string;
  storyTitle: string;
  goalsHeading: string;
  nextPeriod: string;
  headerPeriod: string;
  rangeLabel: string;
};

export type Goal = {
  title: string;
  detail: string;
  ownerPlaceholder: string;
  metric: string;
};

export type Theme = {
  name: string;
  summary: string;
  count: number;
  noteIds: string[];
  quotes: string[];
};

export type Highlight = {
  noteId: string;
  text: string;
  votes: number;
  why: string;
};

export type RevealPayload = {
  themes: Theme[];
  story: { headline: string; paragraphs: string[] };
  highlights: Highlight[];
  goals: Goal[];
};

export type AiSource = "mock" | "live" | "fallback";
export type AiMode = "mock" | "live";

export type PublicNote = {
  id: string;
  columnId: string;
  body: string;
  anonymous: boolean;
  createdAt: string;
  voteCount: number;
  myVoteIds: string[];
  mine: boolean;
  authorName?: string;
};

export type NoteRecord = {
  id: string;
  columnId: string;
  columnTitle: string;
  body: string;
  anonymous: boolean;
  createdAt: string;
  authorId: string | null;
  authorName: string | null;
  voteCount: number;
};

export type ModelNote = {
  id: string;
  column: string;
  body: string;
  votes: number;
  authorName: string | null;
};

export type RevealView = {
  generation: number;
  source: AiSource;
  message: string | null;
  payload: RevealPayload;
};

export type BoardResponse = {
  aiMode: AiMode;
  you: { displayName: string; isFacilitator: boolean };
  room: {
    id: string;
    teamName: string;
    phase: Phase;
    step: { index: number; total: 3; label: string };
    votesPerPerson: number;
    period: PeriodCopy;
    isDemo: boolean;
    regenerateUsed: boolean;
    goalsAccepted: boolean;
    goals: Goal[] | null;
    joinPath: string;
    storyPath: string;
  };
  participants: { displayName: string; isFacilitator: boolean }[];
  columns: { id: string; title: string; position: number }[];
  notes: PublicNote[];
  yourVotesUsed: number;
  reveal: RevealView | null;
};

export type StoryResponse = {
  aiMode: AiMode;
  teamName: string;
  isDemo: boolean;
  phase: Phase;
  period: PeriodCopy;
  goalsAccepted: boolean;
  goals: Goal[] | null;
  participants: { displayName: string }[];
  notes: Array<Omit<PublicNote, "myVoteIds" | "mine">>;
  reveal: RevealView | null;
};
