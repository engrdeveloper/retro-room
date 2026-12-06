export function votesRemaining(used: number, allowance: number): number {
  if (!Number.isFinite(used) || !Number.isFinite(allowance)) return 0;
  return Math.max(0, allowance - used);
}

export function canCastVote(used: number, allowance: number): boolean {
  return votesRemaining(used, allowance) > 0;
}
