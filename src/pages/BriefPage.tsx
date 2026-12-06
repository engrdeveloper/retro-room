import { ALIGNMENT_SOURCE, BRIEF_STATUS_LABEL, briefToMarkdown } from "@shared/classify";
import { teamPreset } from "@shared/teams";
import type { PublicBrief } from "@shared/types";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Logo } from "../components/bits";

export function BriefPage() {
  const { token = "" } = useParams();
  const [page, setPage] = useState<{ teamName: string; periodLabel: string; teamType: string; brief: PublicBrief } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.brief(token).then((result) => {
      if (result.brief) setPage({ teamName: result.teamName, periodLabel: result.periodLabel, teamType: result.teamType, brief: result.brief });
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "Could not open the brief."));
  }, [token]);

  if (error) return <main className="sheet"><p className="alert" role="alert">{error}</p></main>;
  if (!page) return <p className="status">Opening the brief…</p>;
  const { brief } = page;
  const markdown = briefToMarkdown({
    ...brief,
    replyBy: brief.replyBy ?? "",
    workaround: brief.workaround ?? "",
    teamName: page.teamName,
    status: BRIEF_STATUS_LABEL[brief.status],
    periodLabel: page.periodLabel,
  });

  function download() {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "leadership-brief.md";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="brief-print" data-testid="brief-print">
      <header className="topbar no-print">
        <Link className="brand" to="/"><Logo /> Retro Room</Link>
        <div className="top-actions">
          <button type="button" className="btn btn-ghost" data-testid="copy-brief" onClick={() => void navigator.clipboard.writeText(markdown).then(() => setCopied(true))}>
            {copied ? "Copied" : "Copy Markdown"}
          </button>
          <button type="button" className="btn btn-primary" data-testid="download-brief" onClick={download}>Download .md</button>
        </div>
      </header>
      <main className="story-page">
        <p className="eyebrow" data-testid="brief-audience">{teamPreset(page.teamType).briefAudience} brief</p>
        <h1>{brief.title}</h1>
        <p>{page.teamName} · {BRIEF_STATUS_LABEL[brief.status]}</p>
        <section className="slide">
          <h2>Evidence</h2>
          {brief.evidence.map((line) => <blockquote key={line}>{line}</blockquote>)}
        </section>
        <section className="slide">
          <h2>Impact</h2>
          <p>{brief.impact}</p>
          <h2>What the team already tried</h2>
          <p>{brief.alreadyTried}</p>
          <h2>The ask</h2>
          <p>{brief.ask}</p>
          {brief.replyBy ? <p>Reply by {brief.replyBy}</p> : null}
          {brief.workaround ? <p>Workaround the team can own: {brief.workaround}</p> : null}
        </section>
        <p className="source-line">{ALIGNMENT_SOURCE}</p>
      </main>
    </div>
  );
}
