"use client";

// The end-of-Advent certificate as a 1080×1920 picture: preview, name, photo, Share and Download. Every child gets one
// from Christmas Eve. The photo and the edited name live only in this dialog: nothing is uploaded or saved.
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from "react";
import { BackIcon, DownloadIcon, PencilIcon, ProfileIcon, ShareIcon, roundBtn } from "@/components/day";
import { asset } from "@/lib/asset";
import { type Child, getParish } from "@/lib/data";
import { wonBadges, BADGES } from "@/lib/game/badges";
import { REAL_DAYS, isTrial } from "@/lib/game/unlock";
import { earned, villageLevel, type Progress } from "@/lib/game/xp";
import { ui } from "@/lib/i18n";
import { canvasBlob, downloadBlob, shareBlob } from "@/lib/shareImage";
import { site } from "@/lib/site";
import { field, pill, redBtn } from "@/lib/ui";
import { CARD_H, CARD_W, PHOTO, type Crop, dragCrop, drawCertificate, zoomCrop } from "@/lib/verseCard";

type Art = Record<"bg" | "brand" | "league", HTMLImageElement | null>;

const t = ui.en; // the certificate is English only, whatever the app's language
const START: Crop = { zoom: 1, fx: 0.5, fy: 0.3 }; // faces are usually in the upper part of a tall photo
const PHOTO_MAX = 1600; // longest side kept: sharp when zoomed in, light enough to redraw while dragging

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // the art may come from the asset CDN; keeps the canvas exportable
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** The picked file, turned upright by the browser and scaled down. */
async function readPhoto(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, PHOTO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Certificate({ child, prog, christmas, onClose }: { child: Child; prog: Progress; christmas: string; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [parish, setParish] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState(child.nickname);
  const [art, setArt] = useState<Art>({ bg: null, brand: null, league: null });
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null);
  const [crop, setCrop] = useState(START);
  const [photoError, setPhotoError] = useState(false);
  const last = useRef({ x: 0, y: 0 }); // where the finger was, while dragging the photo
  useEffect(() => {
    getParish(child.parish_id).then((p) => setParish(p?.name), () => {});
  }, [child.parish_id]);
  useEffect(() => {
    const get = (src: string) => loadImage(asset(src)).catch(() => null);
    Promise.all([get("/bg/village-tall-night.webp"), get(site().logo.src), get("/brand/cml-logo.webp")]).then(([bg, brand, league]) => setArt({ bg, brand, league }));
  }, []);

  const name = typed.trim() || child.nickname;
  const days = child.days.filter((d) => !isTrial(d)).length; // the journey counts 25, like Home
  const won = wonBadges(prog);
  const icons = BADGES.filter((b) => won.includes(b.key)).map((b) => b.icon);
  const stats = t.certStats.replace("{d}", String(days)).replace("{n}", String(REAL_DAYS)).replace("{l}", String(villageLevel(earned(prog)).level));
  const footer = t.certFooter.replace("{y}", christmas.slice(0, 4));
  const text = { ribbon: t.certTitle, intro: t.certIntro, name, parish, journey: t.certJourney, stats, icons, footer };

  useEffect(() => {
    let live = true;
    const c = canvas.current!;
    // next/font gives the fonts hashed family names: read them from the page so the canvas uses the same faces.
    const css = getComputedStyle(document.documentElement);
    const font = [css.getPropertyValue("--font-ml"), css.getPropertyValue("--font-latin"), "sans-serif"].filter(Boolean).join(", ");
    // Without waiting, Malayalam would draw in a fallback font (or as boxes) the first time.
    document.fonts
      .load(`700 60px ${font}`, `${text.journey} ${name}`)
      .catch(() => {})
      .then(() => live && drawCertificate(c.getContext("2d")!, { ...text, ...art, font, photo, crop }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `text` is rebuilt every render; redraw when its parts change
  }, [parish, name, stats, icons.join(""), art, photo, crop]);

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      setPhoto(await readPhoto(file));
      setCrop(START);
      setPhotoError(false);
    } catch {
      setPhotoError(true); // not a picture, or a format this browser cannot read
    }
    input.value = ""; // the same file can be picked again
  }
  const move = (dx: number, dy: number) => photo && setCrop((c) => dragCrop(photo.width, photo.height, c, dx, dy));
  const drag = (e: PointerEvent<HTMLElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const w = e.currentTarget.clientWidth;
    move((e.clientX - last.current.x) / w, (e.clientY - last.current.y) / w);
    last.current = { x: e.clientX, y: e.clientY };
  };
  const nudge = (e: KeyboardEvent) => {
    const by = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
    if (!by) return;
    e.preventDefault();
    move(by[0], by[1]);
  };

  const fileName = `advent-certificate-${name.replace(/[\s\\/:*?"<>|]+/g, "-")}.png`;
  const download = async () => downloadBlob(await canvasBlob(canvas.current!), fileName);
  async function share() {
    setBusy(true);
    try {
      await shareBlob(await canvasBlob(canvas.current!), fileName, t.certTitle);
    } catch (e) {
      if ((e as Error).name !== "AbortError") console.error(e); // AbortError: the child closed the share sheet
    }
    setBusy(false);
  }

  return (
    <section
      role="dialog"
      lang="en"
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
        <div className="relative mx-auto w-fit overflow-hidden rounded-[1.5rem] border-4 border-[#f5c542] bg-parchment shadow-[0_10px_30px_rgba(60,30,5,0.45)]">
          <canvas
            ref={canvas}
            width={CARD_W}
            height={CARD_H}
            role="img"
            aria-label={`${t.certTitle}: ${name}. ${stats}`}
            className="block aspect-[9/16] max-h-[62dvh] w-auto max-w-full"
          />
          {photo && (
            <button
              type="button"
              aria-label={t.certPhotoMove}
              onPointerDown={(e) => {
                last.current = { x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={drag}
              onKeyDown={nudge}
              className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 cursor-move touch-none rounded-full"
              style={{ left: `${(PHOTO.x / CARD_W) * 100}%`, top: `${(PHOTO.y / CARD_H) * 100}%`, width: `${((PHOTO.r * 2) / CARD_W) * 100}%` }}
            />
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-[1.5rem] bg-parchment/95 p-4 text-ink shadow-md">
          <label className="flex flex-col gap-1 font-display font-bold text-crimson-dark">
            {t.certName}
            <span className={field}>
              <PencilIcon width={22} height={22} className="shrink-0 text-crimson" />
              <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={60} autoComplete="off" className="min-w-0 flex-1 bg-transparent font-sans text-lg font-normal text-ink outline-none" />
            </span>
          </label>
          <div className="flex flex-wrap gap-2">
            <label className={`${pill} flex-1 cursor-pointer focus-within:ring-2 focus-within:ring-crimson`}>
              <ProfileIcon width={22} height={22} /> {photo ? t.certPhotoChange : t.certPhoto}
              <input type="file" accept="image/*" onChange={pick} className="sr-only" />
            </label>
            {photo && (
              <button type="button" className={pill} onClick={() => setPhoto(null)}>
                {t.remove}
              </button>
            )}
          </div>
          {photo && (
            <>
              <label className="flex items-center gap-3 font-display font-bold text-crimson-dark">
                {t.certZoom}
                <input type="range" min={1} max={4} step={0.05} value={crop.zoom} onChange={(e) => setCrop(zoomCrop(photo.width, photo.height, crop, Number(e.target.value)))} className="min-h-11 min-w-0 flex-1 accent-crimson" />
              </label>
              <p className="text-center text-sm">{t.certPhotoHint}</p>
            </>
          )}
          {photoError && (
            <p role="alert" className="text-center text-sm font-bold text-crimson">
              {t.certPhotoError}
            </p>
          )}
          <p className="text-center text-sm text-ink-soft">🔒 {t.certPhotoPrivate}</p>
        </div>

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
