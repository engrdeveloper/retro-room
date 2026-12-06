import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";

export function DemoRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    api
      .demo()
      .then(() => navigate("/demo/software", { replace: true }))
      .catch(() => navigate("/", { replace: true }));
  }, [navigate]);
  return <p className="status">Opening the demo room…</p>;
}
