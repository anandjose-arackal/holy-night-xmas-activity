"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BackIcon, BookIcon, CheckIcon, Chevron, Divider, HeartIcon, LockIcon, MicIcon, Ribbon, ShareIcon, StarIcon, TabBar, VillageIcon, roundBtn } from "@/components/day";
import { PrayerSheet } from "@/components/PrayerSheet";
import { VerseShare } from "@/components/VerseShare";
import { useXpPop } from "@/components/XpPop";
import { DAY_PRAYERS } from "@/content/prayers";
import { TreasureArt } from "@/components/TreasureArt";
import { missions, type Mission } from "@/content/missions";
import { DAY_VIDEOS, instaEmbed } from "@/content/videos";
import { QUIZ, type QuizQuote } from "@/content/quiz";
import { VerseQuiz } from "@/components/VerseQuiz";
import { ClampText } from "@/components/ClampText";
import { makeQuiz, makeScramble, type Scramble } from "@/lib/quiz";
import { VerseScramble } from "@/components/VerseScramble";
import { completeMission, completePrayer, completeStep, type FullProgress, huntCall, loadProgress } from "@/lib/data";
import type { HuntView } from "@/lib/hunt";
import { dayLabel, isMissed, isOpen } from "@/lib/game/unlock";
import { MASS_HOME, XP, type Step } from "@/lib/game/xp";
import { prayXp } from "@/lib/voice/accumulator";
import { parseRef, readChapter } from "@/lib/bible";
import { GOSPEL } from "@/content/readings";
import { useT } from "@/lib/i18n";
import { asset } from "@/lib/asset";
import { play } from "@/lib/sound";
import { parch, pill, redBtn, tag } from "@/lib/ui";
import { site } from "@/lib/site";
import { useChild } from "@/lib/useChild";
import { PIECES, TREE_NAMES, rewardForDay } from "@/lib/village/layout";

const STEP_ORDER: Step[] = ["read", "mass", "task"];
const SCRAMBLE_FROM = 10; // 8 December: the put-in-order game replaces the second Gospel question from here on
const VOICE = process.env.NEXT_PUBLIC_VOICE !== "0"; // Pray now; set NEXT_PUBLIC_VOICE=0 to hide it

const shell =
  "day-bg flex min-h-dvh flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-ink";
const ghostBtn =
  `${pill} disabled:opacity-50`;
const secondBtn =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-[3px] border-rim bg-gradient-to-b from-[#fffaf0] to-parchment-2 font-display text-xl font-bold text-crimson-dark shadow-md transition active:scale-[0.98]";

/** One parchment section with a round icon badge; a green tick once its step is done. */
function Part({ icon, title, done, children }: { icon: ReactNode; title: string; done?: boolean; children: ReactNode }) {
  return (
    // Badge beside the title only; the content below uses the card's full width (narrow phones).
    <section className={`${parch} flex flex-col gap-2 p-4`}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={`flex size-11 shrink-0 items-center justify-center rounded-full border-[3px] border-[#f5c542] text-white shadow ${
            done ? "bg-[#2f7a3b]" : "bg-gradient-to-b from-[#d8333a] to-crimson-dark"
          }`}
        >
          {done ? <CheckIcon width={22} height={22} strokeWidth={3} /> : icon}
        </span>
        <h2 className="font-display text-lg font-black text-crimson-dark">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Done({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-1 font-semibold text-[#2f7a3b]">
      <CheckIcon width={20} height={20} strokeWidth={3} /> {label}
    </p>
  );
}

export function MissionView({ mission }: { mission: Mission }) {
  const { t, lang } = useT();
  const router = useRouter();
  const ctx = useChild();
  const [prog, setProg] = useState<FullProgress | null>(null);
  const [busy, setBusy] = useState<Step | null>(null);
  const [solved, setSolved] = useState<string[]>([]); // keys of the quiz questions answered
  const [advanced, setAdvanced] = useState<string[]>([]); // answered and moved past: the next question slides in
  const [error, setError] = useState(false);
  const [sheet, setSheet] = useState<"pray" | "share" | null>(null);
  const xpPop = useXpPop();
  // The day's Gospel in the Syro-Malabar calendar (content/readings.ts), its Malayalam text from the POC Bible.
  const gospel = GOSPEL[mission.day];
  const [gospelVerses, setGospelVerses] = useState<{ verse: number; text: string }[]>([]);
  const gospelText = gospelVerses.map((v) => v.text).join(" ") || null;
  useEffect(() => {
    const at = gospel ? parseRef(gospel.ref) : null;
    if (!at) return;
    readChapter(at.b, at.c).then(
      (vs) => setGospelVerses(vs.filter((v) => at.verses.includes(v.verse))),
      () => {}, // no text: the reference and its link still show
    );
  }, [gospel]);
  // After the task: the treasure unlock, then the day's story, each as its own full-screen scene.
  const asked = useSearchParams().get("step"); // from the dashboard's activity links
  const [scene, setScene] = useState<"unlock" | "story" | null>(asked === "story" ? "story" : null);
  // The day's Instagram video in the story scene: the story XP waits until the video's length has passed
  // with the story open and the tab visible (content/videos.ts). Set after mount: the site comes from the hostname.
  // The story text comes first; with a video, "Next" opens the video page, and the story XP (then the treasure) waits on it.
  const [video, setVideo] = useState<{ src: string; sec: number; title?: string } | null>(null);
  const [videoLeft, setVideoLeft] = useState(0);
  const [onVideo, setOnVideo] = useState(false);
  useEffect(() => {
    const v = DAY_VIDEOS[mission.day];
    const url = v && (site().diocese === "Thamarassery" ? v.thamarassery : v.kerala);
    const src = url && instaEmbed(url);
    setVideo(src ? { src, sec: v.sec, title: v.title } : null); // eslint-disable-line react-hooks/set-state-in-effect -- the hostname is known only in the browser
  }, [mission.day]);
  useEffect(() => {
    if (scene !== "story") setOnVideo(false); // eslint-disable-line react-hooks/set-state-in-effect -- each visit starts on the text
  }, [scene]);
  useEffect(() => {
    if (scene !== "story" || !video || !onVideo) return;
    setVideoLeft(video.sec); // eslint-disable-line react-hooks/set-state-in-effect -- the clock restarts each time the story opens
    const id = setInterval(() => {
      if (document.visibilityState === "visible") setVideoLeft((l) => Math.max(0, l - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [scene, video, onVideo]);
  // The step shown; until chosen, the one the link named, else the first one not done.
  const [pick, setPick] = useState<number | null>(() => {
    const i = STEP_ORDER.indexOf(asked as Step);
    return i < 0 ? null : i;
  });
  useEffect(() => {
    if (ctx) loadProgress(ctx.child).then(setProg, () => setError(true));
  }, [ctx]);
  // On treasure hunt days (14-20 December) the Read step also links to the day's hunt question, beside the quiz.
  // Neither waits on the other; a failed load only hides the hunt link.
  const [hunt, setHunt] = useState<HuntView | null>(null);
  useEffect(() => {
    if (ctx) huntCall(ctx.child.id, "state", undefined, undefined, undefined, mission.day).then(setHunt, () => {});
  }, [ctx, mission.day]);
  // Next keeps this page alive between visits, so follow the link again each time it is shown.
  useEffect(() => {
    const i = STEP_ORDER.indexOf(asked as Step);
    /* eslint-disable react-hooks/set-state-in-effect -- the link is the source of truth on every visit */
    setPick(i < 0 ? null : i);
    setScene(asked === "story" ? "story" : null);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [asked]);
  if (!ctx || !prog)
    return (
      // A quiet placeholder in the page's own shape, so the content does not jump in when it arrives.
      <main className={shell} aria-busy="true">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 motion-safe:animate-pulse">
          <span className={`${roundBtn} opacity-60`} />
          <div className={`${parch} mt-4 h-40 opacity-70`} />
          <div className={`${parch} h-72 opacity-60`} />
          <span className="sr-only">{t.loading}</span>
        </div>
      </main>
    );
  const { child, campaign } = ctx;

  const m = mission[lang];
  const day = mission.day;
  const reward = rewardForDay(day)!;
  const piece = PIECES[reward.world];
  const has = { read: prog.readDays, mass: prog.massDays, task: prog.taskDays, story: prog.storyDays };
  const done = (s: Step) => has[s].includes(day);
  // The read step ends with a fill-the-missing-word quiz; "I read it" appears once it is solved.
  // The day's Bible quote when there is one, else the day's own verse.
  const pickLang = (q: QuizQuote) => (lang === "ml" ? q.ml : q);
  const quote = QUIZ[day] && pickLang(QUIZ[day]);
  const quiz = quote
    ? makeQuiz(quote.text, Object.entries(QUIZ).filter(([d]) => +d !== day).map(([, q]) => pickLang(q!).blank), day, quote.blank)
    : makeQuiz(m.verse, missions.filter((o) => o.day !== day).map((o) => o[lang].verse), day);
  // Up to two more questions from the day's Syro-Malabar Gospel (Malayalam), on the words picked in content/readings.ts;
  // the wrong choices are the other days' picked words.
  const gospelBook = gospel?.ml.split(":")[0];
  const otherPicks = Object.entries(GOSPEL).filter(([d]) => +d !== day).flatMap(([, g]) => g!.quiz.map(([, w]) => w));
  // From 8 December (day 10) the second Gospel question becomes the put-in-order game (VerseScramble) on a Gospel verse.
  const scrambleDay = day >= SCRAMBLE_FROM;
  const gospelPicks = (gospel?.quiz ?? []).slice(0, scrambleDay ? 1 : undefined);
  const fills = [
    ...gospelPicks.flatMap(([verse, word]) => {
      const text = gospelVerses.find((v) => v.verse === verse)?.text;
      return text ? [{ key: `g${verse}`, quiz: makeQuiz(text, otherPicks, day * 100 + verse, word), ref: `${gospelBook}:${verse}`, title: gospel?.title }] : [];
    }),
    { key: "main", quiz, ref: quote?.ref ?? m.ref, title: quote?.title },
  ].filter((q): q is typeof q & { quiz: NonNullable<typeof quiz> } => !!q.quiz);
  // Its verse: the dropped question's, else another Gospel verse; with no Gospel text, the day's own verse.
  const usedVerse = gospelPicks[0]?.[0];
  const orderVerse = gospelVerses.find((v) => v.verse === gospel?.quiz[1]?.[0]) ?? gospelVerses.find((v) => v.verse !== usedVerse) ?? gospelVerses[0];
  const fromGospel = scrambleDay && orderVerse ? makeScramble(orderVerse.text, day) : null;
  const scramble = fromGospel ?? (scrambleDay ? makeScramble(m.verse, day) : null);
  const orderRef = fromGospel ? `${gospelBook}:${orderVerse!.verse}` : m.ref;
  const quizzes: ((typeof fills)[number] | { key: string; ref: string; scramble: Scramble })[] = [...fills, ...(scramble ? [{ key: "order", ref: orderRef, scramble }] : [])];
  const quizOk = quizzes.every((q) => solved.includes(q.key));
  // One question at a time: the first one not moved past, else the last.
  const nextQ = quizzes.findIndex((q) => !advanced.includes(q.key));
  const qi = nextQ < 0 || done("read") ? quizzes.length - 1 : nextQ;
  const curQ = quizzes[qi];
  // This day's hunt question, if the day is a hunt day (question i opens on the hunt's day + i).
  const huntQ = hunt && day >= hunt.day && day - hunt.day < hunt.total ? hunt.questions[day - hunt.day] : undefined;
  const firstOpen = STEP_ORDER.findIndex((s) => !done(s));
  const at = pick ?? (firstOpen < 0 ? 2 : firstOpen);
  // Change step: back to the top first, so the new card slides in where the eye is.
  const go = (i: number) => {
    setPick(i);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const back = (
    <Link href="/calendar" aria-label={t.back} className={`${roundBtn} self-start`}>
      <BackIcon width={24} height={24} strokeWidth={3} />
    </Link>
  );

  if (!isOpen(day, campaign)) {
    return (
      <main className={shell}>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4">
          {back}
          <section className={`${parch} mt-auto mb-auto flex flex-col items-center gap-3 p-8 text-center`}>
            <LockIcon width={40} height={40} className="text-crimson-dark" />
            <p className="font-display text-xl font-black text-crimson-dark">{isMissed(day, campaign) ? t.missed : t.locked}</p>
          </section>
        </div>
      </main>
    );
  }

  async function finish(step: Step, church = false) {
    setBusy(step);
    setError(false);
    try {
      if (step === "task") await completeMission(child.id, day);
      else await completeStep(child.id, day, step, church);
      const key = step === "read" ? "readDays" : step === "mass" ? "massDays" : step === "task" ? "taskDays" : "storyDays";
      const gained = step === "mass" ? (church ? XP.mass : MASS_HOME) : XP[step];
      setProg((p) => p && { ...p, [key]: [...p[key], day], massXp: step === "mass" ? { ...p.massXp, [day]: gained } : p.massXp });
      xpPop.pop(`+${gained} XP`);
      if (step === "read" || step === "mass") go(STEP_ORDER.indexOf(step) + 1);
      // After the task: the day's story, then the treasure unlock as the reward at the end.
      if (step === "task") {
        setScene(done("story") ? "unlock" : "story");
        play("task");
      }
      if (step === "story") {
        if (done("task")) setScene("unlock");
        else router.push("/home");
      }
    } catch {
      setError(true);
    }
    setBusy(null);
  }
  const massXp = prog.massXp[day] ?? 10; // a tick from before church/home counts 10
  const dayXp =
    (done("read") ? XP.read : 0) + (done("mass") ? massXp : 0) + XP.task + (done("story") ? XP.story : 0) + (prog.prayXp[day] ?? 0);
  const prayers = VOICE ? DAY_PRAYERS[day] : undefined;
  const bibleAt = parseRef(mission.en.ref); // the day's passage, opened in the Bible reader
  const gospelAt = gospel ? parseRef(gospel.ref) : null;
  const gospelRef = gospel && (lang === "ml" ? gospel.ml : gospel.ref);
  const prayedVoice = prog.prayVoiceDays.includes(day);
  // The day's treasure into the village: a placed piece, or the tree/star view for the day.
  // A full load, not router.push: /play reads its query once on first render.
  const villageBtn = (cls: string) => (
    <button
      type="button"
      className={`${cls} w-full px-4! text-[clamp(0.9rem,4.6vw,1.25rem)]! whitespace-nowrap`}
      onClick={() => location.assign(reward.world !== "tree" && reward.world !== "star" ? `/play?place=${reward.world}` : `/play?new=${day}`)}
    >
      <VillageIcon width={28} height={28} className={cls === redBtn ? "text-[#f5c542]" : ""} />
      {reward.world !== "tree" && reward.world !== "star" ? t.addToVillage : t.seeVillage}
    </button>
  );
  async function savePrayer(secs: number | null) {
    const before = prog!.prayXp[day];
    const xp = await completePrayer(child.id, day, prayers!, secs);
    setProg((p) => p && { ...p, prayXp: { ...p.prayXp, [day]: xp }, prayVoiceDays: secs == null ? p.prayVoiceDays : [...p.prayVoiceDays, day] });
    const base = prayXp(prayers!, false);
    play("prayer");
    if (before == null) xpPop.pop(`+${base} XP`);
    if (secs != null && xp > base) xpPop.pop(`+${xp - base} XP · ${t.prayVoiceBonus}`, before == null ? 500 : 0);
  }

  return (
    <main className={shell}>
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4">
        {back}

        <header className={`${parch} relative mt-4 flex flex-col items-center gap-1 px-5 pt-8 pb-5 text-center`}>
          <p className={tag}>
            {dayLabel(day, t)}
          </p>
          <h1 className="font-display text-3xl leading-tight font-black text-crimson-dark">{m.title}</h1>
          <p className="font-display text-ink-soft">{m.ref}</p>
          <ol className="mt-2 flex gap-2" aria-label={t.activities}>
            {STEP_ORDER.map((s, i) => (
              <li key={s}>
                <button
                  type="button"
                  aria-current={i === at ? "step" : undefined}
                  onClick={() => go(i)}
                  className={`min-h-9 rounded-full border-[3px] px-3 font-display text-sm font-bold ${
                    i === at ? "border-[#f5c542] bg-gradient-to-b from-[#d8333a] to-crimson-dark text-white" : done(s) ? "border-[#f5c542] bg-[#fff6dc] text-crimson-dark" : "border-rim/60 bg-white/70 text-ink-soft"
                  }`}
                >
                  {done(s) ? "✓ " : `${i + 1}. `}
                  {t[`step${s[0].toUpperCase()}${s.slice(1)}` as "stepRead"]}
                </button>
              </li>
            ))}
            {/* The story is the day's 4th step; it opens as its own full-screen scene. */}
            <li>
              <button
                type="button"
                onClick={() => setScene("story")}
                className={`min-h-9 rounded-full border-[3px] px-3 font-display text-sm font-bold ${done("story") ? "border-[#f5c542] bg-[#fff6dc] text-crimson-dark" : "border-rim/60 bg-white/70 text-ink-soft"}`}
              >
                {done("story") ? "✓ " : "4. "}
                {t.stepStory}
              </button>
            </li>
          </ol>
        </header>

        <div key={at} className="animate-[rise_.35s_ease-out] motion-reduce:animate-none">
        {
          [
            <Part key="read" icon={<BookIcon width={22} height={22} />} title={`1. ${t.stepRead}`} done={done("read")}>
                    {gospel && (
                      <div className="flex flex-col gap-1 rounded-2xl border-2 border-[#e2c58a] bg-[#fffaf0] p-3">
                        <p className="font-display text-sm font-bold text-crimson-dark">{t.todayGospel}</p>
                        <p lang="ml" className="font-display text-lg leading-snug font-black text-crimson-dark">{gospel.title}</p>
                        {gospelText && (
                          <ClampText lines={6}>
                            <p lang="ml" className="leading-relaxed">{gospelText}</p>
                          </ClampText>
                        )}
                        {gospelAt ? (
                          <Link
                            href={`/bible/read?b=${gospelAt.b}&c=${gospelAt.c}&v=${gospelAt.verses[0]}-${gospelAt.verses[gospelAt.verses.length - 1]}`}
                            className="flex min-h-11 items-center gap-1 text-sm font-semibold text-crimson-dark underline decoration-rim decoration-2 underline-offset-4"
                          >
                            <BookIcon width={18} height={18} /> {gospelRef}
                          </Link>
                        ) : (
                          <p className="text-sm font-semibold text-ink-soft">— {gospelRef}</p>
                        )}
                      </div>
                    )}
                    <ClampText lines={5}><blockquote className="font-display text-lg leading-relaxed">“{m.verse}”</blockquote></ClampText>
                    <div className="flex items-center justify-between gap-2">
                      {bibleAt ? (
                        <Link
                          href={`/bible/read?b=${bibleAt.b}&c=${bibleAt.c}&v=${mission.en.ref.split(":")[1].replace(/\s/g, "")}`}
                          className="flex min-h-11 items-center gap-1 text-sm font-semibold text-crimson-dark underline decoration-rim decoration-2 underline-offset-4"
                        >
                          <BookIcon width={18} height={18} /> {m.ref}
                        </Link>
                      ) : (
                        <p className="text-sm font-semibold text-ink-soft">— {m.ref}</p>
                      )}
                      <button type="button" aria-label={t.shareVerse} onClick={() => setSheet("share")} className="flex size-11 shrink-0 items-center justify-center rounded-full border-[3px] border-[#f5c542] bg-[#fffaf0] text-crimson-dark shadow">
                        <ShareIcon width={22} height={22} strokeWidth={2.2} />
                      </button>
                    </div>
                    <p className="leading-relaxed">{m.reflection}</p>
                    {curQ && (
                      <div className="flex flex-col gap-2">
                        {quizzes.length > 1 && (
                          <div className="flex items-center justify-center gap-2" aria-label={`${qi + 1} / ${quizzes.length}`}>
                            {quizzes.map((q, i) => (
                              <span key={q.key} className={`h-2.5 rounded-full transition-all ${i === qi ? "w-6 bg-crimson-dark" : solved.includes(q.key) || done("read") ? "w-2.5 bg-[#2f7a3b]" : "w-2.5 bg-rim"}`} />
                            ))}
                            <span className="ml-1 text-sm font-bold text-ink-soft">{qi + 1} / {quizzes.length}</span>
                          </div>
                        )}
                        <div key={curQ.key} className="animate-[slide-in_.4s_ease-out] motion-reduce:animate-none">
                          {"scramble" in curQ ? (
                            <VerseScramble key={`${day}-${lang}-${curQ.ref}`} game={curQ.scramble} quoteRef={curQ.ref}
                              solved={solved.includes(curQ.key) || done("read")}
                              onSolved={() => setSolved((s) => [...s, curQ.key])} />
                          ) : (
                          <VerseQuiz key={`${day}-${lang}-${curQ.key}`} quiz={curQ.quiz} quoteRef={curQ.ref} quoteTitle={curQ.title}
                            solved={solved.includes(curQ.key) || done("read")}
                            onSolved={() => {
                              const k = curQ.key;
                              setSolved((s) => [...s, k]);
                              // Let the child see the right word fill in, then slide to the next question.
                              setTimeout(() => setAdvanced((a) => [...a, k]), 1200);
                            }} />
                          )}
                        </div>
                      </div>
                    )}
                    {huntQ?.picked != null ? (
                      <Done label={`${t.huntTitle} · +${huntQ.xp ?? 0} XP`} />
                    ) : huntQ && (
                      // A full load: /hunt reads ?back= once (and ?day= in development, to match this day).
                      <a
                        href={`/hunt?back=${day}${process.env.NODE_ENV !== "production" ? `&day=${day - hunt!.day + 1}` : ""}`}
                        className="flex items-center gap-3 rounded-2xl border-[3px] border-[#E8B84C] bg-gradient-to-b from-[#1d3d7a] to-[#10234B] px-3 py-3 text-[#FFF0D0] shadow-md"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
                        <img src={asset("/treasure-hunt/chests/chest-closed.webp")} alt="" width={56} height={56} className="shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-lg leading-tight font-black text-[#F8DA91]">{t.huntDayGo}</span>
                          <span className="block text-sm leading-snug">{t.huntDayNote}</span>
                        </span>
                        <Chevron width={22} height={22} className="shrink-0 text-[#F8DA91]" />
                      </a>
                    )}
                    {done("read") ? (
                      <Done label={`${t.newOrnament} ${TREE_NAMES[reward.tree][lang]}`} />
                    ) : quizOk && (
                      <button type="button" className={ghostBtn} disabled={!!busy} onClick={() => finish("read")}>
                        {t.readDone} · +{XP.read} XP
                      </button>
                    )}
                  </Part>,
            <Part key="mass" icon={<HeartIcon width={22} height={22} />} title={`2. ${t.stepMass}`} done={done("mass")}>
                    <p className="font-display leading-relaxed">{m.massPrayer}</p>
                    <p className="text-sm text-ink-soft">{t.massNote}</p>
                    {done("mass") ? (
                      <Done label={`+${massXp} XP`} />
                    ) : (
                      // Stacked full width, text may wrap: in Malayalam the church button ran off the card.
                      <div className="flex flex-col gap-2">
                        <button type="button" className={`${ghostBtn} py-2 text-center whitespace-normal!`} disabled={!!busy} onClick={() => finish("mass", true)}>
                          {t.massWent} · +{XP.mass} XP
                        </button>
                        <button type="button" className={`${ghostBtn} py-2 text-center whitespace-normal!`} disabled={!!busy} onClick={() => finish("mass", false)}>
                          {t.massHome} · +{MASS_HOME} XP
                        </button>
                      </div>
                    )}
                  </Part>,
            <Part key="task" icon={<StarIcon width={22} height={22} />} title={`3. ${t.stepTask}`} done={done("task")}>
                    <p className="text-lg leading-relaxed">{m.task}</p>
                    <p className="font-display leading-relaxed">{m.prayer}</p>
                    {prayers &&
                      (prayedVoice ? (
                        <Done label={`${t.prayDone} · +${prog.prayXp[day]} XP`} />
                      ) : (
                        <>
                          {prog.prayXp[day] != null && <Done label={`${t.prayDone} · +${prog.prayXp[day]} XP`} />}
                          <button type="button" className={`${ghostBtn} min-h-12 text-lg`} onClick={() => setSheet("pray")}>
                            <MicIcon width={22} height={22} /> {t.prayNow} · +{prayXp(prayers, true)} XP
                          </button>
                        </>
                      ))}
                    {done("task") ? (
                      <Done label={t.completed} />
                    ) : (
                      <button type="button" className={redBtn} disabled={!!busy} onClick={() => finish("task")}>
                        {t.done} · +{XP.task} XP
                      </button>
                    )}
                  </Part>,
          ][at]
        }
        </div>

        {error && (
          <p role="alert" className={`${parch} p-3 text-center font-semibold text-crimson-dark`}>
            {t.error}
          </p>
        )}

        {/* One step at a time: back, and skip (not done yet) or next (done). The task's next is the story. */}
        {/* Not sticky: pinned to the bottom it covered the step's own buttons ("I did it") until the page was scrolled. */}
        <nav className="mt-auto flex items-center gap-2 py-2">
          {at > 0 && (
            <button type="button" aria-label={t.back} className={roundBtn} onClick={() => go(at - 1)}>
              <BackIcon width={24} height={24} strokeWidth={3} />
            </button>
          )}
          {at < 2 ? (
            <button type="button" className={`${done(STEP_ORDER[at]) ? redBtn : pill} flex-1`} onClick={() => go(at + 1)}>
              {done(STEP_ORDER[at]) ? t.next : t.skip} <Chevron width={22} height={22} strokeWidth={3} />
            </button>
          ) : (
            <button type="button" className={`${done("task") ? redBtn : pill} flex-1`} onClick={() => setScene("story")}>
              {/* Always says where it goes: the story (it used to read "Skip" before the task was done). */}
              <BookIcon width={24} height={24} className={done("task") ? "text-[#f5c542]" : ""} />
              {done("story") ? t.todayStory : t.nextStory}
            </button>
          )}
        </nav>

        <TabBar current="activities" />
      </div>

      {sheet === "pray" && prayers && <PrayerSheet set={prayers} t={t} lang={lang} onSave={savePrayer} onClose={() => setSheet(null)} />}
      {sheet === "share" && <VerseShare verse={m.verse} verseRef={m.ref} fileName={`verse-day-${day}`} t={t} onClose={() => setSheet(null)} />}
      {xpPop.node}

      {scene === "unlock" && (
        <section
          role="dialog"
          aria-label={`${dayLabel(day, t)} ${t.completeBang}`}
          className="day-bg fixed inset-0 z-50 overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] text-center animate-[rise_.5s_ease-out] motion-reduce:animate-none"
        >
          <div className="mx-auto flex w-full max-w-md flex-col items-center">
            {/* Gold medal with a tick on top of the ribbon */}
            <span aria-hidden className="relative z-20 flex size-16 items-center justify-center rounded-full border-4 border-[#f5c542] bg-gradient-to-b from-[#d8333a] to-crimson-dark text-white shadow-[0_0_0_3px_#9a6a12,0_6px_14px_rgba(0,0,0,0.35)]">
              <CheckIcon width={34} height={34} strokeWidth={3.5} />
            </span>
            <div className="-mt-1 w-full">
              <Ribbon title={`${dayLabel(day, t)} ${t.completeBang}`} />
            </div>
            <p className="relative z-10 mt-3 flex items-center gap-2 rounded-full border-[3px] border-rim bg-gradient-to-b from-parchment to-parchment-2 py-1 pr-5 pl-2 font-display text-xl font-black text-crimson-dark shadow-md">
              {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
              <img src={asset("/treasures/gold.webp")} alt="" width={44} height={44} className="-my-2 drop-shadow-[0_0_10px_rgba(255,214,90,0.9)]" />
              {t.newTreasure}
            </p>

            {/* The treasure in a slow ring of light */}
            <div className="relative my-2 flex size-60 items-center justify-center">
              <span
                aria-hidden
                className="absolute inset-[-20%] animate-[spin_40s_linear_infinite] rounded-full bg-[repeating-conic-gradient(rgba(255,236,170,0.65)_0deg_7deg,transparent_7deg_18deg)] [mask-image:radial-gradient(circle,black_25%,transparent_68%)] motion-reduce:animate-none"
              />
              <span aria-hidden className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(255,244,200,0.95),rgba(255,214,90,0.35)_55%,transparent_72%)]" />
              <span className="relative animate-[rise_.8s_ease-out] motion-reduce:animate-none">
                <TreasureArt k={reward.world} size={220} label={piece.name.en} />
              </span>
            </div>

            <div className={`${parch} relative mt-6 flex w-full flex-col items-center gap-3 px-5 pt-9 pb-5`}>
              <h2 className={`absolute -top-6 left-1/2 max-w-[90%] -translate-x-1/2 truncate rounded-full border-[3px] border-[#f5c542] bg-gradient-to-b from-[#d8333a] to-crimson-dark px-6 py-1.5 font-display ${[...piece.name[lang]].length > 12 ? "text-[clamp(1.1rem,5vw,1.5rem)]" : "text-[clamp(1.5rem,7vw,2rem)]"} font-black whitespace-nowrap text-white shadow-lg [text-shadow:0_2px_0_#5a0e12]`}>
                {piece.name[lang]}
              </h2>
              <h3 className="font-display text-2xl leading-tight font-black text-crimson-dark">{m.title}</h3>
              <p className="text-lg leading-snug">{piece.desc[lang]}</p>
              <blockquote className="w-full rounded-xl border-2 border-[#e2c58a] bg-gradient-to-b from-[#fbecc8] to-[#f1d9a4] px-4 py-3 font-display text-lg leading-snug font-bold text-crimson-dark shadow-[inset_0_2px_6px_rgba(120,70,10,0.18)]">
                <ClampText lines={4}>“{m.verse}”</ClampText>
                <span className="mt-1 block text-base font-semibold text-ink">— {m.ref}</span>
              </blockquote>
              <p className="flex items-center gap-2 rounded-full border-[3px] border-[#f5c542] bg-gradient-to-b from-[#d8333a] to-crimson-dark py-1 pr-6 pl-2 font-display text-2xl font-black text-white shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
                <img src={asset("/treasures/star.webp")} alt="" width={40} height={40} className="-my-2" />+{dayXp} XP
              </p>
              {/* The last scene of the day (after the story): the treasure goes into the village. */}
              {villageBtn(redBtn)}
              <button type="button" className={secondBtn} onClick={() => router.push("/home")}>
                {t.continueJourney} <Chevron width={22} height={22} strokeWidth={3} />
              </button>
            </div>
          </div>
        </section>
      )}

      {scene === "story" && (
        <section
          role="dialog"
          aria-label={m.story.title}
          className="day-bg fixed inset-0 z-50 overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] animate-[rise_.5s_ease-out] motion-reduce:animate-none"
        >
          <div className="mx-auto flex w-full max-w-md flex-col gap-4">
            <button type="button" aria-label={t.back} className={`${roundBtn} self-start`} onClick={() => (onVideo ? setOnVideo(false) : setScene(null))}>
              <BackIcon width={24} height={24} strokeWidth={3} />
            </button>
            <Ribbon title={t.todayStory} />
            <article className={`${parch} relative mt-2 flex flex-col gap-3 overflow-hidden p-5`}>
              {/* The day's picture, once added as public/stories/<day>.webp; hidden until then. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- local art, optional */}
              <img
                src={asset(`/stories/${day}.webp`)}
                alt=""
                className="-mx-5 -mt-5 mb-1 aspect-[4/3] w-[calc(100%+2.5rem)] max-w-none object-cover"
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
              <h2 className="text-center font-display text-3xl leading-tight font-black text-crimson-dark">
                {video && onVideo ? (video.title ?? m.story.title) : m.story.title}
              </h2>
              {video && onVideo ? (
                <iframe
                  src={video.src}
                  title={video.title ?? m.story.title}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  className="h-[640px] max-h-[80dvh] w-full rounded-2xl border-0 bg-white"
                />
              ) : (
                <>
                  <Divider />
                  <p className="text-lg leading-relaxed whitespace-pre-line">{m.story.body}</p>
                </>
              )}
            </article>
            {video && !onVideo && !done("story") ? (
              <button type="button" className={redBtn} onClick={(e) => (setOnVideo(true), e.currentTarget.closest("section")?.scrollTo({ top: 0 }))}>
                {t.next} <Chevron width={22} height={22} strokeWidth={3} />
              </button>
            ) : done("story") ? (
              <>
                {/* After the task, the treasure unlock comes next; before it, back to the journey. */}
                {done("task") ? (
                  <button type="button" className={redBtn} onClick={() => setScene("unlock")}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- small local art */}
                    <img src={asset("/treasures/gold.webp")} alt="" width={32} height={32} className="-my-2" /> {t.newTreasure}
                  </button>
                ) : (
                  <button type="button" className={redBtn} onClick={() => router.push("/home")}>
                    {t.continueJourney} <Chevron width={22} height={22} strokeWidth={3} />
                  </button>
                )}
              </>
            ) : (
              <button type="button" className={redBtn} disabled={!!busy || (!!video && videoLeft > 0)} onClick={() => finish("story")}>
                {video && videoLeft > 0 ? (
                  <>
                    <LockIcon width={22} height={22} strokeWidth={3} />{" "}
                    {t.watchVideo.replace("{t}", `${Math.floor(videoLeft / 60)}:${String(videoLeft % 60).padStart(2, "0")}`)}
                  </>
                ) : (
                  <>
                    <CheckIcon width={24} height={24} strokeWidth={3} /> {t.storyDone} · +{XP.story} XP
                  </>
                )}
              </button>
            )}
            {error && <p role="alert" className="text-center font-semibold text-white">{t.error}</p>}
          </div>
        </section>
      )}
    </main>
  );
}
