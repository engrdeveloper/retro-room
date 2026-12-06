import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { DemoAiBadge, Logo } from "../components/bits";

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
        {mock ? <DemoAiBadge /> : null}
      </header>
      <main id="main" className="hero-wrap">
        <div className="hero">
          <p className="eyebrow">Year in review</p>
          <h1>Your team's year, told by your team</h1>
          <p className="lede">
            A shared retro for the sprint you just shipped or the year you are closing. Collect notes,
            vote on what matters, and leave with a story and three goals.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary" to="/new" data-testid="start-retro">
              Start a retro
            </Link>
            <Link className="btn btn-ghost" to="/demo" data-testid="try-demo">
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
