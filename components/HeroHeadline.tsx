"use client";

import { useEffect, useState } from "react";

// Every phrase is something Tendly really does.
const PHRASES = ["run themselves.", "never miss a Friday.", "pay only your child.", "stop in one tap."];
const HOLD_MS = 3400;
const OUT_MS = 450;

/** One phrase, letter by letter. Words never break in the middle. */
function Letters({ text, mode }: { text: string; mode: "in" | "out" | "static" }) {
  let n = 0;
  return (
    <>
      {text.split(" ").map((word, w, words) => (
        <span key={w} className="inline-block whitespace-nowrap">
          {[...word].map((ch) => {
            const i = n++;
            return (
              <span key={i} className={`ltr ${mode === "in" ? "ltr-in" : mode === "out" ? "ltr-out" : ""}`}
                style={{ animationDelay: `${mode === "in" ? i * 28 : i * 12}ms` }}>
                {ch}
              </span>
            );
          })}
          {w < words.length - 1 && <span className="ltr">&nbsp;</span>}
        </span>
      ))}
    </>
  );
}

function Squiggle({ delay }: { delay: number }) {
  return (
    <svg viewBox="0 0 300 24" preserveAspectRatio="none" aria-hidden
      className="pointer-events-none absolute -bottom-3 left-0 -z-10 h-4 w-full sm:-bottom-4 sm:h-5">
      <path className="squiggle" pathLength={1} style={{ animationDelay: `${delay}ms` }}
        d="M3 14 C 22 4, 38 4, 55 13 S 90 22, 108 12 S 142 3, 160 12 S 195 21, 213 12 S 248 4, 266 12 S 288 18, 297 10"
        fill="none" stroke="var(--yellow)" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export function HeroHeadline() {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [moving, setMoving] = useState(false); // false until JS runs, and for reduced motion

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setMoving(true);
    let clear: ReturnType<typeof setTimeout>;
    const t = setInterval(() => {
      setI((cur) => {
        setPrev(cur);
        return (cur + 1) % PHRASES.length;
      });
      clear = setTimeout(() => setPrev(null), OUT_MS + 300);
    }, HOLD_MS);
    return () => { clearInterval(t); clearTimeout(clear); };
  }, []);

  const phrase = PHRASES[i];
  return (
    <h1 className="mx-auto mt-6 max-w-3xl text-[2.5rem] leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
      <span className="sr-only">Allowances that run themselves.</span>
      <span aria-hidden>
        {"Allowances that".split(" ").map((w, k) => (
          <span key={w} className="word-rise inline-block" style={{ animationDelay: `${k * 90}ms` }}>{w}&nbsp;</span>
        ))}
        {/* every phrase stacked in one cell: the tallest/widest sets the size, so nothing jumps */}
        <span className="inline-grid align-top [grid-template-areas:'s']">
          {PHRASES.map((p) => (
            <span key={p} className="invisible [grid-area:s]">{p}</span>
          ))}
          {prev !== null && (
            <span key={`out-${prev}`} className="relative isolate self-center justify-self-center [grid-area:s]">
              <Letters text={PHRASES[prev]} mode="out" />
            </span>
          )}
          <span key={`in-${i}`} className="relative isolate self-center justify-self-center [grid-area:s]">
            <Letters text={phrase} mode={moving && prev !== null ? "in" : "static"} />
            <Squiggle delay={moving && prev !== null ? 120 + phrase.length * 28 : 300} />
          </span>
        </span>
      </span>
    </h1>
  );
}
