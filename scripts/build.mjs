import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";

const replay = process.env.WATER_POLO_REPLAY ?? (process.env.WRANGLER_COMMAND === "dev" ? "on" : "off");
if (replay !== "on" && replay !== "off") {
  throw new Error("WATER_POLO_REPLAY must be on or off");
}
const bundle = await build({
  entryPoints: ["src/game/main.js"],
  bundle: true,
  write: false,
  format: "iife",
  define: { REPLAY_ENABLED: String(replay === "on") },
  minify: true,
  target: "es2020",
  legalComments: "inline",
});

function font(family, style) {
  return readFileSync(`node_modules/@fontsource/${family}/files/${family}-latin-${style}.woff2`, "base64");
}

const licenses = ["three", "@fontsource/barlow"]
  .map((name) => readFileSync(`node_modules/${name}/LICENSE`, "utf8"))
  .join("\n");
const html = readFileSync("src/game/shell.html", "utf8")
  .replace("SVGICON", readFileSync("public/favicon.svg", "base64"))
  .replaceAll("PNGICON", readFileSync("public/favicon-32.png", "base64"))
  .replace("FONTBODY", font("barlow", "700-normal"))
  .replace("FONTSPORT", font("barlow-condensed", "800-normal"))
  .replace("FONTTITLE", font("barlow-condensed", "900-italic"))
  .replace("<!-- GAME_BUNDLE -->", () => `<script>${bundle.outputFiles[0].text}</script>`);

writeFileSync("public/index.html", html + "\n<!--\n" + licenses.replaceAll("--", "  ") + "\n-->\n");
console.log(`Built public/index.html with replay ${replay}`);
