import { Link } from "react-router-dom";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>Retro Room</p>
      <nav aria-label="Footer">
        <Link to="/use-cases">Use cases</Link>
        <Link to="/new">Start a retro</Link>
        <Link to="/demo/software">Demo room</Link>
      </nav>
    </footer>
  );
}
