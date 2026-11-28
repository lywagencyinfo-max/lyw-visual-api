import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Home from "@/app/page";
import Demarrer from "@/app/demarrer/page";
import Profil from "@/app/profil/page";
import Admin from "@/app/admin/page";
import Dashboard from "@/app/app/page";
import { ContentProvider } from "@/lib/content/useContent";
import { kv } from "@/lib/kv";
import { PROFILE_KEY } from "@/lib/store";
import { startCloudSync } from "./cloud-sync";
import { subscribe } from "./shims/router";

const ROUTES = ["demarrer", "app", "profil", "admin"];

function route() {
  const h = location.hash.replace("#", "");
  return ROUTES.includes(h) ? h : "accueil";
}

function App() {
  const [r, setR] = useState(route());
  const [k, setK] = useState(0);
  useEffect(() => {
    const on = () => setR(route());
    window.addEventListener("hashchange", on);
    const off = subscribe(() => setK((x) => x + 1));
    return () => {
      window.removeEventListener("hashchange", on);
      off();
    };
  }, []);
  if (r === "demarrer") return <Demarrer key={k} />;
  if (r === "app") return <Dashboard key={k} />;
  if (r === "profil") return <Profil key={k} />;
  if (r === "admin") return <Admin key={k} />;
  return <Home />;
}

const root = document.getElementById("root")!;
root.innerHTML = '<p style="padding:32px 16px;color:#7d7b75;font-family:system-ui">Chargement de ton profil…</p>';

startCloudSync().finally(() => {
  // Un abonné qui a déjà un programme arrive directement sur sa séance du jour
  if (!location.hash && kv.get(PROFILE_KEY)) location.hash = "app";
  root.innerHTML = "";
  createRoot(root).render(
    <ContentProvider>
      <App />
    </ContentProvider>,
  );
});
