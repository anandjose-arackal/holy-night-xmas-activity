// Bible relay invitation posters (1080x1920) for WhatsApp. Run from the project root: node posters/relay.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const POSTERS = [
  { file: "bible-relay", logo: "holy-night.webp", h: 170, url: "xmas.ourcml.in/relay", sign: "കേരള സംസ്ഥാനം" },
  { file: "bible-relay-thamarassery", logo: "xmas-blossoms.webp", h: 190, url: "xmasblossoms.ourcml.in/relay", sign: "താമരശ്ശേരി രൂപത" },
];

for (const p of POSTERS) {
  const html = `<!DOCTYPE html>
<html lang="ml"><head><meta charset="utf-8"><title>Bible relay</title>
<style>
  @font-face { font-family: Body; src: url(../public/fonts/verse-body.woff2); unicode-range: U+0D00-0D7F, U+200C-200D, U+20, U+21, U+2C, U+2E; }
  @font-face { font-family: Display; src: url(../public/fonts/verse-display.woff2); unicode-range: U+0D00-0D7F, U+200C-200D, U+20, U+21, U+2C, U+2E; }
  * { box-sizing: border-box; margin: 0; }
  body { position: relative; width: 1080px; height: 1920px; overflow: hidden; background: url(../public/bg/relay-scroll.webp) center / 100% 100%; text-align: center; color: #4a2a10; font-family: Body, Georgia, serif; }
  body > * { position: absolute; left: 0; right: 0; margin: auto; }
  .logo { top: 262px; height: ${p.h}px; filter: drop-shadow(0 6px 16px rgba(0,0,0,.75)); }
  .scroll { top: 528px; width: 760px; display: flex; flex-direction: column; align-items: center; }
  h1 { font: 400 88px/1.2 Display, serif; color: #8c1219; white-space: nowrap; }
  h1 span { font-size: 124px; line-height: 1.12; }
  .lead { margin-top: 6px; font-size: 45px; line-height: 1.28; }
  .date { margin-top: 16px; padding: 10px 40px 8px; border-radius: 99px; border: 4px solid #f5c542; background: linear-gradient(#d8333a, #7d1218); color: #fff3cf; font: 400 52px/1.2 Display, serif; box-shadow: 0 8px 18px rgba(90,14,18,.4); white-space: nowrap; }
  .date b { font: 900 52px/1 Georgia, serif; font-variant-numeric: lining-nums; }
  ul { list-style: none; padding: 0; margin-top: 16px; text-align: left; font-size: 41px; line-height: 1.25; }
  li { display: flex; align-items: center; gap: 20px; padding: 3px 0; white-space: nowrap; }
  li i { font: 44px "Segoe UI Emoji"; }
  li b { font: 900 42px Georgia, serif; font-variant-numeric: lining-nums; color: #8c1219; }
  .foot { bottom: 0; height: 330px; background: linear-gradient(transparent, rgba(8,12,40,.9) 55%); }
  .url { bottom: 104px; width: max-content; padding: 16px 48px; border-radius: 99px; background: linear-gradient(#fff2b8, #f0b93a); color: #6d0f15; font: 900 46px/1.1 Georgia, serif; box-shadow: 0 0 34px rgba(255,214,90,.6); }
  .sign { bottom: 26px; display: flex; justify-content: center; align-items: center; gap: 16px; color: #ffe7a8; font-size: 34px; }
  .sign img { height: 62px; }
</style></head>
<body>
  <img class="logo" src="../public/brand/${p.logo}" alt="">
  <div class="scroll">
    <h1><span>ബൈബിൾ</span><br>പാരായണ റിലേ</h1>
    <p class="lead">നമുക്കൊരുമിച്ച് ബൈബിൾ<br>മുഴുവൻ വായിക്കാം!</p>
    <p class="date">ഡിസംബർ <b>23, 24, 25</b></p>
    <ul>
      <li><i>📖</i><span>ലിങ്ക് തുറന്ന് നിന്റെ വാക്യങ്ങൾ കാണൂ</span></li>
      <li><i>🎙️</i><span>ഉറക്കെ വായിക്കൂ</span></li>
      <li><i>⭐</i><span>ആദ്യ വായനയ്ക്ക് ദിവസവും <b>500 XP</b></span></li>
    </ul>
  </div>
  <div class="foot"></div>
  <div class="url">${p.url}</div>
  <div class="sign"><img src="../public/brand/cml-logo.webp" alt=""><span>ചെറുപുഷ്പ മിഷൻ ലീഗ്, ${p.sign}</span></div>
</body></html>`;
  const out = resolve(`posters/${p.file}`);
  writeFileSync(`${out}.html`, html);
  execFileSync(CHROME, ["--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--hide-scrollbars", "--window-size=1080,1920",
    "--virtual-time-budget=4000", `--screenshot=${out}.png`, pathToFileURL(`${out}.html`).href], { stdio: "ignore" });
}
