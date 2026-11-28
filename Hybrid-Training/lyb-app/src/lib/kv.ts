/**
 * Petit stockage clé → texte de l'application.
 * Écrit dans le navigateur (localStorage) et garde une copie en mémoire, pour que l'app reste
 * utilisable quand le navigateur refuse le stockage (navigation privée, visionneuse intégrée).
 * `hydrate` et `onWrite` permettent de brancher une sauvegarde en ligne par-dessus.
 */
type WriteListener = (key: string) => void;

const memory = new Map<string, string>();
const listeners = new Set<WriteListener>();

export const kv = {
  get(key: string): string | null {
    if (memory.has(key)) return memory.get(key)!;
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },

  /** Renvoie false si le navigateur n'a pas pu enregistrer (la copie en mémoire reste valable). */
  set(key: string, value: string): boolean {
    memory.set(key, value);
    let persisted = true;
    try {
      localStorage.setItem(key, value);
    } catch {
      persisted = false;
    }
    listeners.forEach((l) => l(key));
    return persisted;
  },

  remove(key: string) {
    memory.delete(key);
    try {
      localStorage.removeItem(key);
    } catch {}
    listeners.forEach((l) => l(key));
  },

  /** Charge des valeurs venues d'une sauvegarde en ligne, avant le premier affichage. */
  hydrate(values: Record<string, string>) {
    for (const [key, value] of Object.entries(values)) {
      memory.set(key, value);
      try {
        localStorage.setItem(key, value);
      } catch {}
    }
  },

  onWrite(listener: WriteListener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
