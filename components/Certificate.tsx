"use client";

// The end-of-Advent certificate as a 1080×1920 picture: preview, Share and Download. Every child gets one from Christmas Eve.
import { useEffect, useRef, useState } from "react";
import { BackIcon, DownloadIcon, ShareIcon, roundBtn } from "@/components/day";
import { asset } from "@/lib/asset";
import { type Child, getParish } from "@/lib/data";
import { wonBadges, BADGES } from "@/lib/game/badges";
import { REAL_DAYS, isTrial } from "@/lib/game/unlock";
import { earned, villageLevel, type Progress } from "@/lib/game/xp";
import type { useT } from "@/lib/i18n";
import { canvasBlob, downloadBlob, shareBlob } from "@/lib/shareImage";
import { pill, redBtn } from "@/lib/ui";
import { CARD_H, CARD_W, drawCertificate } from "@/lib/verseCard";

type T = ReturnType<typeof useT>["t"];

export function Certificate({ child, prog, christmas, t, onClose }: { child: Child; prog: Progress; christmas: string; t: T; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [parish, setParish] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    getParish(child.parish_id).then((p) => setParish(p?.name), () => {});
  }, [child.parish_id]);

  const days = child.days.filter((d) => !isTrial(d)).length; // the journey counts 25, like Home
  const won = wonBadges(prog);
  const icons = BADGES.filter((b) => won.includes(b.key)).map((b) => b.icon);
  const stats = t.certStats.replace("{d}", String(days)).replace("{n}", String(REAL_DAYS)).replace("{l}", String(villageLevel(earned(prog)).level));
  const footer = t.certFooter.replace("{y}", christmas.slice(0, 4));
  const text = { ribbon: t.certTitle, intro: t.certIntro, name: child.nickname, parish, journey: t.certJourney, stats, icons, footer };

  useEffect(() => {
    let live = true;
    const c = canvas.current!;
    // next/font gives the fonts hashed family names: read them from the page so the canvas uses the same faces.
    const css = getComputedStyle(document.documentElement);
    const font = [css.getPropertyValue("--font-ml"), css.getPropertyValue("--font-latin"), "sans-serif"].filter(Boolean).join(", ");
    const draw = (bg: HTMLImageElement | null) => live && drawCertificate(c.getContext("2d")!, { ...text, font, bg });
    // Without waiting, Malayalam would draw in a fallback font (or as boxes) the first time.
    document.fonts.load(`700 60px ${font}`, `${text.journey} ${text.name}`).finally(() => {
      draw(null);
      const img = new Image();
      img.crossOrigin = "anonymous"; // the art may come from the asset CDN; keeps the canvas exportable
      img.onload = () => draw(img);
      img.src = asset("/bg/village-tall-night.webp");
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `text` is rebuilt every render; redraw when its parts change
  }, [t, parish, child.nickname, stats, icons.join("")]);

  const name = `advent-certificate-${child.nickname.replace(/\s+/g, "-")}.png`;
  const download = async () => downloadBlob(await canvasBlob(canvas.current!), name);
  async function share() {
    setBusy(true);
    try {
      await shareBlob(await canvasBlob(canvas.current!), name, t.certTitle);
    } catch (e) {
      if ((e as Error).name !== "AbortError") console.error(e); // AbortError: the child closed the share sheet
    }
    setBusy(false);
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label={t.certTitle}
      className="day-bg fixed inset-0 z-50 overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] animate-[sheet_.35s_ease-out] motion-reduce:animate-none"
    >
      <div className="mx-auto flex w-full max-w-md flex-col gap-4">
        <div className="flex items-center gap-3">
          <button type="button" aria-label={t.back} className={roundBtn} onClick={onClose}>
            <BackIcon width={24} height={24} strokeWidth={3} />
          </button>
          <h2 className="flex-1 text-center font-display text-2xl leading-tight font-black text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.7)]">{t.certTitle}</h2>
          <span className="size-12" aria-hidden />
        </div>
        <canvas
          ref={canvas}
          width={CARD_W}
          height={CARD_H}
          role="img"
          aria-label={`${t.certTitle}: ${child.nickname}. ${stats}`}
          className="mx-auto aspect-[9/16] max-h-[66dvh] w-auto max-w-full rounded-[1.5rem] border-4 border-[#f5c542] bg-parchment shadow-[0_10px_30px_rgba(60,30,5,0.45)]"
        />
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={`${redBtn} px-3! text-lg!`} disabled={busy} onClick={share}>
            <ShareIcon width={24} height={24} strokeWidth={2.2} /> {t.shareImage}
          </button>
          <button type="button" className={`${pill} min-h-13 text-lg`} onClick={download}>
            <DownloadIcon width={24} height={24} strokeWidth={2.2} /> {t.download}
          </button>
        </div>
      </div>
    </section>
  );
}
