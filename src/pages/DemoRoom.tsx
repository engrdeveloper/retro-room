import type { BoardResponse } from "@shared/types";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { DemoAiBadge, Logo, MaskIcon } from "../components/bits";
import { Timeline } from "../components/Timeline";

export function DemoRoom() {
  const { teamType = "" } = useParams();
  const [board, setBoard] = useState<BoardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.demoBoard(teamType).then(setBoard).catch((reason) => {
      setError(reason instanceof Error ? reason.message : "Could not open the demo.");
    });
  }, [teamType]);

  if (error) return <main className="sheet"><p className="alert" role="alert">{error}</p></main>;
  if (!board) return <p className="status">Opening the demo…</p>;

  return (
    <>
      <header className="topbar">
        <Link className="brand" to="/"><Logo /> Retro Room</Link>
        <h1 className="team-period" data-testid="team-period">
          <span className="team">{board.room.teamName}</span>
          <span aria-hidden="true"> · </span>
          <span>{board.room.period.headerPeriod}</span>
        </h1>
        <div className="top-actions">
          {board.aiMode === "mock" ? <DemoAiBadge /> : null}
          <span className="demo-room">View-only demo</span>
          <Link to="/use-cases">Use cases</Link>
        </div>
      </header>
      <main className="board" data-testid="demo-board">
        <p className="banner">A fictional team. Looking does not add you to the room.</p>
        <div className="row-actions">
          <Link className="btn btn-ghost" to={board.room.storyPath}>Story</Link>
          {board.brief ? <Link className="btn btn-ghost" to={board.brief.path}>Brief</Link> : null}
        </div>
        <Timeline columns={board.timeline} />
        <div className="columns">
          {board.columns.map((column) => (
            <section key={column.id} className="column" data-testid="column" aria-label={column.title}>
              <h2 className="column-title">{column.title}</h2>
              {board.notes.filter((note) => note.columnId === column.id).map((note) => (
                <article key={note.id} className="note-card" data-testid="note-card">
                  <p>{note.body}</p>
                  <div className="note-meta">
                    {note.anonymous ? <span className="chip chip-anon"><MaskIcon /> Anonymous</span> : <span className="chip">{note.authorName}</span>}
                  </div>
                </article>
              ))}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
