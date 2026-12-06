import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { Logo } from "../components/bits";
import { SiteFooter } from "../components/SiteFooter";
import type { BoardResponse } from "@shared/types";
import { Board } from "./Board";
import { loadJoinSession, saveSession } from "../session";

export function JoinRoom() {
  const { token = "" } = useParams();
  const [params] = useSearchParams();
  const [preview, setPreview] = useState<{ teamName: string; headerPeriod: string } | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<{ token: string; board: BoardResponse } | null>(null);

  useEffect(() => {
    const existing = loadJoinSession(token);
    if (existing) {
      api.board(existing.roomId, existing.participantToken).then((board) => {
        setSession({ token: existing.participantToken, board });
      }).catch(() => undefined);
    }
    api.joinPreview(token).then(setPreview).catch((reason) => {
      setError(reason instanceof Error ? reason.message : "Could not open the room.");
    });
  }, [token]);

  useEffect(() => {
    if (params.get("guest") !== "1" || session) return;
    let cancel = false;
    api.join(token, "Guest").then((joined) => {
      if (cancel) return;
      saveSession({ roomId: joined.board.room.id, participantToken: joined.participantToken }, token);
      setSession({ token: joined.participantToken, board: joined.board });
    }).catch((reason) => {
      if (!cancel) setError(reason instanceof Error ? reason.message : "Could not join.");
    });
    return () => {
      cancel = true;
    };
  }, [params, session, token]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const joined = await api.join(token, name);
      saveSession({ roomId: joined.board.room.id, participantToken: joined.participantToken }, token);
      setSession({ token: joined.participantToken, board: joined.board });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not join.");
    }
  }

  if (session) return <Board initial={session.board} participantToken={session.token} />;
  return (
    <>
      <header className="topbar">
        <Link className="brand" to="/"><Logo /> Retro Room</Link>
      </header>
      <main className="sheet">
        <p className="eyebrow">Join</p>
        <h1>{preview ? `Join ${preview.teamName}` : "Join the retro"}</h1>
        {preview ? <p className="lede">{preview.headerPeriod}. Pick the name the team should see.</p> : null}
        {error ? <p className="alert" role="alert">{error}</p> : null}
        {params.get("guest") === "1" ? <p className="status">Joining as Guest…</p> : (
          <form className="form" onSubmit={onSubmit}>
            <label className="field">
              <span>Display name</span>
              <input data-testid="display-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={40} autoComplete="nickname" />
            </label>
            <button className="btn btn-primary" type="submit">Join the retro</button>
          </form>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
