// Construit l'aperçu claude.ai : l'application complète dans un seul fichier HTML.
// Usage : npm run build (pour le CSS) puis node preview/build.mjs [sortie.html]
import { build } from "esbuild";
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const out = resolve(process.argv[2] ?? join(app, "preview/dist/lift-your-body.html"));

const result = await build({
  entryPoints: [join(app, "preview/entry.tsx")],
  bundle: true,
  minify: true,
  format: "iife",
  // Anciennes versions de Safari / iPhone : syntaxe récente réécrite
  target: ["es2019", "safari13"],
  jsx: "automatic",
  write: false,
  loader: { ".css": "empty" },
  alias: {
    "next/link": join(app, "preview/shims/next-link.tsx"),
    "next/navigation": join(app, "preview/shims/next-navigation.ts"),
    "@": join(app, "src"),
  },
  define: {
    "process.env.NODE_ENV": '"production"',
    // L'aperçu reste en mode démo pour l'espace admin
    "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": "undefined",
  },
});

const cssDir = join(app, ".next/static/chunks");
const cssFile = readdirSync(cssDir).find((f) => f.endsWith(".css"));
if (!cssFile) throw new Error("CSS introuvable : lance d'abord `npm run build`.");
const css = readFileSync(join(cssDir, cssFile), "utf8");
// Caractères de contrôle invisibles (venus de bibliothèques) écrits en clair : ils sont toujours
// dans des chaînes, où \uXXXX est équivalent, et certaines visionneuses les altèrent
const js = result.outputFiles[0].text
  .replaceAll("</script", "<\\/script")
  .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));

mkdirSync(dirname(out), { recursive: true });
writeFileSync(
  out,
  `<title>Lift Your Body</title>
<style>
:root{color-scheme:dark}
${css}
/* Aperçu : l'impression n'est pas disponible dans la visionneuse */
button[aria-label="Imprimer"]{display:none!important}
</style>
<div id="root"></div>
<script>${js}</script>
`,
);
console.log(`Aperçu écrit : ${out} (${Math.round((css.length + js.length) / 1024)} Ko)`);
