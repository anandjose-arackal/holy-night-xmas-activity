# Diocese Christmas tree: design

Date: 9 Dec 2026. Opens to children on Saturday 19 Dec (internal day 21). Replaces the per-child tree shop in `2026-12-08-tree-shop-design.md` (branch `tree-shop`, not merged).

## Why

From 19 Dec every diocese builds one Christmas tree together. Children pray and play to fill shared goals, and each finished goal hangs a new ornament on their diocese's tree. They are not decorating their own tree for themselves: they are adding to a common work they can all see growing. This keeps them coming back in the last week, and every number on the tree is real prayer or real effort.

## What the child sees

- `/tree` shows **their diocese's tree** full-screen, rotating, with the diocese name and "N children helped".
- **Shop:** a list of items. Each item shows its task type, a progress bar (e.g. Star 37 / 100 prayers) and how many are already on the tree.
- **Help:** the child picks an item and does its task once:
  - *Prayer item:* the prayer is shown and the child says it aloud 10 times. The app's voice counter (`useVoicePrayer`) listens. The contribution counts only when enough real speech is heard (10 × the prayer's seconds). There is no tap-to-count.
  - *Game item:* one round of its game (verse in order, a 3-question quiz, or a 3×3 jigsaw). Finishing it adds 1.
- After a contribution the bar moves. If it reaches the goal, the item **hangs on the tree by itself** with a small celebration, and a fresh item of the same kind opens at 0 (any extra carries over).
- Nobody places items by hand. Each new item goes to the next spot in a fixed order that **starts at the top of the tree** and works down, spreading items evenly round each level.
- Before 19 Dec the page is locked and shows the days left. A child with no parish (so no diocese) sees "Choose your parish to join your diocese's tree", with a link to the child's profile.

## Decided with the user

- One tree per diocese, visible to every child in it. Diocese = the child's parish → meghala → diocese, as on the leaderboard (SQL 017), whichever site (Kerala State or Thamarassery) the child uses. A tree belongs to the active `advent_campaigns` row, so next year starts fresh.
- Items repeat. When one is finished the next one opens, until the tree is full.
- Each item has exactly one task type: prayer, verse in order, Bible quiz, or jigsaw.
- Big numbers: e.g. star 100 prayers, light string 500 short prayers.
- Items the user asked for: gingerbread man, bells, snowflakes, baubles in several colours (green, silver and others), a hanging golden deer, and a small hanging Christmas papa (Santa).
- Prayers count only by voice recording.
- Placement is automatic.
- Counts are kept in the database itself (per diocese and item: how many are on the tree, and progress to the next). Approach 3 below.
- Filling starts from the top of the tree.
- The user will add GLB models later; for now items use the existing drawn shapes.

## Approaches

1. **Stored diocese tree:** a counter per item and a saved list of placed items. When a counter hits the goal, the server adds an item and resets the counter. Close to the old `save_tree`. Two children finishing at once need careful locking, or the tree gets a duplicate or a lost item.
2. **Tree worked out from contributions (chosen):** the server stores only contributions (child, diocese, item, amount, time). The tree is calculated when it is read:
   - items of a kind = floor(total ÷ goal);
   - bar = total mod goal;
   - spots are given out in the order the goals were completed.

   Nothing can double or go missing, but every read re-adds all the rows.
3. **Both (chosen, the user's call):** keep the contribution log (for the speed check and "children helped") **and** stored counts. `help_tree` takes a lock per diocese, so two children finishing at once are handled one after the other: it inserts the contribution, adds to the item's progress, and when progress reaches the goal it records the next placed item and keeps the remainder. The lock removes approach 1's race, and reads are a cheap select of stored rows.
4. *Not considered further:* live push updates (Supabase realtime). Refreshing on page open, after each contribution and every 60 s while open is enough for a week-long activity.

## My calls (the user can change any)

- **Items at launch** (list in one file, `lib/dioceseTree.ts`, so more can be added later with GLBs):

  | Item | Shape | Task | Goal |
  |---|---|---|---|
  | Star | star (gold) | prayer: "Child Jesus, come into my heart" (`unni_eesho`) | 100 |
  | Light string | spiral of bulbs | prayer: "Jesus, Mary and Joseph, save our souls" (`jmj`) | 500 |
  | Angel | angel | prayer: "My Mother, my refuge" (`amme_ashraya`) | 200 |
  | Golden deer | deer (gold), new shape | prayer: "Holy Spirit, fill me" (`athmave_nirayane`) | 200 |
  | Christmas papa (small Santa) | santa, new shape | prayer: "Fill us with divine love" (`daiva_sneham`) | 150 |
  | Snowflake | snowflake | prayer: "God, have mercy" (`daivame_karuna`) | 100 |
  | Red bauble | ball (red) | verse in order | 50 |
  | Green bauble | ball (green) | verse in order | 50 |
  | Silver bauble | ball (silver) | Bible quiz (3 questions = 1) | 50 |
  | Gold bauble | ball (gold) | Bible quiz | 50 |
  | Bell | bell (gold) | Bible quiz | 50 |
  | Gingerbread man | gingerbread, new shape | jigsaw | 50 |
  | Ribbon | bow (red) | jigsaw | 50 |

  **Models (the user's call: build with what exists now, more GLBs later).** Use the GLBs already in `public/models/` through the item's `model`, with the drawn shape as the loading fallback (as `Bauble` in `components/world/Tree.tsx` does today): star `star.glb`, angel `angel.glb`, golden deer `reindeer.glb` (tinted gold), Christmas papa `santa.glb`, snowflake `snowflake.glb`, red/green/gold baubles `ball-*.glb`, bell `bell.glb`, gingerbread man `gingerbread.glb`. The silver bauble and the ribbon stay drawn. Each model is scaled to ornament size and hung from its top. The deer, santa and gingerbread fallbacks are plain drawn shapes (ball). Several of these files are 0.3–1.6 MB, so they load only on `/tree`, one copy per kind, drawn as instances. New items and GLBs are added later by adding one row to the list.

- **Empty tree:** a diocese tree starts bare: the plain tree with its garland, and no lights or topper. The per-child unlocks in `FEATURES` (lights, light string, topper) are not used for the diocese tree. Stars are ornament stars hung on spots, like the other items. The big topper star appears on every diocese tree on Christmas Day, as the existing `christmas` celebration does.
- **Light strings** are not hung on a spot. Each finished string adds lights to the spiral; the bulbs get denser with each string, with no limit on the count (drawing stops adding bulbs past a sensible maximum, but the count keeps going). All other items use spots.
- **Unlimited (the user's call):** the tree never fills, and help is open without limit from 19 to 25 Dec (Kerala time). After 25 Dec the tree stays visible but help closes. Spots: the first 80 come from the existing anchors, top down. After that, more spots are generated between and just outside the existing ones, again top down, in layers that get slightly smaller each time, so the tree keeps getting fuller. To keep phones smooth, all items of one shape are drawn as one instanced mesh, and the tree draws at most the newest 150 items (measured: 250 model copies ran at ~32 fps on a desktop); the shop and the header still show the true totals (e.g. "612 items on our tree").
- **No daily limit (the user's call).** Only a speed check on the server: a child's prayer help cannot come faster than the speaking time it claims (10 × the prayer's seconds since their last prayer help), and game help no faster than one every 15 s. This doesn't limit a real child, but it stops a script or a stuck loop from adding thousands in a minute. Voice checking happens on the phone, so the server trusts the amount; this is the same trust the daily prayer XP already uses.
- **One prayer contribution = 10 prayers.** That's about 25 seconds of speaking, short enough for a small child.
- **No XP** for tree help, and no names shown: only counts (privacy; these are children).
- **The village tree** stays as it was on `main`: a child's own reading ornaments only. The per-child shop kinds, earned counts and `save_tree` changes from the `tree-shop` branch are removed.

## How it is built

- **Keep from `tree-shop`:**
  - `TreeScene`, which shows the tree only: no tapping to hang, so the `editing`/`onTap` parts are not used;
  - the `/tree` page shell, the shop sheet and the bottom bar;
  - the task screens `VerseScramble`, `VerseQuiz`, `Jigsaw` and `ShopTask`;
  - the locked state, the Home and village links, and the 19 Dec date logic.
- **Drop from `tree-shop`:**
  - `PrayerCount` (tap Amen), replaced by the voice counter;
  - `SHOP_ITEMS`, `earned`/`tally`/`demoEarn`;
  - the shop kinds in `DECOR`/`sanitize`;
  - `useTreeEditor`'s earned counts (the hook itself can stay for the village, or go back to inline);
  - migration 027 as written. It was never applied.
- `lib/dioceseTree.ts`:
  - the item list;
  - `SPOT_ORDER`: anchor indexes from the top of the tree down, spread evenly round each level, and `spotFor(seq)`;
  - `applyHelp(state, kind, amount)`: the same progress/done/placed step the RPC does, used by demo mode and tested;
  - the speed-check gaps;
  - `spotPos(seq)`: positions past the first 80, generated top down in layers;
  - pure, with unit tests.
- **Supabase migration 027 (rewritten):**
  - table `tree_help (id, child_id, diocese_id, campaign_id, kind, amount, created_at)`: the log;
  - table `diocese_items (diocese_id, campaign_id, kind, progress, done)`: progress toward the next one, and how many are finished;
  - table `diocese_placed (diocese_id, campaign_id, seq, kind, placed_at)`: finished items in order; `seq` is given out inside the per-diocese lock, so the order is fixed when it is written and never changes on later reads;
  - RPC `help_tree(child, kind, amount)`, which:
    - checks the child is the caller's;
    - checks the date is from 19 to 25 Dec (Kerala time);
    - checks `kind` is in the list and `amount` matches the item (10 for prayers, 1 for games);
    - looks up the child's diocese and takes an advisory lock for that diocese (this also serialises the child's own calls);
    - checks the speed gap since the child's last help of that type;
    - inserts the log row, adds `amount` to `progress`, and while `progress >= goal` subtracts the goal, adds 1 to `done`, and inserts a `diocese_placed` row with the next `seq`;
    - rejects with `too fast` when the speed check fails, and `closed` outside 19–25 Dec; the page shows these as messages, not silence;
    - returns the item's new progress and done, and whether something was placed;
  - RPC `diocese_tree(child)`, which returns:
    - the diocese name;
    - `diocese_items` rows: progress and done per kind;
    - `diocese_placed` rows in `seq` order;
    - children who helped, per kind and in total (`count(distinct child_id)` on the log).

  Each row is readable through the RPC only (no direct select), so a child cannot list other children's rows.
- **Demo mode:** the log and the counts in localStorage under `tree-<dioceseId>`, updated through `applyHelp`.
- **Prayer task:** reuse `useVoicePrayer` with a one-line `PrayerSet` (`[{ key, count: 10 }]`), as `PrayerSheet` does.

## Not doing

- Hanging by hand.
- Per-child trees in the shop.
- Live sockets.
- Showing names, or a leaderboard of helpers.
- XP for tree help.
- Mixing task types within one item.
- Trading or moving items between dioceses.

## Must not happen

- A finished item lost, doubled, or moved to a different spot between visits (the spot order must be stable).
- A script or a stuck loop adding help faster than a real child could.
- A child seeing another diocese's tree, or anyone's name.
- Tap-only prayer counting.

## Left to the builder

- The exact spot spread order, as long as it fills from the top down and looks even.
- The celebration when an item hangs.
- How light rings 2 and 3 look.
- Sheet layout on 320 px phones.
- How the voice screen embeds in the shop flow.
- The Malayalam strings (drafts for the user to check).

## Needed from the user

- A check of the item list, goals and prayers above.
- More GLB models and items later (ideally under ~300 KB each).
- Migration 027 applied before 19 Dec.
