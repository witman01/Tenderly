"use client";

import { useEffect, useState } from "react";

const SENTENCE = "“15,000 cNGN every Friday”";
const GUARANTEES = ["fixed amount", "child only", "end date"];
const TYPE_MS = 55;
const LOOP_MS = 9000;

/** Types the parent's sentence, then ticks off what the chain guarantees. Loops. */
export function HeroCaption() {
  const [t, setT] = useState(SENTENCE.length + 40); // first paint: everything shown (no flash for SSR / no-JS)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      if (now - start > LOOP_MS) start = now;
      setT(Math.floor((now - start) / TYPE_MS));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const typed = Math.min(t, SENTENCE.length);
  const done = t >= SENTENCE.length;
  // after typing: one guarantee every ~8 ticks, then "enforced onchain"
  const shown = done ? Math.min(GUARANTEES.length + 1, Math.floor((t - SENTENCE.length) / 8)) : 0;

  return (
    <div className="mt-2 flex flex-col items-center gap-3" aria-label={`${SENTENCE}: ${GUARANTEES.join(", ")}, enforced onchain`}>
      <span className="inline-flex items-center gap-2.5 rounded-full border border-line bg-raised py-1.5 pr-5 pl-1.5 text-sm font-semibold sm:text-base">
        <span aria-hidden className={`flex h-7 w-7 items-center justify-center rounded-full bg-[#008751] text-sm font-extrabold text-white transition-transform duration-500 ${
          done ? "scale-100 rotate-0" : "scale-75 -rotate-180"}`}>₦</span>
        <span aria-hidden className="relative">
          {/* invisible full text keeps the pill from resizing while typing */}
          <span className="invisible">{SENTENCE}</span>
          <span className="absolute inset-0 text-left whitespace-nowrap">
            {SENTENCE.slice(0, typed)}
            <span className={`ml-px inline-block h-[1.05em] w-[2px] translate-y-[2px] bg-ink ${done ? "caret-blink" : ""}`} />
          </span>
        </span>
      </span>

      <div aria-hidden className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm">
        {GUARANTEES.map((g, i) => (
          <span key={g} className={`inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 font-medium transition-all duration-300 ${
            shown > i ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"}`}>
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5">
              <circle cx="8" cy="8" r="8" fill="var(--lime)" />
              <path d="M4.5 8.2 7 10.5l4.5-5" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                pathLength={1} strokeDasharray="1" strokeDashoffset={shown > i ? 0 : 1} style={{ transition: "stroke-dashoffset .4s .15s" }} />
            </svg>
            {g}
          </span>
        ))}
        <span className={`font-semibold transition-opacity duration-500 ${shown > GUARANTEES.length ? "opacity-100" : "opacity-0"}`}>
          enforced onchain
        </span>
      </div>
    </div>
  );
}
