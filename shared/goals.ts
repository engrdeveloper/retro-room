import { LIMITS } from "./limits.ts";
import { cleanBody, cleanLine } from "./text.ts";
import type { Goal } from "./types.ts";

export function normalizeGoals(input: unknown): Goal[] | null {
  if (!Array.isArray(input) || input.length !== 3) return null;
  const goals: Goal[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") return null;
    const record = item as Record<string, unknown>;
    const title = cleanLine(record.title, LIMITS.goalTitle);
    const detail = cleanBody(record.detail, LIMITS.goalDetail);
    const ownerPlaceholder = cleanLine(record.ownerPlaceholder, LIMITS.goalOwner);
    const metric = cleanLine(record.metric, LIMITS.goalMetric);
    if (!title || !detail || !ownerPlaceholder || !metric) return null;
    goals.push({ title, detail, ownerPlaceholder, metric });
  }
  return goals;
}
