# Tree page with a task shop — design

Date: 8 Dec 2026. Opens to children on 19 Dec (internal day 21, a Saturday).

## Why

From 19 Dec, children who want more can do extra, optional activities. Each activity earns a tree ornament, which they hang on their Christmas tree. It keeps keen children coming back in the last week before Christmas, without changing the daily mission or its XP.

## What the child sees

- A new page, `/tree`. The 3D Christmas tree fills the whole screen. Drag turns it; a pinch zooms a little.
- A top bar like the village's (back, name, stars) and a bottom bar with **Shop** and **Hang**.
- **Shop** opens a bottom sheet. It lists the shop items: picture, name, and a **Get** button naming the task ("Get · verse in order").
- **Get** opens that item's task full screen. Finishing it gives the item and returns to the tree with the item ready to hang (tap a branch).
- **Hang** opens the ornaments the child owns but has not hung, plus the reading ornaments they already have, the same way the village does it today.
- Before 19 Dec the page shows a lock and the days left.

## Decided with the user

- A new page; the tree covers the whole page and can rotate.
- It is the same tree as in the village (one saved tree). Whatever is hung on `/tree` shows in the village too.
- Items cost a task, not XP.
- Items can be earned again and again, with a daily limit.
- Tasks: verse in order, Bible quiz, jigsaw, a short prayer said 5–10 times.
- The user makes the ornament models.

## Calls I made (correct any)

- **Daily limit: 5 items a day**, counted on the Kerala date. 18–25 Dec gives at most 40 shop items.
- **One task type per item.** The content changes each time: a new verse, new questions, a new picture.
- **No XP** for these tasks. The item is the reward.
- **Tasks:**
  - *Verse in order*: `makeScramble` on a random verse from the season's verses and quotes (not today's).
  - *Bible quiz*: 3 fill-the-word questions (`makeQuiz`) on random verses; all 3 right to win, wrong picks just try again, as today.
  - *Jigsaw*: a 3×3 picture from the day art; tap two pieces to swap until it is whole.
  - *Prayer*: one short prayer shown; the child says it and taps **Amen** each time, 5 times, with at least 3 seconds between taps. No voice check.
- **Items** start as baubles: the tree's existing drawn `ball` shape in new shop-only colours (e.g. silver, pink, purple, copper, teal), so they are distinct kinds from the reading ornaments. No models needed to start. The user adds more items later: one entry in the `lib/treeShop.ts` list plus, optionally, a GLB at `public/models/tree/<key>.glb` (else a drawn shape and colour).
- **The 80-ornament cap stays.** A full tree hangs nothing new until the child takes an ornament off (the village's existing **Remove**).

## How it is built

- `app/tree/page.tsx`: full-screen `Canvas` with the existing `ChristmasTree` (`components/world/Tree.tsx`), camera aimed at the tree, rotate-only controls. Loading, hanging, undo and saving reuse the village's tree code (`loadTree`, `saveTree`, `nearestFree`), moved into a shared hook where it is now inline in `app/play/page.tsx`.
- `lib/treeShop.ts`: the item list (key, names en/ml, task, model or shape+colour), the daily limit, and pure helpers (owned minus hung = free to hang). Unit tests beside it.
- Task screens in `components/tasks/`: reuse `VerseScramble` and `VerseQuiz`; new `Jigsaw` and `PrayerCount`.
- Saved tree: `TreeItem.k` widens to reading ornaments **or** shop items. `sanitize` keeps a shop item only up to the number the child has earned.
- **Supabase migration 027:**
  - table `tree_earned (child_id, kind, earned_on)`;
  - RPC `earn_tree_item(child, kind)`: checks the date is on or after 19 Dec and fewer than 5 earned that day, then inserts;
  - `save_tree` also accepts shop kinds, each up to its earned count.
- Demo mode keeps earned items in localStorage, like the rest of the demo data.
- Links to `/tree`: Home and the village bottom bar, from 19 Dec.

## Not doing

- No second tree; no new XP; no leaderboard for items; no voice check on the prayer; no trading.

## Must not happen

- A child losing ornaments they already hung on the village tree.
- More than 5 items a day through repeated or parallel requests (the server enforces it, not only the page).

## Left to the builder

- Camera distance and zoom limits; sheet layout on 320 px phones.
- Which verses and pictures feed the tasks, within the season's content.
- The exact Malayalam strings (to be checked by the user).

## Needed from the user

- Later items as they are made: GLB models (small, under ~200 KB each, origin at the hanging hook). Not needed for launch.
- The prayer text(s) for the prayer task.
- Migration 027 applied to Supabase before 19 Dec.
