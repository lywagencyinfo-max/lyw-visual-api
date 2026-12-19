import { Component, useEffect, useState, type ReactNode } from "react";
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

/** Écran de secours : un message et l'erreur exacte plutôt qu'une page vide. */
function crashScreen(error: unknown): string {
  const detail = String((error as Error)?.stack || (error as Error)?.message || error)
    .slice(0, 600)
    .replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  return `<div style="padding:32px 16px;max-width:560px;margin:0 auto;font-family:system-ui;color:#f4f3ef">
  <p style="font-size:20px;font-weight:800;margin:0 0 8px">L'application n'a pas pu s'afficher</p>
  <p style="color:#b9b7b0;margin:0 0 16px">Réessaie. Si le problème continue, envoie une capture de cet écran.</p>
  <button onclick="location.reload()" style="background:#6ed3c0;color:#101013;border:0;border-radius:12px;padding:12px 18px;font-weight:800;font-size:15px">Réessayer</button>
  <button onclick="location.hash='';location.reload()" style="margin-left:8px;background:#2c2c35;color:#f4f3ef;border:0;border-radius:12px;padding:12px 18px;font-weight:700;font-size:15px">Accueil</button>
  <pre style="margin-top:20px;white-space:pre-wrap;word-break:break-word;font-size:11px;color:#7d7b75">${detail}</pre>
</div>`;
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown };
  static getDerivedStateFromError(error: unknown) {
    return { error };
  }
  render() {
    if (this.state.error) return <div dangerouslySetInnerHTML={{ __html: crashScreen(this.state.error) }} />;
    return this.props.children;
  }
}

const root = document.getElementById("root")!;
root.innerHTML = '<p style="padding:32px 16px;color:#7d7b75;font-family:system-ui">Chargement de ton profil…</p>';

// Une erreur avant le premier affichage laisserait la page vide : on montre l'écran de secours
let mounted = false;
window.addEventListener("error", (e) => {
  if (!mounted) root.innerHTML = crashScreen(e.error ?? e.message);
});

startCloudSync().finally(() => {
  // Un abonné qui a déjà un programme arrive directement sur sa séance du jour
  if (!location.hash && kv.get(PROFILE_KEY)) location.hash = "app";
  root.innerHTML = "";
  try {
    createRoot(root).render(
      <ErrorBoundary>
        <ContentProvider>
          <App />
        </ContentProvider>
      </ErrorBoundary>,
    );
    mounted = true;
  } catch (error) {
    root.innerHTML = crashScreen(error);
  }
});
