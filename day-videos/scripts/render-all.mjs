// Renders each day (Malayalam by default) to out/day-NN-<lang>.mp4, plus a WhatsApp-sized copy in out/whatsapp/. Bundles once.
// Usage: npm run render            (all 27 days, Malayalam)
//        npm run render -- 1 5     (days 1 and 5; add "en" for English, "thamarassery" for the diocese badge)
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { createRequire } from "node:module";
import path from "node:path";
import { toWhatsapp } from "./whatsapp.mjs";

const days = createRequire(import.meta.url)("../src/days.json");
const args = process.argv.slice(2);
const langs = args.filter((a) => a === "en" || a === "ml");
const site = args.includes("thamarassery") ? "thamarassery" : "state"; // npm run render -- 3 thamarassery
const pick = args.map(Number).filter(Boolean);

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
for (const { day } of days.filter((d) => !pick.length || pick.includes(d.day))) {
  for (const lang of langs.length ? langs : ["ml"]) {
    const inputProps = { day, lang, site };
    const chromiumOptions = { gl: "angle" }; // WebGL for the 3D village
    const composition = await selectComposition({ serveUrl, id: "Day", inputProps, chromiumOptions });
    const outputLocation = `out/day-${String(day).padStart(2, "0")}-${lang}${site === "state" ? "" : `-${site}`}.mp4`;
    await renderMedia({ composition, serveUrl, codec: "h264", outputLocation, inputProps, chromiumOptions });
    console.log("rendered", outputLocation);
    toWhatsapp(path.basename(outputLocation)); // the copy to send: out/whatsapp/
  }
}
