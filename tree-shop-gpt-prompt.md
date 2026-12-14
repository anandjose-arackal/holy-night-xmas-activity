You are a senior UI designer + React/Tailwind engineer. Redesign the "Decorate our tree" shop in my Christmas kids' app so it looks and feels like a cosy **Christmas market shop** — a little wooden stall in the snow where children "buy" ornaments for their diocese tree. Give me the finished code, not just ideas.

## The app

- Next.js (App Router, client component), React, Tailwind CSS v4, TypeScript. No new dependencies.
- Kids aged ~6–14 in Kerala, India, on cheap Android phones. Portrait mobile first (max width ~448px), big tap targets (min 44px), works with one thumb.
- Two languages: English and Malayalam (`lang` = "en" | "ml"). Malayalam text is ~30–50% longer; nothing may truncate or overflow. All text comes from `t.*` strings and `it.name[lang]` — never hard-code copy.
- Behind the shop is a full-screen 3D Christmas tree (Three.js). The shop is a bottom sheet over it; the tree must stay partly visible above the sheet.

## How the shop works (keep this behaviour exactly)

There is no money. A child "pays" for an ornament by doing a small task. Each ornament has a shared diocese goal; when enough children help, one ornament is hung on the tree.

13 items (`ITEM_KINDS`), each `{ name, task, goal, color }`:

| Item | Price (task) | Goal |
|---|---|---|
| Star | Pray 10 times aloud | 100 |
| Light string | Pray 10 times aloud | 500 |
| Angel | Pray 10 times aloud | 200 |
| Golden deer | Pray 10 times aloud | 200 |
| Christmas papa | Pray 10 times aloud | 150 |
| Snowflake | Pray 10 times aloud | 100 |
| Red bauble | Put the verse in order | 50 |
| Green bauble | Put the verse in order | 50 |
| Silver bauble | Answer 3 questions | 50 |
| Gold bauble | Answer 3 questions | 50 |
| Bell | Answer 3 questions | 50 |
| Gingerbread man | Finish the picture | 50 |
| Ribbon | Finish the picture | 50 |

Per item the data gives: `progress` (towards the next one), `goal`, `done` (how many already hung). Tapping "Buy" opens the task game (that part is out of scope — keep `setTask({ kind: k, seed: Date.now() })` and `setNote(null); helping.current = false;` exactly).

After a task, a `note` message appears ("A new Bell is on our tree!" / "Added to our tree. Thank you!"). Show it as a festive toast/banner, `role="status"`.

## Design direction: Christmas market stall

- **Stall frame**: wooden shop counter look (warm brown wood with grain via gradients), a red-and-white striped **awning** with a scalloped edge across the top of the sheet, a hanging wooden sign with the title `t.shop`, small string of warm fairy-light dots along the awning (CSS only, gentle twinkle, respects `prefers-reduced-motion`).
- **Shelves / product cards**: items sit on wooden shelves or in little gift boxes. Each card: the ornament icon large and centred (`<OrnamentIcon kind={k} />`), name, a **price tag** (paper tag on a string, slightly rotated) showing the task (`t[TASK_NAME[it.task]]`) with a tiny icon per task type (🙏 prayer, 📜 verse order, ❓ quiz, 🧩 picture), a `×{done}` "sold"/hung badge, and a progress meter styled like a candy-cane bar or a filling jar towards the goal (`t.progress` "{n} / {goal}"), keeping `role="progressbar"` with aria values.
- **Layout**: 2-column grid of cards on phones (3 on wider), grouped into sections by task type with small shelf labels, so a child can pick "prayer items" or "game items". Big "Buy" button on each card (`t.shopGet`).
- Light snow falling behind/over the awning (CSS, few particles, cheap on low-end phones, off under reduced motion).
- Close button top-right (`roundBtn`, `<CloseIcon />`, `aria-label={t.close}`).
- The collapsed state (before opening the shop) should become a small inviting "shop front" teaser: mini awning + the open-shop button `🎄 {t.shop}`, plus the `status`/locked messages and the "no diocese" branch, unchanged in logic.

## Existing design tokens (reuse, extend tastefully)

Tailwind theme colours: `parchment #fcf1d8`, `parchment-2 #f3e2bd`, `rim #dcae55` (gold edge), `crimson #b3222a`, `crimson-dark #7e1418`, `ink #3b2414`, `ink-soft #6b4a2e`. Fonts: `font-display` for headings/buttons.

Shared class strings in `lib/ui.ts` (import, don't redefine): `sheet`, `redBtn`, `pill`, `tag`, `xpPill`, `parch`. Current look = parchment cards with gold rim, crimson buttons with a 3D bottom shadow. The new shop should feel like part of the same family: warmer, more wooden and festive, same palette plus wood browns, snow white, pine green `#2f7a4f`, gold `#f5c542`.

## Current code to rewrite

`app/tree/page.tsx` (the shop UI is the `!shop` teaser and the `shop && tree && open` dialog section):

```tsx
PASTE app/tree/page.tsx HERE
```

## Rules

1. Keep every import, prop, state, handler, data flow and string key. Change markup and classes only; you may add small presentational components in the same file or a new `components/world/ShopStall.tsx`.
2. Keep accessibility: `role="dialog"` + `aria-label` on the shop, `role="status"` on notes, progressbar aria, visible focus rings, colour contrast WCAG AA on text, all buttons are `<button type="button">`.
3. Sheet max height ~65dvh with internal scroll; awning/title stay sticky while shelves scroll. Respect `env(safe-area-inset-bottom)`.
4. Performance: no images or new fonts; CSS gradients, pseudo-elements and inline SVG only. Animations via transform/opacity only, all disabled under `prefers-reduced-motion`. Any keyframes go in `app/globals.css` — show that snippet separately.
5. Malayalam must wrap cleanly (no `truncate` on item names or tags; use `break-words`/`text-balance`).

## Deliver

1. A short description of the design (5–8 lines).
2. The full new `app/tree/page.tsx`.
3. Any new component file(s), complete.
4. The `globals.css` additions.
5. A checklist of what you verified (a11y, ml text length, reduced motion, 360px width).
