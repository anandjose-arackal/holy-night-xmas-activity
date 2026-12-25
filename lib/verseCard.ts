// Draws the share-a-verse picture (1080×1920) on a canvas. `fitText` is pure, so plain Node tests cover it.

export const CARD_W = 1080;
export const CARD_H = 1920;

export type CardTheme = "golden" | "moonlit" | "parchment" | "cream";
export const CARD_THEMES: CardTheme[] = ["golden", "moonlit", "parchment", "cream"];

/** Wraps on spaces at the largest font size (max..min, step 2) whose lines fit the box. */
export function fitText(text: string, width: number, height: number, measure: (s: string, size: number) => number, max = 84, min = 36, lh = 1.6) {
  const words = text.trim().split(/\s+/);
  for (let size = max; ; size -= 2) {
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && measure(next, size) > width) {
        lines.push(line);
        line = w;
      } else line = next;
    }
    if (line) lines.push(line);
    const fits = lines.length * size * lh <= height && lines.every((l) => measure(l, size) <= width); // one long word can be wider than the box
    if (fits || size <= min) return { size, lines, lh };
  }
}

const BURGUNDY = "#6e1016";
const GOLD = "#c9962e";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Eight-pointed Star of Bethlehem with a soft glow. */
function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
  glow.addColorStop(0, "rgba(255,240,190,0.95)");
  glow.addColorStop(0.35, "rgba(255,214,110,0.45)");
  glow.addColorStop(1, "rgba(255,214,110,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const len = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.55 : r * 0.22; // long cross points, short diagonals
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
  }
  ctx.closePath();
  const fill = ctx.createLinearGradient(x, y - r, x, y + r);
  fill.addColorStop(0, "#fff6d6");
  fill.addColorStop(1, "#e8b440");
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Small gold diamond, for the frame's corners. */
function diamond(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.restore();
}

/** Bethlehem art with a warm or night tint, or a plain gradient while it loads and for the plain themes. */
function background(ctx: CanvasRenderingContext2D, theme: CardTheme, bg: HTMLImageElement | null) {
  if (bg && (theme === "golden" || theme === "moonlit")) {
    const s = Math.max(CARD_W / bg.width, CARD_H / bg.height);
    ctx.drawImage(bg, (CARD_W - bg.width * s) / 2, (CARD_H - bg.height * s) / 2, bg.width * s, bg.height * s);
    const tint = ctx.createLinearGradient(0, 0, 0, CARD_H);
    if (theme === "golden") {
      tint.addColorStop(0, "rgba(255,196,90,0.35)");
      tint.addColorStop(1, "rgba(120,60,10,0.25)");
    } else {
      tint.addColorStop(0, "rgba(10,15,50,0.35)");
      tint.addColorStop(1, "rgba(10,10,30,0.4)");
    }
    ctx.fillStyle = tint;
  } else {
    const g = ctx.createLinearGradient(0, 0, 0, CARD_H);
    const [a, b] = theme === "moonlit" ? ["#1b2350", "#3b2a4a"] : theme === "golden" ? ["#f6c96a", "#c77a2a"] : theme === "parchment" ? ["#f3dfb3", "#d6b273"] : ["#ffffff", "#f3f0e9"];
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

/** Ivory panel with a shadow, a thick gold frame, a thin inner rule and gold diamonds in the corners. */
function framedPanel(ctx: CanvasRenderingContext2D, px: number, py: number, pw: number, ph: number, bottom: string) {
  ctx.save();
  ctx.shadowColor = "rgba(40,20,0,0.35)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, px, py, pw, ph, 56);
  const panel = ctx.createLinearGradient(0, py, 0, py + ph);
  panel.addColorStop(0, "#fffaf0");
  panel.addColorStop(1, bottom);
  ctx.fillStyle = panel;
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 12;
  ctx.strokeStyle = GOLD;
  roundRect(ctx, px, py, pw, ph, 56);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(201,150,46,0.6)";
  roundRect(ctx, px + 22, py + 22, pw - 44, ph - 44, 40);
  ctx.stroke();
  for (const [x, y] of [[px + 22, py + 22], [px + pw - 22, py + 22], [px + 22, py + ph - 22], [px + pw - 22, py + ph - 22]]) diamond(ctx, x, y, 22);
}

/** Ruby ribbon with gold trim and white text, centred across the card at `y` (its top edge). */
function ribbon(ctx: CanvasRenderingContext2D, text: string, font: string, y: number, maxW: number) {
  ctx.font = `700 50px ${font}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const bw = Math.min(maxW, ctx.measureText(text).width + 140);
  const bx = (CARD_W - bw) / 2, by = y;
  const rib = ctx.createLinearGradient(0, by, 0, by + 104);
  rib.addColorStop(0, "#d8333a");
  rib.addColorStop(1, "#7e1418");
  ctx.save();
  ctx.shadowColor = "rgba(60,10,10,0.4)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = rib;
  roundRect(ctx, bx, by, bw, 104, 52);
  ctx.fill();
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#f5c542";
  roundRect(ctx, bx, by, bw, 104, 52);
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, CARD_W / 2, by + 56, bw - 60);
}

/**
 * Splits off a short opening sentence (2–12 words, ending in . ! ? or ;) to set large as the poster's lead line.
 * Returns ["", text] when there is none, or when too little would be left for the body.
 */
export function splitLead(text: string): [string, string] {
  const m = text.trim().match(/^([^]+?[.!?;])\s+([^]+)$/);
  if (!m) return ["", text.trim()];
  const words = (s: string) => s.split(/\s+/).length;
  const [, lead, rest] = m;
  return words(lead) >= 2 && words(lead) <= 12 && words(rest) >= 4 ? [lead, rest] : ["", text.trim()];
}

/** Colours per style: verse text, lead line and reference, ornaments. */
const INK: Record<CardTheme, { text: string; lead: string; orn: string }> = {
  golden: { text: "#ffffff", lead: "#ffd36b", orn: "#f5c542" },
  moonlit: { text: "#ffffff", lead: "#ffd36b", orn: "#e8b440" },
  parchment: { text: "#24130a", lead: BURGUNDY, orn: GOLD },
  cream: { text: "#111", lead: "#111", orn: "#c8102e" },
};

let grainTile: HTMLCanvasElement | null = null;
/** Faint paper grain over the whole card. */
function grain(ctx: CanvasRenderingContext2D, alpha: number) {
  if (!grainTile) {
    grainTile = document.createElement("canvas");
    grainTile.width = grainTile.height = 160;
    const g = grainTile.getContext("2d")!;
    const img = g.createImageData(160, 160);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 40;
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = ctx.createPattern(grainTile, "repeat")!;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.restore();
}

/** Hand-drawn style swash: two mirrored curls from a small diamond at (x, y). */
function swash(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + s * 26, y);
    ctx.bezierCurveTo(x + s * 110, y - 34, x + s * 170, y + 34, x + s * 250, y);
    ctx.bezierCurveTo(x + s * 280, y - 16, x + s * 262, y - 34, x + s * 246, y - 22);
    ctx.stroke();
  }
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-10, -10, 20, 20);
  ctx.restore();
}

/**
 * The share-a-verse poster. `font` sets the verse body, `display` the lead line, `refFont` the reference (default `display`); the countdown uses `display`.
 * `bg` is the Bethlehem art for the golden and moonlit styles (null while it loads or for the plain ones).
 * `badge` is the countdown ("ക്രിസ്മസിന് ഇനി 12 ദിവസം"), set small at the top; omitted after Christmas.
 */
export function drawVerseCard(
  ctx: CanvasRenderingContext2D,
  o: { verse: string; ref: string; theme: CardTheme; font: string; display?: string; refFont?: string; bg: HTMLImageElement | null; badge?: string },
) {
  const { theme } = o;
  const ink = INK[theme];
  const display = o.display ?? o.font;
  const art = theme === "golden" || theme === "moonlit";
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  background(ctx, theme, o.bg);
  if (art) {
    // Darken behind the text so it reads over the art, lighter at the top where the star sits
    const scrim = ctx.createLinearGradient(0, 0, 0, CARD_H);
    const c = theme === "golden" ? "40,16,0" : "8,10,35";
    scrim.addColorStop(0, `rgba(${c},0.15)`);
    scrim.addColorStop(0.22, `rgba(${c},0.72)`);
    scrim.addColorStop(1, `rgba(${c},0.88)`);
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  } else {
    grain(ctx, theme === "parchment" ? 1 : 0.5);
  }
  if (theme === "parchment") {
    // Burnt edges, then a thin double rule
    const v = ctx.createRadialGradient(CARD_W / 2, CARD_H / 2, CARD_H * 0.3, CARD_W / 2, CARD_H / 2, CARD_H * 0.75);
    v.addColorStop(0, "rgba(90,50,10,0)");
    v.addColorStop(1, "rgba(90,50,10,0.45)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    // Thin double rule inset from the edge, like a printed page
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, CARD_W - 112, CARD_H - 112);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(72, 72, CARD_W - 144, CARD_H - 144);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const shadow = (on: boolean) => {
    ctx.shadowColor = on && art ? "rgba(0,0,0,0.85)" : "transparent";
    ctx.shadowBlur = on && art ? 10 : 0;
    ctx.shadowOffsetY = on && art ? 3 : 0;
  };

  star(ctx, CARD_W / 2, 190, 46);

  // Countdown, small, between two short rules
  if (o.badge) {
    shadow(true);
    ctx.font = `46px ${display}`;
    ctx.fillStyle = ink.orn;
    const bw = Math.min(CARD_W - 360, ctx.measureText(o.badge).width);
    ctx.fillText(o.badge, CARD_W / 2, 312, CARD_W - 360);
    shadow(false);
    ctx.fillRect(CARD_W / 2 - bw / 2 - 90, 310, 60, 3);
    ctx.fillRect(CARD_W / 2 + bw / 2 + 30, 310, 60, 3);
  }

  // Lead line large in the display face, the rest in the body face; the block is centred in the box
  const W = CARD_W - 220, boxTop = 470, boxH = 1080;
  const measure = (face: (n: number) => string) => (s: string, n: number) => ((ctx.font = face(n)), ctx.measureText(s).width);
  const leadFace = (n: number) => `${n}px ${display}`;
  const bodyFace = (n: number) => `${n}px ${o.font}`;
  const [lead, body] = splitLead(o.verse);
  const lf = lead ? fitText(lead, W, boxH * 0.38, measure(leadFace), 118, 64, 1.22) : null;
  const leadH = lf ? lf.lines.length * lf.size * lf.lh + 40 : 0;
  const bf = fitText(body, W, boxH - leadH, measure(bodyFace), lead ? 66 : 84, 32, 1.5);
  const bodyH = bf.lines.length * bf.size * bf.lh;
  let y = boxTop + (boxH - leadH - bodyH) / 2;

  // A big quote mark just above the text
  ctx.save();
  ctx.globalAlpha = art ? 0.85 : 0.9;
  ctx.fillStyle = ink.orn;
  ctx.font = `200px Georgia, serif`;
  ctx.fillText("“", CARD_W / 2, y - 40);
  ctx.restore();

  shadow(true);
  if (lf) {
    ctx.font = leadFace(lf.size);
    ctx.fillStyle = ink.lead;
    lf.lines.forEach((l) => {
      ctx.fillText(l, CARD_W / 2, y + (lf.size * lf.lh) / 2);
      y += lf.size * lf.lh;
    });
    y += 40;
  }
  ctx.font = bodyFace(bf.size);
  ctx.fillStyle = ink.text;
  bf.lines.forEach((l) => {
    ctx.fillText(l, CARD_W / 2, y + (bf.size * bf.lh) / 2);
    y += bf.size * bf.lh;
  });
  shadow(false);

  // Swash, then the reference in the display face
  swash(ctx, CARD_W / 2, y + 70, ink.orn);
  shadow(true);
  line(ctx, o.ref, y + 160, (n) => `${n}px ${o.refFont ?? display}`, 62, W, ink.lead);
  shadow(false);
}

/** Fills each line centred at `y`, shrinking the font until the line fits `maxW`. */
function line(ctx: CanvasRenderingContext2D, text: string, y: number, font: (size: number) => string, size: number, maxW: number, color: string) {
  ctx.font = font(size);
  while (size > 24 && ctx.measureText(text).width > maxW) ctx.font = font((size -= 2));
  ctx.fillStyle = color;
  ctx.fillText(text, CARD_W / 2, y);
}

/** Where the photo sits on the certificate: the dialog lays its drag area over the same circle. */
export const PHOTO = { x: CARD_W / 2, y: 535, r: 160 };

export type Crop = { zoom: number; fx: number; fy: number };

/** The square of a w×h photo to show: `zoom` 1 is the largest square, `fx`/`fy` (0..1) slide it across the photo. */
export function cropSquare(w: number, h: number, { zoom, fx, fy }: Crop) {
  const side = Math.min(w, h) / zoom;
  return { sx: fx * (w - side), sy: fy * (h - side), side };
}

/** The crop after dragging the photo by dx, dy (in circle widths), stopping at the photo's edges. */
export function dragCrop(w: number, h: number, c: Crop, dx: number, dy: number): Crop {
  const { side } = cropSquare(w, h, c);
  const move = (f: number, d: number, room: number) => (room > 0 ? Math.min(1, Math.max(0, f - (d * side) / room)) : f);
  return { ...c, fx: move(c.fx, dx, w - side), fy: move(c.fy, dy, h - side) };
}

/** The crop at another zoom, keeping the middle of the circle where it is (as far as the photo's edges allow). */
export function zoomCrop(w: number, h: number, c: Crop, zoom: number): Crop {
  const a = cropSquare(w, h, c), { side } = cropSquare(w, h, { ...c, zoom });
  const keep = (f: number, start: number, room: number) => (room > 0 ? Math.min(1, Math.max(0, (start + (a.side - side) / 2) / room)) : f);
  return { zoom, fx: keep(c.fx, a.sx, w - side), fy: keep(c.fy, a.sy, h - side) };
}

/**
 * The end-of-Advent certificate (1080×1920, the same size as the verse picture). All text comes in already translated:
 * `ribbon` on the frame's top edge, the `photo` (or the league's logo) in a gold ring, then `intro`, the `name`,
 * `parish`, `journey`, one line of `stats`, the won badges' `icons` in rows of seven, and `footer`.
 */
export function drawCertificate(
  ctx: CanvasRenderingContext2D,
  o: {
    ribbon: string; intro: string; name: string; parish?: string; journey: string; stats: string; icons: string[]; footer: string; font: string;
    bg: HTMLImageElement | null; brand: HTMLImageElement | null; league: HTMLImageElement | null; photo: HTMLCanvasElement | null; crop: Crop;
  },
) {
  ctx.clearRect(0, 0, CARD_W, CARD_H);
  background(ctx, "moonlit", o.bg);
  if (o.brand) {
    const h = 190, w = (h * o.brand.width) / o.brand.height;
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 20;
    ctx.drawImage(o.brand, (CARD_W - w) / 2, 36, w, h);
    ctx.restore();
  } else star(ctx, CARD_W / 2, 130, 70);
  const px = 70, py = 300, pw = CARD_W - 140, ph = 1530;
  framedPanel(ctx, px, py, pw, ph, "#f7ead0");

  // Soft gold light behind the ring
  const { x: cx, y: cy, r } = PHOTO;
  const glow = ctx.createRadialGradient(cx, cy, r, cx, cy, r * 2);
  glow.addColorStop(0, "rgba(255,205,90,0.55)");
  glow.addColorStop(1, "rgba(255,205,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r * 2, py + 40, r * 4, cy + r * 2 - py - 40);
  ribbon(ctx, o.ribbon, o.font, py - 52, pw - 40);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#fffaf0";
  ctx.fill();
  ctx.clip();
  if (o.photo) {
    const { sx, sy, side } = cropSquare(o.photo.width, o.photo.height, o.crop);
    ctx.drawImage(o.photo, sx, sy, side, side, cx - r, cy - r, r * 2, r * 2);
  } else if (o.league) ctx.drawImage(o.league, cx - r + 24, cy - r + 24, r * 2 - 48, r * 2 - 48);
  ctx.restore();
  for (const [rr, w, color] of [[r + 6, 14, GOLD], [r + 20, 4, "#f5c542"]] as const) {
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const f = (w: number) => (size: number) => `${w} ${size}px ${o.font}`;
  const maxW = pw - 140;
  // Room left by a missing parish line or badge row is shared out between the lines
  const air = ((o.parish ? 0 : 98) + Math.max(0, 2 - Math.ceil(o.icons.length / 7)) * 84) / 5;
  let y = 772 + air / 2;
  line(ctx, o.intro, y, f(600), 42, maxW, "#7a5a2a");
  // The name: large on one line, a long one on two
  y += 100 + air / 2;
  const nf = fitText(o.name, maxW, 130, (s, size) => ((ctx.font = f(900)(size)), ctx.measureText(s).width), 100, 30, 1.2);
  ctx.font = f(900)(nf.size);
  ctx.fillStyle = BURGUNDY;
  nf.lines.forEach((l, i) => ctx.fillText(l, CARD_W / 2, y + (i - (nf.lines.length - 1) / 2) * nf.size * nf.lh));
  if (o.parish) line(ctx, o.parish, (y += 98), f(700), 44, maxW, "#7a5a2a");
  swash(ctx, CARD_W / 2, (y += 78 + air), GOLD);

  // The journey sentence, wrapped
  const fit = fitText(o.journey, maxW, 215, (s, size) => ((ctx.font = f(700)(size)), ctx.measureText(s).width), 50, 34, 1.4);
  ctx.font = f(700)(fit.size);
  ctx.fillStyle = BURGUNDY;
  y += 82 + air;
  fit.lines.forEach((l, i) => ctx.fillText(l, CARD_W / 2, y + i * fit.size * fit.lh));
  y += fit.lines.length * fit.size * fit.lh + 42 + air;

  // Days and village level in a ruby pill
  ctx.font = f(800)(48);
  const sw = Math.min(maxW, ctx.measureText(o.stats).width + 110);
  const pill = ctx.createLinearGradient(0, y - 48, 0, y + 48);
  pill.addColorStop(0, "#c62a32");
  pill.addColorStop(1, "#7e1418");
  ctx.fillStyle = pill;
  roundRect(ctx, (CARD_W - sw) / 2, y - 48, sw, 96, 48);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#f5c542";
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(o.stats, CARD_W / 2, y + 4, sw - 60);
  y += 108 + air;

  // Won badges, seven to a row (14 badges fit in two)
  ctx.font = `62px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  for (let r = 0; r * 7 < o.icons.length; r++) {
    const row = o.icons.slice(r * 7, r * 7 + 7);
    row.forEach((icon, i) => ctx.fillText(icon, CARD_W / 2 + (i - (row.length - 1) / 2) * 100, y + r * 84));
  }

  // Gold rule, then the footer at the bottom of the frame. With a photo in the ring, the league's logo sits on the rule.
  const fy = py + ph - 80;
  const logo = o.photo && o.league;
  const gap = logo ? 80 : 30;
  ctx.fillStyle = GOLD;
  ctx.fillRect(CARD_W / 2 - gap - 220, fy - 82, 220, 4);
  ctx.fillRect(CARD_W / 2 + gap, fy - 82, 220, 4);
  if (logo) ctx.drawImage(logo, CARD_W / 2 - 60, fy - 150, 120, 120);
  else diamond(ctx, CARD_W / 2, fy - 80, 24);
  line(ctx, o.footer, fy + 6, f(800), 44, maxW, BURGUNDY);
}
