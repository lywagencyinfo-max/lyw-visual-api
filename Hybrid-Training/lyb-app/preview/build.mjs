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
const js = result.outputFiles[0].text.replaceAll("</script", "<\\/script");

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
