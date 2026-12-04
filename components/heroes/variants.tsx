import { HeroDots } from "./HeroDots";
import { HeroChat } from "./HeroChat";
import { ARC, Agent, Coin, DUR, Piggy, Station, Wallet } from "./parts";

const svgProps = {
  viewBox: "0 0 700 300",
  className: "h-auto w-full overflow-visible",
  role: "img" as const,
};

/* A — Wallet → agent → piggy bank (current) */
export function HeroWallet() {
  return (
    <svg {...svgProps} aria-label="Parent wallet to Tendly agent to child's piggy bank">
      <path d={ARC} fill="none" stroke="var(--sage)" strokeWidth="2.5" className="flow" />
      <Station x={130} y={175} label="Parent"><Wallet /></Station>
      <Station x={570} y={175} label="Child"><Piggy /></Station>
      <Coin path={ARC} />
      <Agent />
    </svg>
  );
}

/* B — The first version: friendly people */
function Person({ x, y, s = 1, shirt, label }: { x: number; y: number; s?: number; shirt: string; label: string }) {
  return (
    <g>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <circle r="70" fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
        <path d="M -38 50 C -38 16, 38 16, 38 50 C 22 63, -22 63, -38 50 Z" fill={shirt} />
        <circle cy="-8" r="22" fill="#c98a5e" />
        <path d="M -22 -12 C -22 -37, 22 -37, 22 -12 C 13 -24, -13 -24, -22 -12 Z" fill="#3b2a20" />
        <circle cx="-8" cy="-6" r="2.4" fill="#3b2a20" />
        <circle cx="8" cy="-6" r="2.4" fill="#3b2a20" />
        <path d="M -7 4 Q 0 10 7 4" stroke="#3b2a20" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      </g>
      <text x={x} y={y + 70 * s + 38} textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--ink)">{label}</text>
    </g>
  );
}
export function HeroPeople() {
  return (
    <svg {...svgProps} aria-label="Parent to Tendly agent to child">
      <path d={ARC} fill="none" stroke="var(--sage)" strokeWidth="2.5" className="flow" />
      <Person x={130} y={175} shirt="var(--moss)" label="Parent" />
      <Person x={570} y={182} s={0.85} shirt="var(--lime)" label="Child" />
      <Coin path={ARC} />
      <Agent />
    </svg>
  );
}

/* C — Phone to phone: a chat message in, a balance notification out */
function Phone({ x, children }: { x: number; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} 160)`}>
      <rect x="-52" y="-92" width="104" height="184" rx="18" fill="var(--ink)" />
      <rect x="-45" y="-82" width="90" height="164" rx="12" fill="var(--surface)" />
      <rect x="-14" y="-78" width="28" height="5" rx="2.5" fill="var(--ink)" />
      {children}
    </g>
  );
}
export function HeroPhones() {
  const path = "M 185 150 C 270 40, 430 40, 515 150";
  return (
    <svg {...svgProps} aria-label="Parent types one message; child's phone shows the allowance arriving">
      <path d={path} fill="none" stroke="var(--sage)" strokeWidth="2.5" className="flow" />
      <Phone x={130}>
        <text x="0" y="-52" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--muted)">Parent</text>
        <rect x="-38" y="-38" width="76" height="46" rx="10" fill="var(--ink)" />
        <text x="0" y="-19" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--bg)">15k cNGN</text>
        <text x="0" y="-5" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--bg)">every Friday</text>
        <rect x="-38" y="18" width="62" height="28" rx="10" fill="var(--raised)" />
        <text x="-7" y="36" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--accent)">Got it ✓</text>
      </Phone>
      <Phone x={570}>
        <text x="0" y="-52" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--muted)">Ada&apos;s wallet</text>
        <text x="0" y="-12" textAnchor="middle" fontSize="12" fill="var(--muted)">Balance</text>
        <text x="0" y="12" textAnchor="middle" fontSize="19" fontWeight="800" fill="var(--ink)">45,000</text>
        <text x="0" y="28" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted)">cNGN</text>
        <g opacity="0">
          <rect x="-40" y="42" width="80" height="26" rx="13" fill="var(--lime)" />
          <text x="0" y="59" textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--ink)">+15,000</text>
          <animate attributeName="opacity" dur={DUR} repeatCount="indefinite"
            values="0;0;1;1;0" keyTimes="0;0.86;0.9;0.98;1" />
        </g>
      </Phone>
      <Coin path={path} />
      <Agent />
    </svg>
  );
}

/* D — The gate: allowed coin passes, a rule-breaking one bounces off */
export function HeroGate() {
  const ok = "M 110 170 L 590 170";
  const bad = "M 110 170 L 252 170";
  return (
    <svg {...svgProps} aria-label="Session key gate lets the allowance through and blocks anything outside the rule">
      <path d="M 110 170 H 590" stroke="var(--sage)" strokeWidth="2.5" className="flow" />
      <Station x={110} y={170} r={58} label="Parent"><g transform="scale(0.8)"><Wallet /></g></Station>
      <Station x={590} y={170} r={58} label="Child"><g transform="scale(0.8)"><Piggy /></g></Station>

      {/* gate */}
      <rect x="270" y="50" width="160" height="240" rx="22" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.5" />
      <text x="350" y="84" textAnchor="middle" fontSize="17" fontWeight="800" fill="var(--ink)">Session key</text>
      {[["≤ 15,000 / wk", 112], ["Ada only", 142], ["90 days", 250]].map(([t, y]) => (
        <g key={t as string}>
          <rect x="290" y={(y as number) - 17} width="120" height="24" rx="12" fill="var(--raised)" />
          <text x="350" y={(y as number)} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--accent)">{t}</text>
        </g>
      ))}

      <Coin path={ok} />
      <g>
        <circle r="15" fill="var(--rose)" />
        <text y="5" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">×10</text>
        <animateMotion dur={DUR} begin="1.8s" repeatCount="indefinite" path={bad}
          keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.5 0 1 1;0 0 0.5 1" />
        <animate attributeName="opacity" dur={DUR} begin="1.8s" repeatCount="indefinite" values="0;1;1;1;0" keyTimes="0;0.1;0.5;0.9;1" />
      </g>
      <g opacity="0">
        <text x="350" y="212" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--rose)">BLOCKED</text>
        <animate attributeName="opacity" dur={DUR} begin="1.8s" repeatCount="indefinite"
          values="0;0;1;1;0" keyTimes="0;0.45;0.5;0.75;1" />
      </g>
    </svg>
  );
}

/* E — Calendar & jar: every Friday a coin drops in, the jar fills up */
export function HeroJar() {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const drop = "M 400 82 C 470 82, 575 100, 575 178";
  const levels = "15;15;35;35;55;55;75;75;15";
  const times = "0;0.225;0.25;0.475;0.5;0.725;0.75;0.975;1";
  return (
    <svg {...svgProps} aria-label="Every Friday on the calendar a coin drops into the child's jar">
      {days.map((d, i) => {
        const x = 200 + i * 50, fri = i === 4;
        return (
          <g key={i}>
            <rect x={x - 21} y="40" width="42" height="42" rx="10"
              fill={fri ? "var(--lime)" : "var(--surface)"} stroke={fri ? "var(--accent)" : "var(--line)"} strokeWidth="2" />
            <text x={x} y="67" textAnchor="middle" fontSize="15" fontWeight={fri ? 800 : 600}
              fill={fri ? "var(--ink)" : "var(--muted)"}>{d}</text>
            {fri && <circle cx={x} cy="61" r="30" fill="none" stroke="var(--accent)" strokeWidth="1.5" className="ripple" />}
          </g>
        );
      })}

      {/* parent bubble */}
      <g transform="translate(40 150)">
        <rect width="190" height="66" rx="18" fill="var(--ink)" />
        <path d="M 30 66 L 24 84 L 48 66 Z" fill="var(--ink)" />
        <text x="95" y="28" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--bg)">Every Friday,</text>
        <text x="95" y="49" textAnchor="middle" fontSize="15" fontWeight="700" fill="var(--bg)">15,000 cNGN</text>
        <text x="20" y="114" fontSize="20" fontWeight="700" fill="var(--ink)">Parent</text>
      </g>

      {/* jar */}
      <g>
        <rect x="537" y="168" width="76" height="12" rx="5" fill="var(--moss)" />
        <path d="M 530 184 H 620 V 252 Q 620 268 604 268 H 546 Q 530 268 530 252 Z"
          fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.5" />
        <rect x="534" width="82" rx="4" fill="var(--lime)" opacity="0.9">
          <animate attributeName="height" dur="14.4s" repeatCount="indefinite" values={levels} keyTimes={times} />
          <animate attributeName="y" dur="14.4s" repeatCount="indefinite"
            values={levels.split(";").map((h) => 265 - +h).join(";")} keyTimes={times} />
        </rect>
        <text x="575" y="300" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--ink)">Ada&apos;s jar</text>
      </g>
      <Coin path={drop} />
    </svg>
  );
}

/* F — Reaching hands: the agent's mechanical hand meets the parent's hand */
// One outline for a right-side hand pointing left; the robot hand is the same outline mirrored.
const HAND =
  "M 700 118 L 610 127 C 575 128, 535 130, 500 136 L 402 146 C 386 148, 385 164, 400 164 " +
  "L 486 159 C 466 162, 465 182, 484 183 C 466 187, 466 204, 486 205 C 472 209, 476 225, 494 224 " +
  "C 530 222, 575 210, 610 201 L 700 206 Z";
const CURLS = "M 484 183 C 500 182, 512 181, 526 180 M 486 205 C 502 204, 514 203, 528 201";
// tucked thumb: one soft line along the palm
const THUMB = "M 598 168 C 570 166, 545 167, 528 171";

export function HeroHands() {
  const ink = { stroke: "var(--ink)", strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <svg {...svgProps} aria-label="The parent's hand and the Tendly agent's mechanical hand reach toward a coin">
      {/* concentric rings, like the sample */}
      {[60, 95, 130].map((r) => (
        <circle key={r} cx="350" cy="158" r={r} fill="none" stroke="var(--line)" strokeWidth="1.5" />
      ))}
      {[0, 1.2, 2.4].map((d) => (
        <circle key={d} cx="350" cy="158" r="50" fill="none" stroke="var(--accent)" strokeWidth="1.5"
          className="ripple" style={{ animationDelay: `${d}s` }} />
      ))}

      {/* robot hand (agent), mirrored onto the left */}
      <g>
        <animateTransform attributeName="transform" type="translate" dur={DUR} repeatCount="indefinite"
          values="0 0; 7 0; 0 0" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
        <g transform="translate(700 0) scale(-1 1)">
          <path d={HAND} fill="var(--yellow-soft)" {...ink} />
          <path d={CURLS} fill="none" {...ink} />
          <path d={THUMB} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
          {/* finger joints & knuckles */}
          <path d="M 470 139 L 472 160 M 432 143 L 434 162" fill="none" {...ink} />
          <circle cx="488" cy="148" r="4.5" fill="var(--sage)" stroke="var(--ink)" strokeWidth="2" />
          <circle cx="451" cy="151" r="3.5" fill="var(--sage)" stroke="var(--ink)" strokeWidth="2" />
          {/* panel + status light */}
          <path d="M 540 140 C 560 138, 585 137, 605 138" fill="none" stroke="var(--sage)" strokeWidth="2" />
          <circle cx="572" cy="190" r="5" fill="var(--lime)" stroke="var(--ink)" strokeWidth="2" />
          {/* mechanical forearm */}
          <path d="M 700 112 L 612 122 L 612 206 L 700 212 Z" fill="var(--moss)" {...ink} />
          <path d="M 636 120 V 208 M 660 117 V 210 M 684 115 V 211" stroke="var(--sage)" strokeWidth="2" />
        </g>
      </g>

      {/* human hand (parent), on the right */}
      <g>
        <animateTransform attributeName="transform" type="translate" dur={DUR} repeatCount="indefinite"
          values="0 0; -7 0; 0 0" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
        <path d={HAND} fill="var(--yellow)" {...ink} />
        <path d={CURLS} fill="none" {...ink} />
          <path d={THUMB} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
        <path d="M 404 151 C 399 153, 399 159, 404 160" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" />
        {/* sleeve */}
        <path d="M 700 112 L 612 122 L 612 206 L 700 212 Z" fill="var(--ink)" {...ink} />
        <path d="M 624 121 V 207" stroke="var(--moss)" strokeWidth="3" />
      </g>

      {/* the coin between the fingertips */}
      <g>
        <animateTransform attributeName="transform" type="translate" dur={DUR} repeatCount="indefinite"
          values="0 0; 0 -8; 0 0" calcMode="spline" keyTimes="0;0.5;1" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
        <circle cx="350" cy="120" r="22" fill="var(--lime)" opacity="0.35" />
        <circle cx="350" cy="120" r="15" fill="var(--lime)" stroke="var(--ink)" strokeWidth="2" />
        <text x="350" y="125.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--ink)">₦</text>
      </g>

      <text x="130" y="268" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--ink)">Tendly agent</text>
      <text x="570" y="268" textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--ink)">Parent</text>
    </svg>
  );
}

export const HERO_VARIANTS = [
  { id: "H", name: "Parent ↔ agent", note: "Chat with the agent, rule locks onchain, Ada's phone gets paid", Comp: HeroChat },
  { id: "G", name: "Dotted rings", note: "Counter-flowing dotted half circles; a coin rides the payment ring to the child", Comp: HeroDots },
  { id: "F", name: "Reaching hands", note: "Agent hand meets parent hand, like your sample", Comp: HeroHands },
  { id: "A", name: "Wallet & piggy bank", note: "Wallet → agent → piggy bank", Comp: HeroWallet },
  { id: "B", name: "Friendly people", note: "The first version, with faces", Comp: HeroPeople },
  { id: "C", name: "Phone to phone", note: "Message in, money notification out", Comp: HeroPhones },
  { id: "D", name: "The gate", note: "Shows a rule-breaking payment being blocked", Comp: HeroGate },
  { id: "E", name: "Calendar & jar", note: "Every Friday a coin drops in, the jar fills", Comp: HeroJar },
];
