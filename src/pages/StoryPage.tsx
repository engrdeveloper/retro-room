import { storyFilename, toMarkdown } from "@shared/markdown";
import { successLine } from "@shared/coach";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { DemoAiBadge, Logo } from "../components/bits";
import { SiteFooter } from "../components/SiteFooter";
import { Timeline } from "../components/Timeline";
import type { StoryResponse } from "@shared/types";

export function StoryPage() {
  const { token = "" } = useParams();
  const [story, setStory] = useState<StoryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.story(token).then(setStory).catch((reason) => {
      setError(reason instanceof Error ? reason.message : "Could not open the story.");
    });
  }, [token]);

  if (error) return <main className="sheet"><p className="alert" role="alert">{error}</p></main>;
  if (!story) return <p className="status">Opening the story…</p>;

  const goals = story.goals ?? story.reveal?.payload.goals ?? [];
  const markdown = story.reveal
    ? toMarkdown({
        teamName: story.teamName,
        period: story.period,
        headline: story.reveal.payload.story.headline,
        paragraphs: story.reveal.payload.story.paragraphs,
        themes: story.reveal.payload.themes,
        highlights: story.reveal.payload.highlights,
        goals,
        goalsAccepted: story.goalsAccepted,
      })
    : "";

  async function copy() {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
  }

  function download() {
    const blob = new Blob([markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = storyFilename(story!.teamName, story!.period);
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <header className="topbar">
        <Link className="brand" to="/"><Logo /> Retro Room</Link>
        <p className="team-period">
          <span className="team">{story.teamName}</span>
          <span aria-hidden="true"> · </span>
          <span>{story.period.headerPeriod}</span>
        </p>
        <div className="top-actions">
          {story.aiMode === "mock" ? <DemoAiBadge /> : null}
          {story.isDemo ? <span className="demo-room">Demo room</span> : null}
          {markdown ? (
            <>
              <button type="button" className="btn btn-ghost" data-testid="copy-markdown" onClick={() => void copy()}>
                {copied ? "Copied" : "Copy Markdown"}
              </button>
              <button type="button" className="btn btn-primary" onClick={download}>Download</button>
            </>
          ) : null}
        </div>
      </header>
      <main className="story-page">
        {!story.reveal ? <p>The story is not ready yet.</p> : (
          <>
            {story.timeline?.length ? <Timeline columns={story.timeline} /> : null}
            <header className="story-hero">
              <p className="eyebrow">{story.period.storyTitle}</p>
              <h1 data-testid="story-headline">{story.reveal.payload.story.headline}</h1>
              <p className="range">{story.period.rangeLabel}</p>
            </header>
            <section className="slide">
              {story.reveal.payload.story.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            </section>
            <section className="slide">
              <h2>{story.period.goalsHeading}</h2>
              <p>{story.goalsAccepted ? "Accepted by the team." : "Proposed."}</p>
              <div className="goals">
                {goals.map((goal, index) => (
                  <article key={goal.title} className="goal-card" data-testid="goal">
                    <span>0{index + 1}</span>
                    <h3>{goal.title}</h3>
                    <p>{goal.detail}</p>
                    <p>Owner: {goal.ownerPlaceholder}</p>
                    <p>Metric: {goal.metric}</p>
                    {goal.rewriteChoice === "accepted" && goal.experiment ? (
                      <p data-testid="success-signal">{successLine(goal.experiment.successSignal)} Check date {goal.experiment.checkDate}</p>
                    ) : null}
                  </article>
                ))}
              </div>
            </section>
            <section className="slide">
              <h2>Themes</h2>
              {story.reveal.payload.themes.map((theme) => (
                <article key={theme.name}>
                  <h3>{theme.name}</h3>
                  <p>{theme.summary}</p>
                  <div className="quotes">
                    {theme.quotes.map((quote) => <blockquote key={quote}>{quote}</blockquote>)}
                  </div>
                </article>
              ))}
            </section>
          </>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
