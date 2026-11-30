// WhatsApp-sized copies of rendered days: 720x1280, H.264 + AAC, fast start, under 16 MB so WhatsApp sends them
// as video without re-compressing. `npm run render` makes one after every render; to redo one by hand:
// npm run whatsapp -- 3   (internal days; both sites)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** out/<name> -> out/whatsapp/<name>; returns its path. */
export function toWhatsapp(name) {
  mkdirSync("out/whatsapp", { recursive: true });
  const to = `out/whatsapp/${name}`;
  // shortcut: fixed quality (CRF 23, about 6 MB a day); raise the CRF if a day ever goes over 16 MB
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", `out/${name}`, "-vf", "scale=720:1280", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", to]);
  const mb = statSync(to).size / 1e6;
  console.log(`${to} ${mb.toFixed(1)} MB${mb > 16 ? "  (over 16 MB: WhatsApp will compress it)" : ""}`);
  return to;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const days = process.argv.slice(2).map(Number).filter(Boolean);
  if (!days.length) throw new Error("give the internal day(s): npm run whatsapp -- 3");
  for (const day of days)
    for (const site of ["", "-thamarassery"]) {
      const name = `day-${String(day).padStart(2, "0")}-ml${site}.mp4`;
      if (existsSync(`out/${name}`)) toWhatsapp(name);
      else console.warn(`skip ${name}: not rendered`);
    }
}
