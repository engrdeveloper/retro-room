import { ALIGNMENT_SOURCE, BRIEF_STATUS_LABEL } from "@shared/classify";
import { teamPreset } from "@shared/teams";
import { themeControl } from "@shared/classify";
import { successLine } from "@shared/coach";
import type { BoardResponse, Goal, PublicBrief } from "@shared/types";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Timeline } from "./Timeline";

export function RevealView({
  board,
  canEdit,
  canRegenerate,
  busy,
  facilitator,
  onRegenerate,
  onSaveGoals,
  onAccept,
  onMove,
  onCoach,
  onSaveBrief,
  onBriefStatus,
}: {
  board: BoardResponse;
  canEdit: boolean;
  canRegenerate: boolean;
  busy: boolean;
  facilitator: boolean;
  onRegenerate: () => void;
  onSaveGoals: (goals: Goal[]) => void;
  onAccept: () => void;
  onMove: (noteId: string, bucketKey: string) => void;
  onCoach: (index: number, choice: "accepted" | "kept") => void;
  onSaveBrief?: (brief: Omit<PublicBrief, "status" | "path">) => void;
  onBriefStatus?: (status: PublicBrief["status"]) => void;
}) {
  const reveal = board.reveal;
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [stage, setStage] = useState(reduce || !reveal ? 2 : 0);
  const goals = board.room.goals ?? reveal?.payload.goals ?? [];
  const goalKey = JSON.stringify(board.room.goals ?? reveal?.payload.goals ?? null);
  const [draft, setDraft] = useState<Goal[]>(goals);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!dirty) setDraft(board.room.goals ?? reveal?.payload.goals ?? []);
  }, [goalKey, dirty, board.room.goals, reveal?.payload.goals]);

  useEffect(() => {
    if (reveal?.generation == null || reduce) {
      setStage(2);
      return;
    }
    setStage(0);
    const themesTimer = window.setTimeout(() => setStage(1), 700);
    const storyTimer = window.setTimeout(() => setStage(2), 1400);
    return () => {
      window.clearTimeout(themesTimer);
      window.clearTimeout(storyTimer);
    };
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
      <Timeline columns={board.timeline} facilitator={facilitator} onMove={onMove} />
      {stage >= 1 ? (
        <div className="cluster-grid" data-testid="themes">
          {reveal.payload.themes.map((theme, index) => (
            <section key={theme.name} className="theme-card">
              <h3>{theme.name}</h3>
              <p className="control">{themeControl(theme) === "above" ? "Needs a decision above the team" : "Team can change this"}</p>
              <p>{theme.count} notes</p>
              {theme.quotes.map((item) => (
                <article key={item} className="note-card cluster-card" style={{ animationDelay: reduce ? undefined : `${index * 80}ms` }}>
                  <p>{item}</p>
                </article>
              ))}
            </section>
          ))}
        </div>
      ) : (
        <p className="status">Notes are on the timeline. Themes are next.</p>
      )}
      {stage >= 2 ? (
        <article className="story-panel report-block is-in" key={reveal.generation}>
          <p className="eyebrow">{board.room.period.storyTitle}</p>
          <h2 data-testid="story-headline">{reveal.payload.story.headline}</h2>
          {reveal.payload.story.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </article>
      ) : null}
      {stage >= 2 ? (
        <section className="report-block">
          <h3>Top voted</h3>
          <div className="cluster-grid">
            {reveal.payload.highlights.map((item) => (
              <article key={item.noteId} className="highlight">
                <span className="vote-badge" aria-hidden="true">{item.votes}</span>
                <p>{item.text}</p>
                <p>{item.why}</p>
              </article>
            ))}
          </div>
        </section>
      ) : null}
      {stage >= 2 ? (
        <section className="report-block">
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
                    {goal.rewriteChoice === "accepted" && goal.experiment ? (
                      <p data-testid="success-signal">{successLine(goal.experiment.successSignal)} Check date {goal.experiment.checkDate}</p>
                    ) : null}
                  </>
                ) : (
                  <>
                    <h4>{goal.title}</h4>
                    <p>{goal.detail}</p>
                    <p>Owner: {goal.ownerPlaceholder}</p>
                    <p>Metric: {goal.metric}</p>
                    {goal.rewriteChoice === "accepted" && goal.experiment ? (
                      <p data-testid="success-signal">{successLine(goal.experiment.successSignal)} Check date {goal.experiment.checkDate}</p>
                    ) : null}
                  </>
                )}
                {canEdit && goal.clarity === "vague" && goal.rewriteChoice === "pending" && goal.experiment ? (
                  <div className="coach" data-testid="goal-coach">
                    <p>Vague. Try it as a small experiment.</p>
                    <p>{goal.experiment.action}</p>
                    <p>{successLine(goal.experiment.successSignal)}</p>
                    <p>Check date {goal.experiment.checkDate}</p>
                    <button type="button" className="btn btn-primary" data-testid="accept-rewrite" disabled={busy} onClick={() => onCoach(index, "accepted")}>
                      Accept rewrite
                    </button>
                    <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => onCoach(index, "kept")}>
                      Keep original
                    </button>
                  </div>
                ) : null}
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
      {stage >= 2 && board.brief ? (
        <section className="brief report-block" data-testid="brief">
          <p className="eyebrow" data-testid="brief-audience">{teamPreset(board.room.teamType).briefAudience} brief · {BRIEF_STATUS_LABEL[board.brief.status]}</p>
          <h3>{board.brief.title}</h3>
          {board.brief.evidence.map((line) => <blockquote key={line}>{line}</blockquote>)}
          <p>{board.brief.impact}</p>
          <p>{board.brief.ask}</p>
          {board.brief.replyBy ? <p>Reply by {board.brief.replyBy}</p> : null}
          <p className="source-line">{ALIGNMENT_SOURCE}</p>
          {facilitator && onSaveBrief && onBriefStatus ? (
            <BriefControls brief={board.brief} busy={busy} onSave={onSaveBrief} onStatus={onBriefStatus} />
          ) : null}
          <Link data-testid="brief-link" to={board.brief.path}>Open the brief</Link>
        </section>
      ) : null}
    </div>
  );
}

function BriefControls({
  brief,
  busy,
  onSave,
  onStatus,
}: {
  brief: PublicBrief;
  busy: boolean;
  onSave: (brief: Omit<PublicBrief, "status" | "path">) => void;
  onStatus: (status: PublicBrief["status"]) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    title: brief.title,
    impact: brief.impact,
    alreadyTried: brief.alreadyTried,
    ask: brief.ask,
    replyBy: brief.replyBy ?? "",
    workaround: brief.workaround ?? "",
  });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));
  function open() {
    setForm({
      title: brief.title,
      impact: brief.impact,
      alreadyTried: brief.alreadyTried,
      ask: brief.ask,
      replyBy: brief.replyBy ?? "",
      workaround: brief.workaround ?? "",
    });
    setEditing(true);
  }
  return (
    <div className="brief-controls">
      <label className="field">
        <span>Status</span>
        <select
          data-testid="brief-status"
          value={brief.status}
          disabled={busy}
          onChange={(event) => onStatus(event.target.value as PublicBrief["status"])}
        >
          {(Object.keys(BRIEF_STATUS_LABEL) as PublicBrief["status"][]).map((key) => (
            <option key={key} value={key}>{BRIEF_STATUS_LABEL[key]}</option>
          ))}
        </select>
      </label>
      {editing ? (
        <form
          className="brief-form"
          data-testid="brief-form"
          onSubmit={(event) => {
            event.preventDefault();
            onSave({
              title: form.title,
              evidence: brief.evidence,
              impact: form.impact,
              alreadyTried: form.alreadyTried,
              ask: form.ask,
              replyBy: form.replyBy || null,
              workaround: form.workaround || null,
            });
            setEditing(false);
          }}
        >
          <label className="field"><span>Title</span><input data-testid="brief-title" value={form.title} maxLength={80} onChange={set("title")} /></label>
          <label className="field"><span>Impact</span><textarea value={form.impact} maxLength={400} onChange={set("impact")} /></label>
          <label className="field"><span>What the team already tried</span><textarea value={form.alreadyTried} maxLength={400} onChange={set("alreadyTried")} /></label>
          <label className="field"><span>The ask</span><textarea data-testid="brief-ask" value={form.ask} maxLength={300} onChange={set("ask")} /></label>
          <label className="field"><span>Reply by</span><input type="date" value={form.replyBy} onChange={set("replyBy")} /></label>
          <label className="field"><span>Workaround the team can own</span><textarea value={form.workaround} maxLength={300} onChange={set("workaround")} /></label>
          <div className="row-actions">
            <button type="submit" className="btn btn-primary" data-testid="save-brief" disabled={busy}>Save brief</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn btn-ghost" data-testid="edit-brief" disabled={busy} onClick={open}>Edit brief</button>
      )}
    </div>
  );
}
