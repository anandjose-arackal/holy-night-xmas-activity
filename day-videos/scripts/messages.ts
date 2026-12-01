// Writes one WhatsApp message per day, to send with that day's video, for each site (lib/site.ts):
// out/whatsapp.md (Kerala State) and out/whatsapp-thamarassery.md. Run `npm run data` first.
// DRAFT — the Malayalam wording needs the same review as the mission text.
import { mkdirSync, writeFileSync } from "node:fs";
import days from "../src/days.json" with { type: "json" };

const GROUP = "https://chat.whatsapp.com/DAv9foJqHAI1Zz8PCWGfKh?s=cl&p=a&mlu=4&ilr=4";
const SITES = [
  { file: "whatsapp.md", video: "", app: "https://xmas.ourcml.in", group: GROUP, by: "ചെറുപുഷ്പ മിഷൻ ലീഗ്, കേരള സംസ്ഥാനം" },
  { file: "whatsapp-thamarassery.md", video: "-thamarassery", app: "https://xmasblossoms.ourcml.in", group: null, by: "ചെറുപുഷ്പ മിഷൻ ലീഗ്, താമരശ്ശേരി രൂപത" },
];

const message = (d: (typeof days)[number], s: (typeof SITES)[number]) => {
  const t = d.ml;
  return [
    `🎄 *ദിവസം ${d.label}: ${t.title}*`,
    "",
    `🎁 ഇന്നത്തെ നിധി: *${t.treasure.name}*`,
    `📖 ഇന്നത്തെ തിരുവചനം: ${t.ref}`,
    ...(d.gospel ? [`✝️ ഇന്നത്തെ സുവിശേഷം: ${d.gospel.ml}`] : []),
    `✅ ഇന്നത്തെ ദൗത്യം: ${t.task}`,
    `🙏 പ്രാർത്ഥന: ${t.pray.line} (${t.pray.count} തവണ)`,
    "",
    "വീഡിയോ കണ്ടശേഷം ആപ്പിൽ ലോഗിൻ ചെയ്ത് ദൗത്യം പൂർത്തിയാക്കൂ, ക്വിസിൽ പങ്കെടുക്കൂ, നിന്റെ ഗ്രാമം പണിയൂ!",
    `👉 ${s.app}`,
    "",
    ...(s.group ? [`കൂട്ടുകാരെയും ക്ഷണിക്കൂ. ഞങ്ങളുടെ WhatsApp ഗ്രൂപ്പിൽ ചേരാൻ: ${s.group}`, ""] : []),
    `_${s.by}_`,
  ].join("\n");
};

mkdirSync(new URL("../out/", import.meta.url), { recursive: true });
for (const s of SITES) {
  const md = days.map((d) => `## Day ${d.label} (out/day-${String(d.day).padStart(2, "0")}-ml${s.video}.mp4)\n\n${message(d, s)}\n`).join("\n");
  writeFileSync(new URL(`../out/${s.file}`, import.meta.url), md);
  console.log(`wrote out/${s.file} (${days.length} messages)`);
}
