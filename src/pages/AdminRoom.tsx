import type { BoardResponse } from "@shared/types";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Logo } from "../components/bits";
import { saveSession } from "../session";
import { Board } from "./Board";

export function AdminRoom() {
  const { token = "" } = useParams();
  const [session, setSession] = useState<{ participantToken: string; board: BoardResponse } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.admin(token).then((opened) => {
      saveSession({
        roomId: opened.board.room.id,
        participantToken: opened.participantToken,
        adminToken: token,
      });
      setSession({ participantToken: opened.participantToken, board: opened.board });
    }).catch((reason) => setError(reason instanceof Error ? reason.message : "Could not open the room."));
  }, [token]);

  if (error) {
    return (
      <main className="sheet">
        <p className="alert" role="alert">{error}</p>
        <Link to="/">Back home</Link>
      </main>
    );
  }
  if (!session) {
    return (
      <>
        <header className="topbar"><Link className="brand" to="/"><Logo /> Retro Room</Link></header>
        <p className="status">Opening the room…</p>
      </>
    );
  }
  return <Board initial={session.board} participantToken={session.participantToken} adminToken={token} />;
}
