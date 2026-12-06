import { DEMO_ROOMS, TEAM_PRESETS, TEAM_TYPES, type TeamType } from "@shared/teams";
import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { Logo } from "../components/bits";
import { SiteFooter } from "../components/SiteFooter";
import { TeamIcon } from "../components/TeamIcon";

const FEATURES = [
  { title: "Anonymous notes", body: "A safety note, a guest complaint, or a rota problem often will not be said with a name on it. Anonymous is the default in clinics, kitchens, shops, hotels, warehouses, salons, and on site." },
  { title: "Phases", body: "Collect, then vote, then reveal. The room does not talk over the notes, and it does not vote before the notes exist." },
  { title: "Voting", body: "Three dots. The team spends them on what is worth the meeting, not on whoever speaks first." },
  { title: "AI themes", body: "The notes are grouped in the team's own words. Mock mode does it from the board. Live mode uses the same shape, clipped so a long reply still lands." },
  { title: "Timeline", body: "A shift, a week, or a year only makes sense in order. Milestones and dated notes sit on a spine before the themes." },
  { title: "Goal coach", body: "A vague wish becomes a small experiment: an action, the sentence 'We'll know it worked when…', and a check date. The team can accept it or keep the original." },
  { title: "Brief for the people above the team", body: "About a third of retro actions fail because they need a decision the team cannot make. The brief is one page, quotes only, addressed to the owner, head office, clinic management, the site manager, or the general manager, with a status from Draft to Answered." },
  { title: "Story page", body: "A link anyone can read, and a Markdown export, so the period does not stay in the room." },
  { title: "QR join and the staff poster", body: "A code on the wall. Scan, pick a name, write the note. No account, and no one has to type a URL with flour on their hands." },
  { title: "View-only demos", body: "The sample rooms are fictional and stay clean. Opening one does not add you as a participant." },
];

function setMeta(name: string, content: string) {
  let tag = document.querySelector(`meta[property="${name}"], meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement("meta");
    if (name.startsWith("og:")) tag.setAttribute("property", name);
    else tag.setAttribute("name", name);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export function UseCases() {
  const { teamType } = useParams();
  const focus = teamType && teamType in TEAM_PRESETS ? (teamType as TeamType) : null;

  useEffect(() => {
    const preset = focus ? TEAM_PRESETS[focus] : null;
    const title = preset ? `${preset.label} retrospectives · Retro Room` : "Use cases · Retro Room";
    const description = preset
      ? preset.problem
      : "Retrospectives for cafés, clinics, shops, hotels, warehouses, salons, crews, and dev teams.";
    document.title = title;
    setMeta("description", description);
    setMeta("og:title", title);
    setMeta("og:description", description);
    setMeta("og:type", "website");
  }, [focus]);

  const types = focus ? [focus] : TEAM_TYPES;

  return (
    <div className="use-cases">
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <Link className="brand" to="/"><Logo /> Retro Room</Link>
        <nav className="top-actions" aria-label="Site">
          <Link to="/use-cases" aria-current={focus ? undefined : "page"}>Use cases</Link>
          <Link className="btn btn-primary" to="/new">Start a retro</Link>
        </nav>
      </header>
      <main id="main" className="sheet use-sheet">
        <p className="eyebrow">Use cases</p>
        <h1>{focus ? TEAM_PRESETS[focus].label : "A retro for the team you actually have"}</h1>
        <p className="lede">
          The format grew up in software. The need did not. A café, a clinic, a shop, a hotel, a warehouse, a salon, a crew, and a dev team all finish a period with things they can change and things only someone above them can.
        </p>
        {types.map((id) => {
          const preset = TEAM_PRESETS[id];
          const demo = id === "other" ? null : DEMO_ROOMS[id];
          return (
            <article key={id} id={id} className="slide">
              {focus ? null : <h2><TeamIcon type={id} /> {preset.label}</h2>}
              <p>{preset.problem}</p>
              <p>{preset.how}</p>
              <p>Columns: {preset.columns.map((column) => column.title).join(", ")}. The brief goes to the {preset.briefAudience}. {preset.anonymousDefault ? "Anonymous is on by default." : "Names stay on the note unless someone chooses otherwise."}</p>
              {demo ? (
                <figure className="shot">
                  <img src={`/use-cases/${id}.webp`} alt={`${preset.label} demo board in Retro Room, showing columns and notes for ${demo.name}`} width={960} height={540} />
                  <figcaption>{demo.name}, a fictional {preset.label.toLowerCase()}.</figcaption>
                </figure>
              ) : null}
              <div className="row-actions">
                {demo ? <Link className="btn btn-primary" to={`/demo/${id}`}>Try the demo</Link> : <Link className="btn btn-primary" to="/new">Start a retro</Link>}
                {focus ? null : <Link className="btn btn-ghost" to={`/use-cases/${id}`}>Read this one <span aria-hidden="true">→</span></Link>}
              </div>
            </article>
          );
        })}
        {focus ? null : (
          <section className="slide">
            <h2>Why each feature matters</h2>
            {FEATURES.map((feature) => (
              <article key={feature.title}>
                <h3>{feature.title}</h3>
                <p>{feature.body}</p>
              </article>
            ))}
            <figure className="shot">
              <img src="/use-cases/timeline.webp" alt="A month-by-month timeline of notes and milestones in a Retro Room reveal" width={960} height={540} />
            </figure>
            <figure className="shot">
              <img src="/use-cases/brief.webp" alt="A leadership brief in Retro Room with anonymised quotes and a status" width={960} height={540} />
            </figure>
            <figure className="shot">
              <img src="/use-cases/qr-poster.webp" alt="A print-ready staff poster with a QR code that says scan to share how this period went, anonymous" width={720} height={900} />
            </figure>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
