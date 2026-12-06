import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { DemoAiBadge, Logo } from "../components/bits";
import { DEMO_ROOMS, TEAM_PRESETS, TEAM_TYPES } from "@shared/teams";

export function Landing() {
  const [mock, setMock] = useState(false);
  useEffect(() => {
    api.health().then((health) => setMock(health.aiMode === "mock")).catch(() => setMock(false));
  }, []);

  return (
    <div className="landing">
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <a className="brand" href="/">
          <Logo /> Retro Room
        </a>
        <nav className="top-actions" aria-label="Site">
          <Link to="/use-cases">Use cases</Link>
          {mock ? <DemoAiBadge /> : null}
        </nav>
      </header>
      <main id="main" className="hero-wrap">
        <div className="hero">
          <p className="eyebrow">Year in review</p>
          <h1>Your team's year, told by your team</h1>
          <p className="lede">
            For cafés, clinics, shops, hotels, warehouses, salons, crews, and dev teams. Collect notes,
            vote on what matters, and leave with a story and three goals.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/new" data-testid="start-retro">
              Start a retro
            </Link>
            <Link className="btn btn-ghost" to="/demo/software" data-testid="try-demo">
              Try the demo room
            </Link>
          </div>
        </div>
        <div className="mini-board" aria-hidden="true">
          <div className="mini-col">
            <div className="mini-card" />
            <div className="mini-card short" />
          </div>
          <div className="mini-col">
            <div className="mini-card short" />
            <div className="mini-card" />
          </div>
          <div className="mini-col">
            <div className="mini-card" />
          </div>
        </div>
        <section className="demo-grid" aria-labelledby="demo-grid-title">
          <div className="demo-grid-head">
            <h2 id="demo-grid-title">See a demo for your kind of team</h2>
            <Link to="/use-cases">Read the use cases</Link>
          </div>
          <ul>
            {TEAM_TYPES.map((id) => {
              const preset = TEAM_PRESETS[id];
              const demo = id === "other" ? null : DEMO_ROOMS[id];
              return (
                <li key={id}>
                  {demo ? (
                    <Link to={`/story/${demo.story}`} data-testid={`demo-card-${id}`}>
                      <strong>{preset.label}</strong>
                      <span>{demo.name}</span>
                    </Link>
                  ) : (
                    <Link to="/use-cases/other">
                      <strong>{preset.label}</strong>
                      <span>Any other team</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <ol className="steps">
          <li>
            <strong>01 Collect</strong>
            <p>Wins, pain, lessons, and shout-outs. Post anonymously when you need to.</p>
          </li>
          <li>
            <strong>02 Vote</strong>
            <p>Three dots each. Spend them on the notes the team should talk about.</p>
          </li>
          <li>
            <strong>03 Reveal</strong>
            <p>A story of the period, the themes in the notes, and three goals for what comes next.</p>
          </li>
        </ol>
      </main>
    </div>
  );
}
