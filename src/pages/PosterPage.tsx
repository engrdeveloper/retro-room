import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { Logo } from "../components/bits";
import { QrCode } from "../components/QrCode";

export function PosterPage() {
  const { token = "" } = useParams();
  const [name, setName] = useState<string | null>(null);
  const joinUrl = `${window.location.origin}/join/${token}`;

  useEffect(() => {
    document.title = "Staff poster · Retro Room";
    api.joinPreview(token).then((preview) => setName(preview.teamName)).catch(() => undefined);
  }, [token]);

  return (
    <div className="poster" data-testid="staff-poster">
      <header className="topbar no-print">
        <Link className="brand" to="/"><Logo /> Retro Room</Link>
        <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print</button>
      </header>
      <main className="poster-sheet">
        <article className="poster-card">
          <Logo />
          <p className="eyebrow">Retro Room</p>
          {name ? <h1>{name}</h1> : <p className="status">Preparing the poster…</p>}
          <p className="lede">Scan to share how this period went — anonymous.</p>
          <QrCode value={joinUrl} label={name ? `QR code to join the ${name} retro` : "QR code to join the retro"} />
          <p className="poster-url">{joinUrl}</p>
        </article>
      </main>
    </div>
  );
}
