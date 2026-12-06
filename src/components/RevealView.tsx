import type { BoardResponse, Goal } from "@shared/types";
import { useEffect, useState } from "react";

export function RevealView({
  board,
  canEdit,
  canRegenerate,
  busy,
  onRegenerate,
  onSaveGoals,
  onAccept,
}: {
  board: BoardResponse;
  canEdit: boolean;
  canRegenerate: boolean;
  busy: boolean;
  onRegenerate: () => void;
  onSaveGoals: (goals: Goal[]) => void;
  onAccept: () => void;
}) {
  const reveal = board.reveal;
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [stage, setStage] = useState<"cluster" | "story">(reduce || !reveal ? "story" : "cluster");
  const goals = board.room.goals ?? reveal?.payload.goals ?? [];
  const goalKey = JSON.stringify(board.room.goals ?? reveal?.payload.goals ?? null);
  const [draft, setDraft] = useState<Goal[]>(goals);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(board.room.goals ?? reveal?.payload.goals ?? []);
  }, [goalKey, dirty, board.room.goals, reveal?.payload.goals]);

  useEffect(() => {
    if (reveal?.generation == null || reduce) {
      setStage("story");
      return;
    }
    setStage("cluster");
    const timer = window.setTimeout(() => setStage("story"), 1100);
    return () => window.clearTimeout(timer);
  }, [reveal?.generation, reduce]);

  if (!reveal) {
    return <p className="status" role="status">The facilitator is pulling the story together…</p>;
  }

  function update(index: number, key: keyof Goal, value: string) {
    setDirty(true);
    setDraft((current) => current.map((goal, goalIndex) => (goalIndex === index ? { ...goal, [key]: value } : goal)));
  }

  return (
    <div className="reveal" data-testid="reveal">
      {reveal.message ? <p className="banner" role="status">{reveal.message}</p> : null}
      {stage === "story" ? (
        <article className="story-panel is-in" key={reveal.generation}>
          <p className="eyebrow">{board.room.period.storyTitle}</p>
          <h2 data-testid="story-headline">{reveal.payload.story.headline}</h2>
          {reveal.payload.story.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </article>
      ) : (
        <p className="status" role="status">Gathering notes into themes…</p>
      )}
      <div className="cluster-grid">
        {reveal.payload.themes.map((theme, index) => (
          <section key={theme.name}>
            <h3>{theme.name}</h3>
            <p>{theme.count} notes</p>
            {theme.quotes.map((item) => (
              <article key={item} className="note-card cluster-card" style={{ animationDelay: `${index * 80}ms` }}>
                <p>{item}</p>
              </article>
            ))}
          </section>
        ))}
      </div>
      {stage === "story" ? (
        <section>
          <h3>Top voted</h3>
          <div className="cluster-grid">
            {reveal.payload.highlights.map((item) => (
              <article key={item.noteId} className="highlight">
                <span className="vote-count" aria-hidden="true">{item.votes}</span>
                <p>{item.text}</p>
                <p>{item.why}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {stage === "story" ? (
        <section>
          <h3>{board.room.period.goalsHeading}</h3>
          <div className="goals">
            {draft.map((goal, index) => (
              <article key={index} className="goal-card" data-testid="goal">
                <span>0{index + 1}</span>
                {canEdit && !board.room.goalsAccepted ? (
                  <>
                    <label className="field">
                      <span className="sr-only">Goal title</span>
                      <input value={goal.title} onChange={(event) => update(index, "title", event.target.value)} />
                    </label>
                    <label className="field">
                      <span className="sr-only">Goal detail</span>
                      <textarea value={goal.detail} onChange={(event) => update(index, "detail", event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Owner</span>
                      <input value={goal.ownerPlaceholder} onChange={(event) => update(index, "ownerPlaceholder", event.target.value)} />
                    </label>
                    <label className="field">
                      <span>Metric</span>
                      <input value={goal.metric} onChange={(event) => update(index, "metric", event.target.value)} />
                    </label>
                  </>
                ) : (
                  <>
                    <h4>{goal.title}</h4>
                    <p>{goal.detail}</p>
                    <p>Owner: {goal.ownerPlaceholder}</p>
                    <p>Metric: {goal.metric}</p>
                  </>
                )}
              </article>
            ))}
          </div>
          {canEdit && !board.room.goalsAccepted ? (
            <div className="row-actions">
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => onSaveGoals(draft)}>
                Save goals
              </button>
              <button type="button" className="btn btn-primary" data-testid="accept-goals" disabled={busy} onClick={onAccept}>
                Accept goals
              </button>
              {canRegenerate ? (
                <button type="button" className="btn btn-ghost" data-testid="regenerate" disabled={busy} onClick={onRegenerate}>
                  Regenerate once
                </button>
              ) : null}
            </div>
          ) : null}
          {board.room.goalsAccepted ? <p>Goals accepted.</p> : null}
        </section>
      ) : null}
    </div>
  );
}
