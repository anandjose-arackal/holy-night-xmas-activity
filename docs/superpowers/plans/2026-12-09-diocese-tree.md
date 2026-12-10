# Diocese Christmas Tree Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the per-child tree shop on branch `tree-shop` with one shared tree per diocese: children add prayers (by voice) and games to shared goals, and each finished goal hangs an item automatically, top down, without limit, from 19 to 25 Dec.

**Architecture:** One pure module (`lib/dioceseTree.ts`) holds the item list, the spot order and the demo-mode step. Supabase stores a help log, a progress/done row per diocese and item, and the placed items in order, all written by one locked RPC (`help_tree`) and read by one RPC (`diocese_tree`). `/tree` shows the diocese tree read-only through the existing `ChristmasTree`, a shop sheet with progress bars, and the existing task screens; prayers go through the existing `PrayerSheet` in a voice-only mode.

**Tech Stack:** Next.js 16, React Three Fiber + drei, Supabase (Postgres RPCs), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-09-diocese-tree-design.md`

## Global Constraints

- Help is open from 19 Dec to 25 Dec, Kerala time (`daysToChristmas` 6..0). After that the tree stays visible, read-only.
- No daily limit and no tree-full limit. Only a speed check: per child and item, the next help no sooner than the item's `gapS` seconds after the last one.
- One prayer help = 10 prayers said aloud (voice only, no manual "I prayed"). One game help = 1.
- No XP and no names for tree help.
- Diocese = child's parish → meghala → diocese (as SQL 017). No parish → no tree, with a link to the child's profile.
- The village tree goes back to `main`: reading ornaments only.
- Every list of item keys in SQL mirrors `TREE_ITEMS` in `lib/dioceseTree.ts`. Change both together.
- UI uses the existing tokens in `lib/ui.ts` (`parch`, `pill`, `redBtn`) and `roundBtn` from `components/day`; no new hex colours in pages.

## Review Focus

1. Two children finishing the same item at the same moment: exactly one item is placed per goal reached (lock per diocese).
2. A child with no parish opens `/tree`: a clear message, no crash, no request that fails.
3. Help that comes back as "too fast" or "closed": the child sees a message, the bar does not move.
4. Spot order after 80 items: the 81st item has a position, and positions never change between visits (spots are a pure function of `seq`).
5. Prayer task closed half-way: nothing is added.

---

### Task 1: Pure diocese tree module

**Files:**
- Create: `lib/dioceseTree.ts`, `lib/dioceseTree.test.ts`
- Modify: `package.json` (test list: replace `lib/treeShop.test.ts` with `lib/dioceseTree.test.ts`)

**Interfaces (produces):**
- `TREE_ITEMS`: record of 13 items, keys `dstar dangel deer santa dflake dred dgreen dsilver dgold dbell gingerbread dribbon lights`. Each `{ shape: Shape; color: string; model?: string; size?: number; tint?: string; task: TaskKind; prayer?: PrayerKey; goal: number; gapS: number; name: Record<Lang,string> }`. Values from the spec table; models from `public/models/` as in the spec; deer `tint: "#d6a443"`.
- `type ItemKind`, `ITEM_KINDS`, `isItemKind(k: string)`, `TaskKind = "scramble" | "quiz" | "jigsaw" | "prayer"`.
- `amountFor(k: ItemKind): number` → 10 for prayer items, else 1.
- `helpOpen(c?: Campaign, d?: Date): boolean` → `0 <= daysToChristmas(c,d) <= 6`. `treeVisible(c?, d?)` → `daysToChristmas <= 6`.
- `spots(n: number): V3[]` → the first n spot positions, top tier first; the first layer uses the same ring sizes as `ANCHORS`, later layers use ring heights between them and shifted angles.
- `type DioceseTree = { name: string; items: Partial<Record<ItemKind, { progress: number; done: number }>>; placed: ItemKind[]; helpers: number }`.
- `applyHelp(t: DioceseTree, k: ItemKind): { tree: DioceseTree; placed: boolean }` — same step as the RPC.
- `MAX_DRAWN = 250`.

- [ ] Tests: `amountFor("dstar") === 10`, `amountFor("dred") === 1`; `helpOpen` false at `2026-12-18T18:29:00Z`, true at `2026-12-18T18:31:00Z` and at `2026-12-25T18:00:00Z`, false at `2026-12-25T18:31:00Z`; `spots(200)` has 200 distinct positions, `spots(10)` is a prefix of `spots(200)`, first spot higher than the 40th; `applyHelp` ten times on `dstar` from 95 → done 1, progress 5, `placed` ends with `dstar`; on `lights` adds to done but not to `placed`; every prayer item has a `prayer`.
- [ ] Run `node --test lib/dioceseTree.test.ts` → fails, implement, passes.
- [ ] Commit.

### Task 2: Migration 027 rewritten

**Files:** Delete `supabase/migrations/027_tree_shop.sql`; create `supabase/migrations/027_diocese_tree.sql`.

- Tables (RLS on, no policies: read through the RPC only): `tree_help(id identity, child_id → children on delete cascade, diocese_id uuid, campaign_id smallint, kind text, amount int, created_at timestamptz default now())` with index `(child_id, kind, created_at desc)`; `diocese_items(diocese_id, campaign_id, kind, progress int default 0, done int default 0, primary key (diocese_id, campaign_id, kind))`; `diocese_placed(diocese_id, campaign_id, seq int, kind, placed_at, primary key (diocese_id, campaign_id, seq))`.
- `help_tree(p_child uuid, p_kind text) returns json {progress, done, placed}`: guardian check; active campaign; kind in list (goal, amount, gap from one `case`); Kerala date in `christmas_date - 6 .. christmas_date` else `closed`; diocese from parish else `no diocese`; `pg_advisory_xact_lock(hashtext(diocese_id::text))`; last `tree_help` of this child and kind newer than gap → `too fast`; insert log; upsert item row adding amount; while progress >= goal: progress -= goal, done += 1, and for every kind but `lights` insert `diocese_placed` with `seq = coalesce(max(seq), -1) + 1`.
- `diocese_tree(p_child uuid) returns json {name, items:[{kind,progress,done}], placed:[kind by seq], helpers}`; null diocese → `{name: null}`.
- Grant execute to `authenticated` for both.
- [ ] Read through against the spec's "Must not happen" list. Commit.

### Task 3: Data layer and demo mode

**Files:** Modify `lib/data.ts`.

- Remove `loadEarned`, `earnItem`, `earned-` cleanup and the `treeShop` import.
- Add `loadDioceseTree(child: Child): Promise<DioceseTree | null>` (null = no parish/diocese) and `helpTree(child: Child, kind: ItemKind): Promise<void>` (throws the RPC message). Demo: diocese from `DEMO_REGIONS` (parish → meghala → diocese), state in `localStorage["dtree-<dioceseId>"]`, help through `applyHelp`; `helpers` counts distinct child ids kept in the demo state.
- [ ] `npx tsc --noEmit` clean. Commit.

### Task 4: Village tree back to main, scene props

**Files:** `lib/tree.ts`, `lib/tree.test.ts`, `app/play/page.tsx`, `components/world/World.tsx` back to `main`; delete `lib/useTreeEditor.ts`, `lib/treeShop.ts`, `lib/treeShop.test.ts`, `components/tasks/PrayerCount.tsx`; `lib/tree.ts` gets `DECOR = { ...ORNAMENTS, ...TREE_ITEMS }` and `DecorKind` again (no `sanitize` change). `components/world/Tree.tsx`:
- `Ornament` uses `size` and `tint` of the item (model scaled to `size ?? 0.26`, tinted materials cloned once).
- New optional props `spotList?: V3[]` (base points projected onto the branches like `ANCHORS`; `state.items[].a` indexes it) and `bulbs?: number` (when set: lights shown iff > 0, on, with that many bulbs, up to 162).
- [ ] `npm test`, `npx tsc --noEmit`. Commit.

### Task 5: `/tree` page

**Files:** Rewrite `app/tree/page.tsx`; modify `components/world/TreeScene.tsx` (read-only: no `editing`, takes `placed`, `bulbs`); `components/tasks/ShopTask.tsx` (task kinds from `lib/dioceseTree`, no prayer branch); `components/PrayerSheet.tsx` (`voiceOnly` prop: no manual button, no XP pill); `lib/i18n.ts` strings; Home and village links use `treeVisible`.
- Header: home button, diocese name pill, "N children helped · M on our tree".
- States: not yet open (days left), no parish (link to `/children`), open (Help button → shop sheet), after 25 Dec (no Help button).
- Shop sheet: one row per item: icon, name, task, progress bar `progress / goal`, "×done", Help button. Prayer → `PrayerSheet` with `[{ key: item.prayer, count: 10 }]`, `voiceOnly`, `onSave` = `helpTree`. Games → `ShopTask`, `onDone` = `helpTree`. After help: reload the tree; if an item was placed, show "⭐ A new {item} is on our tree!". Errors `too fast` / `closed` → their messages.
- Tree reloads every 60 s while the page is open.
- [ ] Browser check (task 6). Commit.

### Task 6: Verify

- [ ] `npm test`, `npx tsc --noEmit`, `npx eslint` on changed files.
- [ ] Browser, demo mode, fake date 19 Dec: no-parish message; with parish: help a game item to its goal (set demo progress close to the goal), item appears at the top; prayer sheet has no manual button; fake date 18 Dec: locked; 26 Dec: no Help.
