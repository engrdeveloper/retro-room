import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QrCode({ value, label }: { value: string; label: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let cancel = false;
    QRCode.toDataURL(value, { margin: 1, width: 280, color: { dark: "#1c1917", light: "#ffffff" } })
      .then((url) => {
        if (!cancel) setSrc(url);
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [value]);
  if (!src) return <p className="status">Preparing the code…</p>;
  return <img className="qr" src={src} width={280} height={280} alt={label} data-testid="join-qr" />;
}
