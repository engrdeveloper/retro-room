import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { DemoAiBadge, Logo } from "../components/bits";
import { SiteFooter } from "../components/SiteFooter";
import { TeamIcon } from "../components/TeamIcon";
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
          <ul className="stats">
            <li><strong>9</strong><span>kinds of team</span></li>
            <li><strong>3</strong><span>phases, then a story</span></li>
            <li><strong>0</strong><span>accounts to create</span></li>
          </ul>
        </div>
        <aside className="product-frame" aria-hidden="true">
          <div className="product-chrome">
            <i /><i /><i />
            <strong>Harbor & Co. · Year in review</strong>
          </div>
          <div className="mini-board">
            <div className="mini-col">
              <p>Wins</p>
              <div className="mini-card"><span>Shipped the billing rewrite</span><em>Avery</em></div>
              <div className="mini-card short"><span>Quiet Friday deploy</span><em>Anonymous</em></div>
            </div>
            <div className="mini-col">
              <p>Pain</p>
              <div className="mini-card"><span>The handoff still lives in chat</span><em>3 dots</em></div>
            </div>
            <div className="mini-col">
              <p>Goals</p>
              <div className="mini-card"><span>Name an owner before Friday</span><em>Clear</em></div>
            </div>
          </div>
        </aside>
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
                      <span className="icon-tile"><TeamIcon type={id} /></span>
                      <strong>{preset.label}</strong>
                      <span>{demo.name}</span>
                    </Link>
                  ) : (
                    <Link to="/use-cases/other">
                      <span className="icon-tile"><TeamIcon type={id} /></span>
                      <strong>{preset.label}</strong>
                      <span>Any other team</span>
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <section className="how" aria-labelledby="how-title">
          <h2 id="how-title">How it works</h2>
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
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
