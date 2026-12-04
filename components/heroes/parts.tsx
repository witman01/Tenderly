// Shared pieces for the hero diagram variants. All variants use viewBox 0 0 700 300.

export const DUR = "3.6s";
export const ARC = "M 130 175 C 270 50, 430 50, 570 175";

export function Coin({ path, begin = "0s", dur = DUR, color = "var(--lime)", label = "₦" }: {
  path: string; begin?: string; dur?: string; color?: string; label?: string;
}) {
  return (
    <g>
      <circle r="15" fill={color} />
      <text y="5.5" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--ink)">{label}</text>
      <animateMotion dur={dur} begin={begin} repeatCount="indefinite" path={path}
        keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.55 1" />
    </g>
  );
}

export function Sprout({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x - 32 * s} ${y - 33 * s}) scale(${s})`}>
      <rect x="26.5" y="28" width="11" height="26" rx="5.5" fill="var(--ink)" />
      <path d="M33 30 C 33 20, 39 13, 47 12 C 47 22, 41 29, 33 30 Z" fill="var(--leaf)" />
      <path d="M31 30 C 31 21, 25 15, 17 15 C 17 23, 23 29, 31 30 Z" fill="var(--sage)" />
    </g>
  );
}

export function Agent({ x = 350, y = 80, label = true }: { x?: number; y?: number; label?: boolean }) {
  return (
    <g>
      {[0, 1.2, 2.4].map((d) => (
        <circle key={d} cx={x} cy={y} r="62" fill="none" stroke="var(--accent)" strokeWidth="1.5"
          className="ripple" style={{ animationDelay: `${d}s` }} />
      ))}
      <circle cx={x} cy={y} r="42" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2.5" />
      <Sprout x={x} y={y} s={0.82} />
      {label && <text x={x} y={y + 80} textAnchor="middle" fontSize="20" fontWeight="700" fill="var(--ink)">Tendly agent</text>}
    </g>
  );
}

export function Station({ x, y, label, r = 70, children }: {
  x: number; y: number; label: string; r?: number; children: React.ReactNode;
}) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="var(--surface)" stroke="var(--line)" strokeWidth="2" />
      <g transform={`translate(${x} ${y + 4})`}>{children}</g>
      <text x={x} y={y + r + 38} textAnchor="middle" fontSize="22" fontWeight="700" fill="var(--ink)">{label}</text>
    </g>
  );
}

export function Wallet() {
  return (
    <g>
      <rect x="-34" y="-22" width="68" height="48" rx="10" fill="var(--moss)" stroke="var(--ink)" strokeWidth="2.5" />
      <path d="M -34 -8 H 34" stroke="var(--ink)" strokeWidth="2.5" />
      <rect x="10" y="-2" width="28" height="18" rx="6" fill="var(--raised)" stroke="var(--ink)" strokeWidth="2.5" />
      <circle cx="22" cy="7" r="3.5" fill="var(--lime)" />
      <circle cx="30" cy="-28" r="13" fill="var(--lime)" />
      <path d="M 24 -28 l 4 4 l 8 -8" stroke="var(--ink)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function Piggy() {
  return (
    <g>
      <rect x="-6" y="-40" width="12" height="5" rx="2.5" fill="var(--ink)" />
      <ellipse cx="0" cy="0" rx="36" ry="27" fill="var(--moss)" stroke="var(--ink)" strokeWidth="2.5" />
      <path d="M -16 -22 L -10 -38 L 0 -26" fill="var(--moss)" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
      <rect x="30" y="-8" width="14" height="16" rx="6" fill="var(--raised)" stroke="var(--ink)" strokeWidth="2.5" />
      <circle cx="35" cy="0" r="1.8" fill="var(--ink)" />
      <circle cx="39" cy="0" r="1.8" fill="var(--ink)" />
      <circle cx="16" cy="-8" r="3" fill="var(--ink)" />
      <path d="M -10 -18 H 8" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
      <rect x="-24" y="20" width="10" height="14" rx="4" fill="var(--moss)" stroke="var(--ink)" strokeWidth="2.5" />
      <rect x="10" y="20" width="10" height="14" rx="4" fill="var(--moss)" stroke="var(--ink)" strokeWidth="2.5" />
      <path d="M -36 -2 C -46 -6, -46 6, -40 6" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </g>
  );
}
