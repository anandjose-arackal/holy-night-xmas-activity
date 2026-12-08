"use client";

// Share the day's verse as a 1080×1920 picture: one preview, four styles, Share and Download. Nothing else.
import { useEffect, useRef, useState } from "react";
import { BackIcon, DownloadIcon, ShareIcon, roundBtn } from "@/components/day";
import { useXpPop } from "@/components/XpPop";
import { asset } from "@/lib/asset";
import { getCampaign, recordShare } from "@/lib/data";
import { daysToChristmas } from "@/lib/game/unlock";
import { SHARE_XP } from "@/lib/game/xp";
import { useChild } from "@/lib/useChild";
import type { useT } from "@/lib/i18n";
import { canvasBlob, downloadBlob, shareBlob } from "@/lib/shareImage";
import { pill, redBtn } from "@/lib/ui";
import { CARD_H, CARD_THEMES, CARD_W, type CardTheme, drawVerseCard } from "@/lib/verseCard";

type T = ReturnType<typeof useT>["t"];
const LABEL = { golden: "themeGolden", moonlit: "themeMoonlit", parchment: "themeParchment", cream: "themeCream" } as const;
const THUMB: Record<CardTheme, string> = {
  golden: `url(${asset("/bg/village-tall.webp")}) center/cover`,
  moonlit: `url(${asset("/bg/village-tall-night.webp")}) center/cover`,
  parchment: "linear-gradient(#f3dfb3, #d6b273)",
  cream: "linear-gradient(#ffffff, #f3f0e9)",
};
const BG: Partial<Record<CardTheme, string>> = { golden: "/bg/village-tall.webp", moonlit: "/bg/village-tall-night.webp" };

/** The poster's faces: FSL Prakasham for the verse, FC Makam (extended web licence held) for the lead line, reference and countdown (subset woff2s in public/fonts). */
let posterFonts: Promise<boolean> | null = null;
const loadPosterFonts = () =>
  (posterFonts ??= Promise.all(
    [
      ["VerseBody", "/fonts/verse-body.woff2"],
      ["VerseDisplay", "/fonts/verse-display.woff2"],
    ].map(([name, url]) => new FontFace(name, `url(${url})`).load().then((f) => document.fonts.add(f))),
  )
    .then(() => true)
    .catch(() => false));

type Faces = { font: string; display: string; refFont: string };

/** Font stacks for the verse: the poster faces for Malayalam, the app's own fonts for English. */
async function posterFaces(verse: string): Promise<Faces> {
  // next/font gives the fonts hashed family names: read them from the page so the canvas uses the same faces.
  const css = getComputedStyle(document.documentElement);
  const fallback = [css.getPropertyValue("--font-ml-tight"), css.getPropertyValue("--font-ml"), css.getPropertyValue("--font-latin"), "sans-serif"].filter(Boolean).join(", ");
  // Malayalam only: these faces' Latin letters are rough, so English keeps the app's fonts
  const f = (await loadPosterFonts()) && /[\u0D00-\u0D7F]/.test(verse) ? { font: `VerseBody, ${fallback}`, display: `VerseDisplay, ${fallback}`, refFont: `VerseDisplay, ${fallback}` } : { font: fallback, display: fallback, refFont: fallback };
  // Without waiting, Malayalam would draw in a fallback font (or as boxes) the first time.
  await document.fonts.load(`60px ${f.font}`, verse).catch(() => {});
  return f;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // the art may come from the asset CDN; keeps the canvas exportable
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = asset(src);
  });

export function VerseShare({ verse, verseRef, fileName, t, onClose }: { verse: string; verseRef: string; fileName: string; t: T; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [theme, setTheme] = useState<CardTheme>("golden");
  const [busy, setBusy] = useState(false);
  const [badge, setBadge] = useState<string | undefined>();
  const [thumbs, setThumbs] = useState<Partial<Record<CardTheme, string>>>({});
  const ctx = useChild();
  const xpPop = useXpPop();

  // Countdown line on the picture: "N days to Christmas", then tomorrow / Happy Christmas, nothing after.
  useEffect(() => {
    getCampaign()
      .catch(() => undefined)
      .then((c) => {
        const n = daysToChristmas(c);
        setBadge(n > 1 ? t.daysToXmas.replace("{n}", String(n)) : n === 1 ? t.xmasTomorrow : n === 0 ? t.happyXmas : undefined);
      });
  }, [t]);

  useEffect(() => {
    let live = true;
    const c = canvas.current!;
    const draw = (f: Faces, bg: HTMLImageElement | null) => live && drawVerseCard(c.getContext("2d")!, { verse, ref: verseRef, theme, ...f, bg, badge });
    posterFaces(verse).then((f) => {
      draw(f, null);
      const src = BG[theme];
      if (src) loadImage(src).then((img) => draw(f, img), () => {});
    });
    return () => {
      live = false;
    };
  }, [theme, verse, verseRef, badge]);

  // Style buttons show this verse drawn in each style, small
  useEffect(() => {
    let live = true;
    posterFaces(verse).then(async (f) => {
      const big = document.createElement("canvas");
      big.width = CARD_W;
      big.height = CARD_H;
      const small = document.createElement("canvas");
      small.width = 135;
      small.height = 240;
      const out: Partial<Record<CardTheme, string>> = {};
      for (const k of CARD_THEMES) {
        const src = BG[k];
        const bg = src ? await loadImage(src).catch(() => null) : null;
        drawVerseCard(big.getContext("2d")!, { verse, ref: verseRef, theme: k, ...f, bg, badge });
        small.getContext("2d")!.drawImage(big, 0, 0, 135, 240);
        out[k] = small.toDataURL("image/jpeg", 0.8);
      }
      if (live) setThumbs(out);
    });
    return () => {
      live = false;
    };
  }, [verse, verseRef, badge]);

  const name = `${fileName}.png`;
  const download = async () => downloadBlob(await canvasBlob(canvas.current!), name);

  async function share() {
    setBusy(true);
    try {
      await shareBlob(await canvasBlob(canvas.current!), name, verseRef);
      const xp = ctx ? await recordShare(ctx.child.id).catch(() => 0) : 0; // 20 XP, first 3 shares of the day
      if (xp) xpPop.pop(`+${xp} XP`);
    } catch (e) {
      if ((e as Error).name !== "AbortError") console.error(e); // AbortError: the child closed the share sheet
    }
    setBusy(false);
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={t.shareTitle}
      className="day-bg fixed inset-0 z-50 overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] animate-[sheet_.35s_ease-out] motion-reduce:animate-none"
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={t.back} className={roundBtn} onClick={onClose}>
            <BackIcon width={24} height={24} strokeWidth={3} />
          </button>
          <h2 className="flex-1 text-center font-display text-2xl leading-tight font-black text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.7)]">{t.shareTitle}</h2>
          <span className="size-12" aria-hidden />
        </div>

        <canvas
          ref={canvas}
          width={CARD_W}
          height={CARD_H}
          role="img"
          aria-label={`${verse} — ${verseRef}`}
          className="mx-auto aspect-[9/16] max-h-[58dvh] w-auto max-w-full rounded-[1.5rem] border-4 border-[#f5c542] bg-parchment shadow-[0_10px_30px_rgba(60,30,5,0.45)]"
        />

        <div className="rounded-[1.5rem] bg-parchment/95 p-3 shadow-md">
          <p className="mb-2 text-center font-display font-bold text-crimson-dark">{t.shareStyle}</p>
          <div role="radiogroup" aria-label={t.shareStyle} className="grid grid-cols-4 gap-2">
            {CARD_THEMES.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={theme === k}
                onClick={() => setTheme(k)}
                className="flex flex-col items-center gap-1 text-center"
              >
                <span
                  aria-hidden
                  style={{ background: thumbs[k] ? `url(${thumbs[k]}) center/cover` : THUMB[k] }}
                  className={`aspect-[9/16] w-14 rounded-xl border-[3px] shadow ${theme === k ? "border-[#f5c542] ring-2 ring-crimson" : "border-rim/60"}`}
                />
                <span className="text-xs leading-tight font-bold text-crimson-dark">{t[LABEL[k]]}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="-mb-2 text-center text-sm font-bold text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.8)]">{t.shareXp.replace("{n}", String(SHARE_XP))}</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={`${redBtn} px-3! text-lg!`} disabled={busy} onClick={share}>
            <ShareIcon width={24} height={24} strokeWidth={2.2} /> {t.shareImage}
          </button>
          <button type="button" className={`${pill} min-h-13 text-lg`} onClick={download}>
            <DownloadIcon width={24} height={24} strokeWidth={2.2} /> {t.download}
          </button>
        </div>
      </div>
      {xpPop.node}
    </section>
  );
}
