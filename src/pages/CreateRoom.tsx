import type { PeriodKind } from "@shared/types";
import { resolvePeriod } from "@shared/period";
import { TEAM_TYPES, teamPreset, type TeamType } from "@shared/teams";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { Logo } from "../components/bits";
import { SiteFooter } from "../components/SiteFooter";
import { TeamIcon } from "../components/TeamIcon";

export function CreateRoom() {
  const navigate = useNavigate();
  const [teamName, setTeamName] = useState("");
  const [facilitatorName, setFacilitatorName] = useState("");
  const [teamType, setTeamType] = useState<TeamType>("software");
  const preset = teamPreset(teamType);
  const [periodKind, setPeriodKind] = useState<PeriodKind>("year");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const preview = resolvePeriod(periodKind, { start, end });

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await api.createRoom({
        teamName,
        facilitatorName,
        teamType,
        periodKind,
        start: periodKind === "custom" ? start : undefined,
        end: periodKind === "custom" ? end : undefined,
      });
      navigate(created.adminPath);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create the room.");
      setBusy(false);
    }
  }

  return (
    <>
      <header className="topbar">
        <Link className="brand" to="/">
          <Logo /> Retro Room
        </Link>
        <Link to="/use-cases">Use cases</Link>
      </header>
      <main className="sheet">
        <p className="eyebrow">New room</p>
        <h1>Start a retro</h1>
        <p className="lede">No account. You get a private facilitator link. Everyone else gets a join link.</p>
        <form className="form" onSubmit={onSubmit}>
          {error ? <p className="alert" role="alert">{error}</p> : null}
          <label className="field">
            <span>Team name</span>
            <input
              data-testid="team-name"
              value={teamName}
              onChange={(event) => setTeamName(event.target.value)}
              required
              maxLength={80}
              autoComplete="organization"
            />
          </label>
          <label className="field">
            <span>Your name</span>
            <input
              data-testid="facilitator-name"
              value={facilitatorName}
              onChange={(event) => setFacilitatorName(event.target.value)}
              required
              maxLength={40}
              autoComplete="name"
            />
          </label>
          <fieldset className="period-grid">
            <legend>What kind of team?</legend>
            {TEAM_TYPES.map((id) => (
              <label key={id} className={teamType === id ? "period-card is-selected" : "period-card"}>
                <input
                  type="radio"
                  name="team-type"
                  value={id}
                  checked={teamType === id}
                  data-testid={`team-${id}`}
                  onChange={() => {
                    setTeamType(id);
                    const next = teamPreset(id);
                    if (!next.periods.some((option) => option.kind === periodKind)) setPeriodKind(next.periods[0]!.kind);
                  }}
                />
                <strong><TeamIcon type={id} /> {teamPreset(id).label}</strong>
              </label>
            ))}
          </fieldset>
          <fieldset className="period-grid">
            <legend>Period this retro covers</legend>
            {preset.periods.map((option) => (
              <label
                key={option.kind}
                className={periodKind === option.kind ? "period-card is-selected" : "period-card"}
              >
                <input
                  type="radio"
                  name="period"
                  value={option.kind}
                  checked={periodKind === option.kind}
                  data-testid={`period-${option.kind}`}
                  onChange={() => setPeriodKind(option.kind)}
                />
                <strong>{option.label}</strong>
                <small>{option.hint}</small>
              </label>
            ))}
          </fieldset>
          {periodKind === "custom" ? (
            <div className="dates">
              <label className="field">
                <span>Start</span>
                <input type="date" value={start} onChange={(event) => setStart(event.target.value)} required />
              </label>
              <label className="field">
                <span>End</span>
                <input type="date" value={end} onChange={(event) => setEnd(event.target.value)} required />
              </label>
            </div>
          ) : null}
          <p className="period-preview" data-testid="period-preview">
            {"error" in preview ? preview.error : `${preview.storyTitle} · ${preview.goalsHeading}`}
          </p>
          <button className="btn btn-primary" type="submit" data-testid="create-room" disabled={busy}>
            {busy ? "Creating…" : "Create room"}
          </button>
        </form>
      </main>
      <SiteFooter />
    </>
  );
}
