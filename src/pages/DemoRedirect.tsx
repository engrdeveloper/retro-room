import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export function DemoRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    api
      .demo()
      .then((demo) => navigate(`${demo.joinPath}?guest=1`, { replace: true }))
      .catch(() => navigate("/", { replace: true }));
  }, [navigate]);
  return <p className="status">Opening the demo room…</p>;
}
