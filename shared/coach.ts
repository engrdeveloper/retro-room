import { clip } from "./text.ts";
import type { Goal, PeriodCopy } from "./types.ts";

export type GoalClarity = "clear" | "vague";

const IMPERATIVE = /^(end|name|put|keep|protect|write|stop|start|ship|fix|make|run|cut|publish|assign)\b/i;

export function scoreGoal(goal: Pick<Goal, "title" | "metric">): GoalClarity {
  const title = goal.title.trim();
  if (title.length > 42) return "vague";
  if (!IMPERATIVE.test(title)) return "vague";
  if (goal.metric.trim().length < 8) return "vague";
  return "clear";
}

function addDays(iso: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  date.setUTCDate(date.getUTCDate() + days);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function proposeExperiment(goal: Pick<Goal, "title" | "detail">, period: PeriodCopy): NonNullable<Goal["experiment"]> {
  const action = clip(`Try for two weeks: ${goal.title.replace(/^keep:\s*/i, "").replace(/^protect:\s*/i, "")}`, 80);
  return {
    action,
    successSignal: `We'll know it worked when ${clip(goal.title, 70)} no longer comes back as an open pain.`,
    checkDate: addDays(period.end, 21),
  };
}

export function coachGoals(goals: Goal[], period: PeriodCopy): Goal[] {
  return goals.map((goal) => {
    if (goal.rewriteChoice === "accepted" || goal.rewriteChoice === "kept") return goal;
    const clarity = scoreGoal(goal);
    if (clarity === "clear") {
      return { ...goal, clarity, experiment: null, rewriteChoice: goal.rewriteChoice ?? "pending" };
    }
    return {
      ...goal,
      clarity,
      rewriteChoice: "pending",
      experiment: goal.experiment ?? proposeExperiment(goal, period),
    };
  });
}

export function acceptRewrite(goal: Goal): Goal {
  const experiment = goal.experiment ?? proposeExperiment(goal, {
    kind: "custom",
    start: "2026-01-01",
    end: "2026-01-22",
    storyTitle: "Team story",
    goalsHeading: "Goals for the next period",
    nextPeriod: "the next period",
    headerPeriod: "Period in review",
    rangeLabel: "1 Jan 2026 – 22 Jan 2026",
  });
  return {
    ...goal,
    original: goal.original ?? { title: goal.title, detail: goal.detail, metric: goal.metric },
    title: clip(experiment.action, 80),
    detail: experiment.successSignal,
    metric: `Check on ${experiment.checkDate}`,
    clarity: "clear",
    experiment,
    rewriteChoice: "accepted",
  };
}

export function keepOriginal(goal: Goal): Goal {
  const original = goal.original;
  return {
    ...goal,
    title: original?.title ?? goal.title,
    detail: original?.detail ?? goal.detail,
    metric: original?.metric ?? goal.metric,
    rewriteChoice: "kept",
  };
}

// Success signals usually start with "We'll know it worked when" already; never print the phrase twice.
export function successLine(signal: string): string {
  return /^we(?:'|’)?ll know it worked when/i.test(signal.trim()) ? signal.trim() : `We'll know it worked when: ${signal.trim()}`;
}
