---
name: day-video
description: Make a mission day's Malayalam video and WhatsApp message for both sites (Kerala State and Thamarassery/Xmas Blossoms) — record ElevenLabs narration, render with Remotion in day-videos/, write the messages. Use when asked for "today's video", "day N video", or the daily WhatsApp post.
---

# Day video (Kerala State + Thamarassery)

Everything lives in `day-videos/` (Remotion). Run commands from there. Malayalam only.

## 1. Which day

The app counts two trial days first (`lib/game/unlock.ts`): internal day 1 = T1 (29 Nov), 2 = T2 (30 Nov), 3 = Day 1 (1 Dec) … 27 = Day 25 (Christmas).
Internal day = shown day + 2. Files use the internal day: `out/day-NN-ml.mp4`.

## 2. Refresh content and list the lines to record

```
npm run data
npm run narration -- <internal day>
```

`narration` prints `{ "file.mp3": "text" }` for every line that has no recording yet (5 per day: intro, read, task, pray, story; `quiz.mp3` and `crib.mp3` are shared and already recorded).

## 3. Record with ElevenLabs

For each line, call `creative_generate_speech` (ElevenLabs connector) with:

- `voice_id`: `9vXHtvwThRIkqqC4GqoK` (Amal Suresh – Calm). Do not change voices: all days must sound the same.
- `model_id`: `eleven_v4`
- `flow_id`: `jgSSA49DGSJAzi3l1uxU` ("Day videos narration (Malayalam)")
- `prompt`: the text from step 2, with a leading tag: intro and story `[warmly] `, pray `[softly] `, read and task no tag. For the story, drop a trailing "." after a closing quote.

Then `creative_get_generations` with the first take's generation id and download its `full_res_url` with curl to `day-videos/voice/<file>.mp3`. Never re-run a generation to retry (it charges again); wait and read the generation again.

## 4. Render both sites

```
npm run data
npm run render -- <internal day>
npm run render -- <internal day> thamarassery
```

- State: `out/day-NN-ml.mp4`, badge "Kerala State".
- Thamarassery: `out/day-NN-ml-thamarassery.mp4`, badge "Thamarassery Diocese".
- Each render also writes the WhatsApp-sized copy (720x1280, under 16 MB) to `out/whatsapp/` with the same name. **Always send the `out/whatsapp/` files**, never the full-size ones. `npm run whatsapp -- <internal day>` redoes the copies.

Run renders in the background (about 3 minutes each). Check a few frames with ffmpeg before sending: first frame not blank, 3D village shows the treasure, end card present.

## 5. WhatsApp messages

```
npm run messages
```

- `out/whatsapp.md` (state): app link `https://xmas.ourcml.in` (never bare ourcml.in), WhatsApp group link at the bottom, signed "ചെറുപുഷ്പ മിഷൻ ലീഗ്, കേരള സംസ്ഥാനം".
- `out/whatsapp-thamarassery.md`: app link `https://xmasblossoms.ourcml.in`, no group link, signed "ചെറുപുഷ്പ മിഷൻ ലീഗ്, താമരശ്ശേരി രൂപത".

Send both `out/whatsapp/` videos to the user and paste both messages for the day (the `## Day <label>` section of each file) in fenced blocks.

## Video structure (keep it)

Treasure unlock (day, today's theme, treasure line) → reading (Bible part said aloud, then "വിചിന്തനം" and the reflection, then only the Gospel reference) → quiz with no answer shown → task → prayer (which prayer, how many times; no minutes) → story (cut to about 17 s) → treasure GLB drops into the app's 3D village → silent end card (log in and record progress, take the quiz, build the village). No waiting between screens: each scene lasts as long as its narration.

The Malayalam narration and message wording are drafts awaiting review; say so if the user asks.
