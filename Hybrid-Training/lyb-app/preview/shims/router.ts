// Navigation par hash pour l'aperçu (#demarrer, #app…) — remplace next/navigation.
let query = new URLSearchParams();
const listeners = new Set<() => void>();

export function navigate(href: string) {
  const [path, qs] = href.split("?");
  query = new URLSearchParams(qs ?? "");
  const name = path.replace(/^\//, "");
  if (location.hash.replace("#", "") === name) listeners.forEach((l) => l());
  else location.hash = name;
  window.scrollTo(0, 0);
}

export const getQuery = () => query;

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
