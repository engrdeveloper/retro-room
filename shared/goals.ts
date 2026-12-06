import { LIMITS } from "./limits.ts";
import { cleanBody, cleanLine } from "./text.ts";
import type { Goal, GoalClarity, RewriteChoice } from "./types.ts";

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
    const clarity: GoalClarity | undefined = record.clarity === "clear" || record.clarity === "vague" ? record.clarity : undefined;
    const rewriteChoice: RewriteChoice | undefined =
      record.rewriteChoice === "pending" || record.rewriteChoice === "accepted" || record.rewriteChoice === "kept" || record.rewriteChoice === "edited"
        ? record.rewriteChoice
        : undefined;
    const originalRecord = record.original && typeof record.original === "object" ? record.original as Record<string, unknown> : null;
    const originalTitle = originalRecord ? cleanLine(originalRecord.title, LIMITS.goalTitle) : null;
    const originalDetail = originalRecord ? cleanBody(originalRecord.detail, LIMITS.goalDetail) : null;
    const originalMetric = originalRecord ? cleanLine(originalRecord.metric, LIMITS.goalMetric) : null;
    const experimentRecord = record.experiment && typeof record.experiment === "object" ? record.experiment as Record<string, unknown> : null;
    const action = experimentRecord ? cleanLine(experimentRecord.action, LIMITS.goalTitle) : null;
    const successSignal = experimentRecord ? cleanBody(experimentRecord.successSignal, LIMITS.goalDetail) : null;
    const checkDate = experimentRecord && typeof experimentRecord.checkDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(experimentRecord.checkDate)
      ? experimentRecord.checkDate
      : null;
    goals.push({
      title,
      detail,
      ownerPlaceholder,
      metric,
      ...(clarity ? { clarity } : {}),
      ...(rewriteChoice ? { rewriteChoice } : {}),
      ...(originalTitle && originalDetail && originalMetric ? { original: { title: originalTitle, detail: originalDetail, metric: originalMetric } } : {}),
      ...(action && successSignal && checkDate ? { experiment: { action, successSignal, checkDate } } : record.experiment === null ? { experiment: null } : {}),
    });
  }
  return goals;
}
