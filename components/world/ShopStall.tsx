import type { CSSProperties, ReactNode } from "react";

// Christmas market stall drawn in CSS only (no images): striped awning, fairy lights, hanging wooden sign, plank walls.

/** Red and white stripes with one scallop hanging under each stripe; `w` is one stripe in rem. */
const awningStyle = (w: number): CSSProperties => ({
  background: `linear-gradient(transparent 55%, rgba(60,10,10,0.18)), repeating-linear-gradient(90deg, #c62832 0 ${w}rem, #fff8ee ${w}rem ${w * 2}rem)`,
  mask: `linear-gradient(#000 0 0) left top / 100% calc(100% - ${w / 2 - 0.05}rem) no-repeat, radial-gradient(circle ${w / 2}rem at 50% 0, #000 98%, transparent) left bottom / ${w}rem ${w / 2}rem repeat-x`,
});
const awning = awningStyle(2.5);
const tabAwning = awningStyle(1.125);
export const woodStyle: CSSProperties = {
  background: "repeating-linear-gradient(90deg, rgba(0,0,0,0.13) 0 2px, transparent 2px 3.2rem), linear-gradient(#8a5530, #66391b)",
};
const plank: CSSProperties = { background: "linear-gradient(#b5773f, #7a4520 70%, #5a3013)" };

/** Stall with awning and sign; `children` go on the wooden back wall. `action` sits on the awning (the close button). */
export function Stall({ title, action, className = "", bodyClassName = "", children }: { title: string; action?: ReactNode; className?: string; bodyClassName?: string; children: ReactNode }) {
  return (
    <div className={`pointer-events-auto mx-auto flex w-full max-w-md flex-col drop-shadow-[0_-6px_18px_rgba(0,0,0,0.35)] ${className}`}>
      <div className="relative h-16 shrink-0">
        <div aria-hidden className="absolute inset-x-1 top-0 z-10 h-3.5 rounded-full bg-gradient-to-b from-white to-[#dfe9f5] shadow" />
        <div aria-hidden className="absolute inset-x-0 top-2 h-14 rounded-t-2xl" style={awning} />
        <div aria-hidden className="absolute inset-x-3 bottom-0 flex justify-between">
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className="size-2 rounded-full bg-[#ffd56b] shadow-[0_0_6px_2px_rgba(255,213,107,0.75)] motion-safe:animate-[fairy_1.8s_ease-in-out_infinite]"
              style={{ animationDelay: `${(i % 3) * 0.6}s` }}
            />
          ))}
        </div>
        {action && <div className="absolute top-3 right-2 z-20">{action}</div>}
      </div>
      <div className={`flex min-h-0 flex-col gap-3 border-x-4 border-[#4e2a10] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${bodyClassName}`} style={woodStyle}>
        <div className="relative mx-auto mt-1 max-w-full shrink-0">
          <span aria-hidden className="absolute -top-3 left-6 h-4 w-0.5 bg-[#c9a36a]" />
          <span aria-hidden className="absolute -top-3 right-6 h-4 w-0.5 bg-[#c9a36a]" />
          <h2 className="rounded-xl border-[3px] border-[#5a3416] bg-gradient-to-b from-[#f0c77e] to-[#c98c45] px-4 py-1 text-center font-display text-2xl font-black text-balance text-[#4e220a] shadow-[0_3px_0_#4e2a10] [text-shadow:0_1px_0_#f8dfae]">
            <span aria-hidden>🌲 </span>
            {title}
            <span aria-hidden> 🌲</span>
          </h2>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Small stall on the right edge that opens the shop, so the tree stays in view. */
export function StallTab({ label, ariaLabel, onClick }: { label: string; ariaLabel: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      onClick={onClick}
      className="pointer-events-auto absolute top-1/2 right-0 flex w-18 -translate-y-1/2 flex-col items-center overflow-hidden rounded-l-2xl border-y-[3px] border-l-[3px] border-[#4e2a10] pb-2 shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition active:scale-95"
      style={woodStyle}
    >
      <span aria-hidden className="h-5 w-full" style={tabAwning} />
      <span aria-hidden className="text-3xl drop-shadow">🎁</span>
      <span className="mt-0.5 px-1 text-center font-display text-sm leading-tight font-bold text-[#ffe6a8] [text-shadow:0_1px_0_#3a1d08]">{label}</span>
    </button>
  );
}

/** Shelf label: a cream tag with an icon, between two pine sprigs. */
export function ShelfLabel({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <h3 className="mx-auto flex items-center gap-2 text-center">
      <span aria-hidden className="text-lg">🌿</span>
      <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#f5c542] bg-gradient-to-b from-[#fffaf0] to-[#f3dfae] px-4 py-1 font-display font-bold text-balance text-crimson-dark shadow-[0_2px_0_#c99a3b]">
        <span aria-hidden>{icon}</span>
        {children}
      </span>
      <span aria-hidden className="-scale-x-100 text-lg">🌿</span>
    </h3>
  );
}

/** Wooden plank the cards stand on. */
export function Plank() {
  return <div aria-hidden className="-mx-1 -mt-1.5 h-3.5 rounded-md shadow-[0_5px_8px_rgba(0,0,0,0.35)]" style={plank} />;
}
