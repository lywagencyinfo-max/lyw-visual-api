import { kv } from "@/lib/kv";
import { CONTENT_KEYS } from "@/lib/content/repo";
import { DONE_KEY, PROFILE_KEY, RESULTS_KEY } from "@/lib/store";

/**
 * Aperçu claude.ai : la visionneuse ne garde pas toujours le stockage du navigateur d'une ouverture
 * à l'autre. On sauvegarde donc l'état dans la base privée de chaque visiteur (data/users/<id>/…),
 * via les capacités `db` et `user` de l'artefact.
 */
const DOCS: Record<string, Record<string, string>> = {
  app: { profile: PROFILE_KEY, done: DONE_KEY, results: RESULTS_KEY },
  // Séparé : les photos de l'espace admin peuvent dépasser la taille maximale d'un document
  content: { exercises: CONTENT_KEYS.exercises, wods: CONTENT_KEYS.wods },
};

type DocRef = { get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>; set(d: Record<string, unknown>): Promise<void> };
type ClaudeApi = { use(name: string): Promise<unknown> };

function docOf(key: string): string | undefined {
  return Object.keys(DOCS).find((doc) => Object.values(DOCS[doc]).includes(key));
}

function bodyOf(doc: string): Record<string, string> {
  const body: Record<string, string> = {};
  for (const [field, key] of Object.entries(DOCS[doc])) {
    const value = kv.get(key);
    if (value !== null) body[field] = value;
  }
  return body;
}

/** Charge l'état sauvegardé avant le premier affichage, puis enregistre chaque changement. */
export async function startCloudSync(): Promise<void> {
  const claude = (window as unknown as { claude?: ClaudeApi }).claude;
  if (typeof claude?.use !== "function") return;

  const connect = (async () => {
    const [db, user] = (await Promise.all([claude.use("db"), claude.use("user")])) as [
      { doc(path: string): DocRef } | null,
      { id(): Promise<string | null> } | null,
    ];
    if (!db || !user) return null;
    const id = await user.id();
    if (!id) return null;
    const refs = Object.fromEntries(Object.keys(DOCS).map((doc) => [doc, db.doc(`data/users/${id}/${doc}`)])) as Record<string, DocRef>;
    const snaps = await Promise.all(Object.keys(DOCS).map(async (doc) => [doc, await refs[doc].get()] as const));
    return { refs, snaps };
  })().catch(() => null);

  const res = await Promise.race([connect, new Promise<null>((r) => setTimeout(() => r(null), 6000))]);
  if (!res) return;

  const missing: string[] = [];
  for (const [doc, snap] of res.snaps) {
    const data = snap.exists ? snap.data() : undefined;
    if (!data) {
      missing.push(doc);
      continue;
    }
    const values: Record<string, string> = {};
    for (const [field, key] of Object.entries(DOCS[doc])) if (typeof data[field] === "string") values[key] = data[field] as string;
    kv.hydrate(values);
  }

  // Une écriture à la fois par document, regroupée après une courte pause
  const queue: Record<string, Promise<void>> = {};
  const timers: Record<string, ReturnType<typeof setTimeout>> = {};
  const save = (doc: string) => {
    clearTimeout(timers[doc]);
    timers[doc] = setTimeout(() => {
      queue[doc] = (queue[doc] ?? Promise.resolve()).then(() => res.refs[doc].set(bodyOf(doc)).catch(() => {}));
    }, 700);
  };
  kv.onWrite((key) => {
    const doc = docOf(key);
    if (doc) save(doc);
  });

  // Première visite synchronisée : on envoie ce que ce navigateur avait déjà
  for (const doc of missing) if (Object.keys(bodyOf(doc)).length) save(doc);
}
