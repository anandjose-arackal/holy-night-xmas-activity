"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { OrgName } from "@/components/Splash";
import { Brand, Divider, EyeIcon, LockIcon, MailIcon } from "@/components/day";
import { LangToggle } from "@/components/LangToggle";
import { supabase } from "@/lib/data";
import { phoneEmail, readId } from "@/lib/loginId";
import { useT } from "@/lib/i18n";
import { field, parch, redBtn } from "@/lib/ui";

type Status = "idle" | "busy" | "confirm" | "reset" | "bad" | "badId" | "taken" | "phoneReset" | "error";

export default function SignIn() {
  const { t } = useT();
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [reason, setReason] = useState(""); // the server's own words, shown small under "Something went wrong"
  const oops = (e: { message?: string }) => {
    setReason(e.message ?? "");
    setStatus("error");
  };

  useEffect(() => {
    supabase?.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/home");
    });
    // A device that has never picked a child is most likely a new family: open on "create account".
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
      if (!localStorage.getItem("child")) setMode("signup");
    } catch {}
  }, [router]);

  async function submit(form: FormData) {
    const id = readId(String(form.get("login")));
    const password = String(form.get("password"));
    if (!id) return setStatus("badId");
    setStatus("busy");
    if (mode === "signin") {
      // A phone number signs in as its hidden email (lib/loginId.ts).
      const email = "phone" in id ? phoneEmail(id.phone) : id.email;
      const { error } = await supabase!.auth.signInWithPassword({ email, password });
      if (!error) return router.replace("/home");
      return error.status === 400 ? setStatus("bad") : oops(error);
    }
    if ("phone" in id) {
      // Created already confirmed on the server (the hidden email has no inbox), then signed in here.
      const res = await fetch("/api/phone-signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone: id.phone, password }) });
      if (res.status === 409) return setStatus("taken");
      if (!res.ok) return oops(await res.json().then((j) => ({ message: j.error }), () => ({ message: String(res.status) })));
      const { error } = await supabase!.auth.signInWithPassword({ email: phoneEmail(id.phone), password });
      if (error) return oops(error);
      return router.replace("/home");
    }
    const { data, error } = await supabase!.auth.signUp({ email: id.email, password, options: { emailRedirectTo: `${location.origin}/home` } });
    if (error) return oops(error);
    if (data.session) return router.replace("/home"); // email confirmation is switched off
    setStatus("confirm");
  }

  async function forgot(form: HTMLFormElement) {
    const id = readId((form.elements.namedItem("login") as HTMLInputElement).value);
    if (!id) return setStatus("badId");
    setStatus("busy");
    if ("phone" in id) return setStatus("phoneReset"); // no inbox and no SMS: a phone account cannot reset by itself
    const { error } = await supabase!.auth.resetPasswordForEmail(id.email, { redirectTo: `${location.origin}/reset` });
    if (error) return oops(error);
    setStatus("reset");
  }


  const message = { confirm: t.confirmSent, reset: t.resetSent, bad: t.badLogin, badId: t.badId, taken: t.phoneTaken, phoneReset: t.phoneReset, error: t.error }[status as string];

  return (
    <main className="day-bg relative flex min-h-dvh flex-col items-center gap-6 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-md justify-end">
        <LangToggle />
      </div>

      <div className="mt-2 sm:mt-6">
        <Brand tag={t.journeyTag} />
        <div className="mt-3">
          <OrgName />
        </div>
      </div>

      <section className={`${parch} mt-auto flex w-full max-w-md flex-col gap-4 p-6 animate-[rise_.7s_ease-out] motion-reduce:animate-none`}>
        <h2 className="text-center font-display text-3xl font-black text-crimson-dark">
          {!supabase ? t.beginJourney : mode === "signin" ? t.welcomeBack : t.beginJourney}
        </h2>
        <Divider />

        {!supabase ? (
          <>
            <p className="text-center text-ink-soft">{t.demoNote}</p>
            <Link href="/home" className={redBtn}>
              {t.demoStart}
            </Link>
          </>
        ) : (
          <form action={submit} className="flex flex-col gap-3">
            {mode === "signup" && (
              // Returning families on a new or cleared device land here (see the localStorage check above).
              <div role="note" className="flex flex-col gap-2 rounded-2xl border-[3px] border-[#f5c542] bg-gradient-to-b from-[#fff6d8] to-[#f3dfae] p-4 shadow-[0_3px_0_#c99a3b]">
                <p className="flex items-center gap-2 font-display text-xl font-black text-crimson-dark">
                  <span aria-hidden>🔑</span>
                  {t.haveAccountTitle}
                </p>
                <p className="text-sm leading-relaxed text-ink">{t.haveAccountBody}</p>
                <button
                  type="button"
                  className="min-h-11 rounded-full border-[3px] border-rim bg-[#fffaf0] px-4 font-display text-lg font-bold text-crimson-dark transition active:translate-y-0.5"
                  onClick={() => {
                    setMode("signin");
                    setStatus("idle");
                  }}
                >
                  {t.haveAccountBtn}
                </button>
              </div>
            )}
            <label className={field}>
              <MailIcon className="shrink-0 text-ink-soft" />
              <span className="sr-only">{t.emailOrPhone}</span>
              <input name="login" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder={t.emailOrPhone} className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-soft/70" />
            </label>
            <label className={field}>
              <LockIcon className="shrink-0 text-ink-soft" />
              <span className="sr-only">{t.password}</span>
              <input
                type={show ? "text" : "password"}
                name="password"
                required
                minLength={8}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                // Shown as text, a phone keyboard would autocorrect it and could swallow characters such as "@".
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={t.password}
                className="min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-soft/70"
              />
              <button type="button" className="-mr-2 flex size-11 items-center justify-center text-ink-soft" aria-label={show ? t.hidePassword : t.showPassword} aria-pressed={show} onClick={() => setShow((v) => !v)}>
                <EyeIcon off={!show} />
              </button>
            </label>

            {mode === "signup" && (
              <>
                <p className="-mt-1 px-2 text-sm text-ink-soft">{t.passwordRule}</p>
                <p className="-mt-1 px-2 text-sm font-semibold text-crimson-dark">{t.phoneNote}</p>
              </>
            )}

            <button className={redBtn} disabled={status === "busy"}>
              {mode === "signin" ? t.signIn : t.createAccount}
            </button>

            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                className="min-h-11 font-display text-xl font-bold text-crimson-dark underline underline-offset-4"
                onClick={() => {
                  setMode((m) => (m === "signin" ? "signup" : "signin"));
                  setStatus("idle");
                }}
              >
                {mode === "signin" ? t.createAccount : t.haveAccount}
              </button>
              {mode === "signin" && (
                <button type="button" className="min-h-11 text-sm text-ink-soft underline" onClick={(e) => forgot(e.currentTarget.form!)}>
                  {t.forgot}
                </button>
              )}
            </div>

            <p role="status" className="text-center text-sm font-semibold text-crimson-dark empty:hidden">
              {message}
              {status === "error" && reason && <span className="mt-1 block text-xs font-normal break-words text-ink-soft">{reason}</span>}
            </p>
          </form>
        )}
      </section>
    </main>
  );
}
