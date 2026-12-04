// System diagram: who does what, and where the limits live.
// Desktop: snake-shaped SVG. Mobile: vertical list with connectors.
type Box = { x: number; y: number; n: string; title: string; lines: string[]; tag?: string; strong?: boolean };

const W = 250, H = 124;
const boxes: Box[] = [
  { x: 20, y: 30, n: "1", title: "Parent", lines: ["Opens a passkey wallet", "Confirms they're 18+"], tag: "Self optional" },
  { x: 325, y: 30, n: "2", title: "One instruction", lines: ["“Send 15,000 cNGN", "every Friday to Ada”"] },
  { x: 630, y: 30, n: "3", title: "Tendly agent", lines: ["Parses & confirms rule", "Runs the schedule"], tag: "always on" },
  { x: 630, y: 300, n: "4", title: "Limits", lines: ["Altana key: may only call pay()", "Contract: Ada, 15,000 a week"], tag: "onchain", strong: true },
  { x: 325, y: 300, n: "5", title: "Pays on Celo", lines: ["Self badge re-checked", "Fees paid in stablecoin"] },
  { x: 20, y: 300, n: "6", title: "Child's wallet", lines: ["Receives on time,", "every time"] },
];

function Node({ b }: { b: Box }) {
  const tagW = b.tag ? b.tag.length * 6.6 + 18 : 0;
  return (
    <g transform={`translate(${b.x} ${b.y})`}>
      <rect width={W} height={H} rx="18" fill={b.strong ? "var(--raised)" : "var(--surface)"}
        stroke={b.strong ? "var(--accent)" : "var(--line)"} strokeWidth={b.strong ? 2 : 1.5} />
      <circle cx="30" cy="32" r="14" fill={b.strong ? "var(--lime)" : "var(--moss)"} />
      <text x="30" y="37" textAnchor="middle" fontSize="13" fontWeight="800"
        fill="var(--ink)">{b.n}</text>
      <text x="54" y="38" fontSize="16" fontWeight="700" fill="var(--ink)">{b.title}</text>
      {b.lines.map((l, i) => (
        <text key={i} x="22" y={74 + i * 21} fontSize="13.5" fill="var(--muted)">{l}</text>
      ))}
      {b.tag && (
        <g transform={`translate(${W - 14 - tagW} 20)`}>
          <rect width={tagW} height="24" rx="12" fill="var(--raised)" stroke="var(--line)" />
          <text x={tagW / 2} y="16" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--accent)">{b.tag}</text>
        </g>
      )}
    </g>
  );
}

function Desktop() {
  return (
    <svg viewBox="0 0 900 450" className="hidden h-auto w-full md:block" role="img"
      aria-label="Flow: parent confirms they are an adult, optionally with a Self proof, gives one instruction, the agent's Altana session key may only trigger the rule stored in the Tendly contract, and payments reach the child's wallet on Celo. The parent can revoke at any time.">
      <defs>
        <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--accent)" />
        </marker>
        <marker id="arr-rose" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 L10 5 L0 10 z" fill="var(--rose)" />
        </marker>
      </defs>

      <g stroke="var(--accent)" strokeWidth="2.5" fill="none" markerEnd="url(#arr)" opacity="0.85">
        <path d="M270 92 H322" className="flow" />
        <path d="M575 92 H627" className="flow" />
        <path d="M755 154 V297" className="flow" />
        <path d="M630 362 H578" className="flow" />
        <path d="M325 362 H273" className="flow" />
      </g>
      <text x="767" y="232" fontSize="12" fill="var(--muted)">bound by</text>

      <path d="M110 154 V228 H690 V297" fill="none" stroke="var(--rose)" strokeWidth="2"
        strokeDasharray="5 6" markerEnd="url(#arr-rose)" />
      <rect x="320" y="214" width="200" height="28" rx="14" fill="var(--surface)" stroke="var(--rose)" />
      <text x="420" y="233" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--rose)">
        Parent can stop it in 1 tx
      </text>

      {boxes.map((b) => <Node key={b.n} b={b} />)}
    </svg>
  );
}

function Mobile() {
  const ordered = [...boxes].sort((a, b) => +a.n - +b.n);
  return (
    <ol className="md:hidden">
      {ordered.map((b, i) => (
        <li key={b.n} className="relative pb-4 pl-12 last:pb-0">
          {i < ordered.length - 1 && <span className="absolute top-9 bottom-0 left-[15px] w-0.5 bg-accent/40" />}
          <span className={`absolute top-3 left-0 flex h-8 w-8 items-center justify-center rounded-full text-sm font-extrabold ${
            b.strong ? "bg-lime text-ink" : "bg-raised text-ink"}`}>{b.n}</span>
          <div className={`rounded-2xl border p-4 ${b.strong ? "border-accent bg-raised" : "border-line bg-surface"}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold">{b.title}</span>
              {b.tag && <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-bold text-accent">{b.tag}</span>}
            </div>
            <p className="mt-1 text-sm text-muted">{b.lines.join(" · ").replace("“Send 15,000 cNGN · every", "“Send 15,000 cNGN every")}</p>
          </div>
        </li>
      ))}
      <li className="mt-4 rounded-2xl border border-dashed border-rose/60 p-3 text-center text-sm font-semibold text-rose">
        Parent can stop it in 1 transaction, any time
      </li>
    </ol>
  );
}

export function FlowDiagram() {
  return (
    <div className="rounded-3xl border border-line bg-bg/60 p-4 sm:p-6">
      <Desktop />
      <Mobile />
    </div>
  );
}
