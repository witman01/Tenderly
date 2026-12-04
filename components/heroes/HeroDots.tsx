"use client";

import { useEffect, useId, useRef } from "react";

// Hero G: dotted half circles rising from the agent, flowing in counter directions.
// One ring is the payment lane: a naira coin rides it from the parent to the child.

const RINGS = Array.from({ length: 17 }, (_, i) => 64 + i * 24); // base radii
const LANE = 352; // payment lane
const SPACING = 15; // base distance between dots along a ring
const NAIRA_GREEN = "#008751";

/** Half the perimeter of an ellipse (Ramanujan), so dots can be spaced evenly. */
const halfPerimeter = (a: number, b: number) => (Math.PI / 2) * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

function Person({ fill }: { fill: string }) {
  return (
    <g>
      <circle r="25" fill={fill} stroke="#0f1f17" strokeWidth="2.5" />
      <circle cy="-7" r="6.5" fill="#0f1f17" />
      <path d="M -11 13 C -11 3, 11 3, 11 13 Z" fill="#0f1f17" />
    </g>
  );
}

/**
 * kx / ky stretch the rings sideways / upward. `ui` enlarges dots, people, coin and text,
 * because the whole drawing shrinks with the screen: a phone needs them about twice as big.
 */
function Rings({ kx, ky, ui, className }: { kx: number; ky: number; ui: number; className: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const id = "pay" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const outer = RINGS[RINGS.length - 1];
  const CX = Math.round(outer * kx + 14 * ui);
  const CY = Math.round(outer * ky + 12 * ui);
  const H = Math.round(CY + 112 * ui);
  const arc = (r: number) => `M ${CX - r * kx} ${CY} A ${r * kx} ${r * ky} 0 0 1 ${CX + r * kx} ${CY}`;
  const parentX = CX - LANE * kx;
  const childX = CX + LANE * kx;
  const at = (x: number, s = ui) => `translate(${x} ${CY}) scale(${s})`;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) ref.current?.pauseAnimations();
  }, []);

  return (
    <svg ref={ref} viewBox={`0 0 ${CX * 2} ${H}`} className={`h-auto w-full ${className}`} role="img"
      aria-label="Rings of dots flow out from the Tendly agent. Along one ring, a naira coin travels from the parent to the child, on schedule.">
      {RINGS.map((r, i) => {
        const len = halfPerimeter(r * kx, r * ky);
        const step = SPACING * Math.max(1, ui * 0.75);
        const p = len / Math.round(len / step); // divides the ring evenly, so the loop is seamless
        const lane = r === LANE;
        const toChild = lane || i % 2 === 0; // counter flow: every other ring runs the other way
        const opacity = lane ? 1 : Math.max(0.16, 0.85 - i * 0.045);
        return (
          <path key={r} d={arc(r)} fill="none" stroke="var(--ink)" strokeLinecap="round"
            strokeWidth={(lane ? 7.5 : 4.6 - i * 0.12) * ui} strokeDasharray={`0 ${p}`}
            className={lane ? "dot-ring lane" : "dot-ring"}
            style={{
              "--to": `${toChild ? -p : p}px`,
              "--o": opacity,
              "--d": `${(lane ? 0.55 : 0.9 + (i % 5) * 0.28).toFixed(2)}s`,
              animationDelay: `0s, ${(i * 0.11).toFixed(2)}s`,
              opacity,
            } as React.CSSProperties} />
        );
      })}

      {/* agent core */}
      <g transform={at(CX)}>
        <circle r="70" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="3 7" className="core-spin" />
        <circle r="56" fill="var(--core)" stroke="var(--line)" strokeWidth="2" />
        <path d="M 2 -22 C 2 -32, 9 -38, 17 -39 C 17 -29, 11 -23, 2 -22 Z" fill="var(--lime)" />
        <text y="6" textAnchor="middle" fontSize="19" fontWeight="800" fill="#ffffff">tendly</text>
        <text y="26" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--lime)" letterSpacing="1.5">AGENT</text>
      </g>

      {/* parent, with a pulse each time a payment leaves */}
      <g transform={at(parentX)}>
        <circle r="25" fill="none" stroke="var(--ink)" strokeWidth="2" opacity="0">
          <animate attributeName="r" values="25;52" dur="0.9s" begin={`${id}.begin`} />
          <animate attributeName="opacity" values="0.55;0" dur="0.9s" begin={`${id}.begin`} />
        </circle>
        <Person fill="var(--lime)" />
        <text y="56" textAnchor="middle" fontSize="19" fontWeight="700" fill="var(--ink)">Parent</text>
      </g>

      {/* child: lights up when the coin lands */}
      <g transform={at(childX)}>
        <circle r="22" fill="none" stroke={NAIRA_GREEN} strokeWidth="2.5" opacity="0">
          <animate attributeName="r" values="22;60" dur="1s" begin={`${id}.end`} />
          <animate attributeName="opacity" values="0.7;0" dur="1s" begin={`${id}.end`} />
        </circle>
        <g>
          <g transform="scale(0.88)"><Person fill="var(--mint)" /></g>
          <animateTransform attributeName="transform" type="translate" values="0 0; 0 -7; 0 0" dur="0.5s" begin={`${id}.end`} />
        </g>
        <text y="56" textAnchor="middle" fontSize="19" fontWeight="700" fill="var(--ink)">Ada</text>
        <g opacity="0">
          <rect x="-66" y="-94" width="132" height="34" rx="17" fill={NAIRA_GREEN} />
          <text y="-72" textAnchor="middle" fontSize="15.5" fontWeight="800" fill="#ffffff">+₦15,000 cNGN</text>
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.8;1" dur="2s" begin={`${id}.end`} />
          <animateTransform attributeName="transform" type="translate" values="0 10; 0 0; 0 0; 0 -8" keyTimes="0;0.12;0.8;1" dur="2s" begin={`${id}.end`} />
        </g>
      </g>

      {/* the naira coin, riding the lane on schedule */}
      <g opacity="0">
        <g transform={`scale(${ui})`}>
          <circle r="32" fill={NAIRA_GREEN} opacity="0.18" />
          <circle r="22" fill={NAIRA_GREEN} stroke="#ffffff" strokeWidth="3" />
          <circle r="25" fill="none" stroke={NAIRA_GREEN} strokeWidth="1.5" />
          <text y="8" textAnchor="middle" fontSize="23" fontWeight="800" fill="#ffffff">₦</text>
        </g>
        <animateMotion id={id} path={arc(LANE)} dur="2.8s" begin={`0.8s;${id}.end+1.6s`}
          keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.5 0 0.5 1" />
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.94;1" dur="2.8s" begin={`${id}.begin`} />
      </g>

      <text x={CX} y={CY + 104 * ui} textAnchor="middle" fontSize={13 * ui} fontWeight="600" fill="var(--ink)">always on · inside your limits</text>
    </svg>
  );
}

/** `bleed` breaks out of the page container to span the full window width. */
export function HeroDots({ bleed = false }: { bleed?: boolean }) {
  return (
    <div style={bleed ? { width: "100vw", marginLeft: "calc(50% - 50vw)" } : undefined}>
      <Rings kx={1.85} ky={1.35} ui={1.25} className="hidden lg:block" />
      <Rings kx={1.5} ky={1.2} ui={1.7} className="hidden sm:block lg:hidden" />
      <Rings kx={1.12} ky={1.05} ui={2.3} className="sm:hidden" />
    </div>
  );
}
