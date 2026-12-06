import { useEffect, type ReactNode } from "react";

export function Logo() {
  return (
    <span className="logo-tile" aria-hidden="true">
      R
    </span>
  );
}

export function MaskIcon() {
  return (
    <svg className="mask" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M2.8 10.2C4.8 7 8 5 12 5s7.2 2 9.2 5.2c.4.6.4 1.4 0 2C19.2 15.4 16 17.2 12 17.2S4.8 15.4 2.8 12.2c-.4-.6-.4-1.4 0-2Zm2.2 1c1.5 2 4 3.2 7 3.2s5.5-1.2 7-3.2c-1.5-2-4-3.2-7-3.2s-5.5 1.2-7 3.2ZM8.2 19.2h7.6c.7 1.2 1.6 1.8 2.6 1.8H5.6c1 0 1.9-.6 2.6-1.8Z"
      />
    </svg>
  );
}

export function DemoAiBadge() {
  return (
    <span className="demo-ai" data-testid="demo-ai-badge">
      Demo AI
    </span>
  );
}

export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="scrim" onMouseDown={onClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id="dialog-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}
