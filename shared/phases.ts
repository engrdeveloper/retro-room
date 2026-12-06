import { PHASES, type Phase } from "./types.ts";

export function nextPhase(phase: Phase): Phase | null {
  const index = PHASES.indexOf(phase);
  if (index < 0 || index >= PHASES.length - 1) return null;
  return PHASES[index + 1] ?? null;
}

export function stepOf(phase: Phase): { index: number; total: 3; label: string } {
  const index = PHASES.indexOf(phase) + 1;
  return { index, total: 3, label: `Step ${index} of 3` };
}

export function canAddNote(phase: Phase): boolean {
  return phase === "collect";
}

export function canVote(phase: Phase): boolean {
  return phase === "vote";
}

export function canEditBoard(phase: Phase): boolean {
  return phase === "collect";
}

export function isPhase(value: unknown): value is Phase {
  return typeof value === "string" && (PHASES as readonly string[]).includes(value);
}
