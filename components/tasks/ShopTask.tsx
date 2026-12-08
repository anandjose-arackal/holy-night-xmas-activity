"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useT } from "@/lib/i18n";
import { asset } from "@/lib/asset";
import { missions, type Lang } from "@/content/missions";
import { PRAYERS, type PrayerKey } from "@/content/prayers";
import { makeQuiz, makeScramble } from "@/lib/quiz";
import { QUIZ_QUESTIONS, type TaskKind } from "@/lib/treeShop";
import { redBtn } from "@/lib/ui";
import { roundBtn } from "@/components/day";
import { VerseScramble } from "@/components/VerseScramble";
import { VerseQuiz } from "@/components/VerseQuiz";
import { Jigsaw } from "./Jigsaw";
import { PrayerCount } from "./PrayerCount";

const PICTURES = ["angel", "baby", "bell", "camel", "candle", "candy"];
const PRAYER_KEYS: PrayerKey[] = ["amme_ashraya", "daiva_sneham", "jmj", "unni_eesho"];

/** Full-screen task a child does to earn a shop item. All content is picked from `seed`, so a new try is new content. */
export function ShopTask({ task, seed, lang, onDone, onCancel }: { task: TaskKind; seed: number; lang: Lang; onDone: () => void; onCancel: () => void }) {
  const { t } = useT();
  const [solved, setSolved] = useState(false);
  const [qi, setQi] = useState(0);

  // Missions in a seeded rotation, so every pick differs and a null result just moves on to the next one.
  const content = useMemo(() => {
    const start = seed % missions.length;
    const order = missions.map((_, k) => missions[(start + k) % missions.length]);
    const scramble = order.flatMap((m, k) => {
      const g = makeScramble(m[lang].verse, seed + k);
      return g ? [{ game: g, ref: m[lang].ref }] : [];
    })[0];
    const quizzes = order
      .flatMap((m, k) => {
        const q = makeQuiz(m[lang].verse, missions.filter((o) => o.day !== m.day).map((o) => o[lang].verse), seed + k);
        return q ? [{ quiz: q, ref: m[lang].ref }] : [];
      })
      .slice(0, QUIZ_QUESTIONS);
    return { scramble, quizzes, picture: PICTURES[seed % PICTURES.length], prayer: PRAYERS[PRAYER_KEYS[seed % PRAYER_KEYS.length]].text[lang] };
  }, [seed, lang]);

  // onDone at most once, even for two taps in one tick (a ref, so it holds before the re-render).
  const doneOnce = useRef(false);
  const finish = () => {
    if (doneOnce.current) return;
    doneOnce.current = true;
    onDone();
  };

  const lastQ = qi >= content.quizzes.length - 1;
  const q = content.quizzes[qi];

  return (
    <div role="dialog" aria-modal="true" aria-label={t.shop} className="fixed inset-0 z-[70] overflow-y-auto bg-[#2a1208]/80 p-3 text-ink">
      <div className="mx-auto flex w-full max-w-md flex-col gap-3 rounded-[1.75rem] border-[3px] border-rim bg-parchment p-3">
        <button type="button" aria-label={t.close} onClick={onCancel} className={`${roundBtn} self-end`}>
          ✕
        </button>
        {task === "scramble" && content.scramble && (
          <>
            <VerseScramble game={content.scramble.game} quoteRef={content.scramble.ref} solved={solved} onSolved={() => setSolved(true)} />
            {solved && <DoneBtn onClick={finish}>{t.newsGo}</DoneBtn>}
          </>
        )}
        {task === "quiz" && q && (
          <>
            <p className="text-center font-display text-sm font-bold text-ink-soft">
              {qi + 1} / {content.quizzes.length}
            </p>
            <VerseQuiz key={qi} quiz={q.quiz} quoteRef={q.ref} solved={solved} onSolved={() => setSolved(true)} />
            {solved && (
              <DoneBtn
                onClick={() => {
                  if (lastQ) return finish();
                  setQi(qi + 1);
                  setSolved(false);
                }}
              >
                {lastQ ? t.newsGo : t.next}
              </DoneBtn>
            )}
          </>
        )}
        {task === "jigsaw" && (
          <>
            <Jigsaw src={asset(`/treasures/${content.picture}.webp`)} seed={seed} onSolved={() => setSolved(true)} />
            {solved && <DoneBtn onClick={finish}>{t.newsGo}</DoneBtn>}
          </>
        )}
        {task === "prayer" && <PrayerCount text={content.prayer} onDone={finish} />}
      </div>
    </div>
  );
}

function DoneBtn({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`${redBtn} self-center`}>
      {children}
    </button>
  );
}
