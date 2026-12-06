import { successLine } from "./coach.ts";
import type { Goal, Highlight, PeriodCopy, Theme } from "./types.ts";

export function storyFilename(teamName: string, period: PeriodCopy): string {
  const team = teamName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "retro";
  const title = period.storyTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${team}-${title}.md`;
}

export function toMarkdown(input: {
  teamName: string;
  period: PeriodCopy;
  headline: string;
  paragraphs: string[];
  themes: Theme[];
  highlights: Highlight[];
  goals: Goal[];
  goalsAccepted: boolean;
}): string {
  const lines: string[] = [
    `# ${input.headline}`,
    "",
    `*${input.teamName} · ${input.period.headerPeriod}*`,
    "",
    input.period.rangeLabel,
    "",
    "## The story",
    "",
    ...input.paragraphs.flatMap((paragraph) => [paragraph, ""]),
    "## Themes",
    "",
  ];

  for (const theme of input.themes) {
    lines.push(`### ${theme.name}`, "", `${theme.count} notes. ${theme.summary}`, "");
    for (const quoteText of theme.quotes) lines.push(`- ${quoteText}`);
    lines.push("");
  }

  lines.push("## Top voted", "");
  if (input.highlights.length === 0) lines.push("No votes yet.", "");
  for (const item of input.highlights) {
    lines.push(`- **${item.votes}** — ${item.text}`, `  ${item.why}`, "");
  }

  lines.push(`## ${input.period.goalsHeading}`, "");
  lines.push(input.goalsAccepted ? "Accepted by the team." : "Proposed, not yet accepted.", "");
  input.goals.forEach((goal, index) => {
    lines.push(
      `${index + 1}. **${goal.title}** — ${goal.detail}`,
      `   Owner: ${goal.ownerPlaceholder}. Metric: ${goal.metric}.`,
    );
    if (goal.rewriteChoice === "accepted" && goal.experiment) {
      lines.push(`   ${successLine(goal.experiment.successSignal)}`);
      lines.push(`   Check date: ${goal.experiment.checkDate}`);
    }
    lines.push("");
  });

  return lines.join("\n").trim() + "\n";
}
