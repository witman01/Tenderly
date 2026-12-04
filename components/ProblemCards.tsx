// The three problems, each with a small picture of what goes wrong.

function Forgotten() {
  // December: Friday 1 paid, Friday 2 paid late on Sunday, Fridays 3 and 4 missed.
  const cell = (week: number, day: number) => {
    const friday = day === 4;
    if (week === 0 && friday) return { c: "bg-naira text-white", t: "₦" };
    if (week === 1 && friday) return { c: "border border-dashed border-line text-sage", t: "" };
    if (week === 1 && day === 6) return { c: "bg-lime text-ink", t: "₦", late: true };
    if (week >= 2 && friday) return { c: "border border-dashed border-rose bg-rose/10 text-rose nudge", t: "✕" };
    return { c: "bg-raised/70", t: "" };
  };
  return (
    <div className="flex items-center gap-2.5">
      <div className="rounded-2xl border border-line bg-bg p-3 shadow-[0_8px_24px_-14px_rgba(15,31,23,0.35)]">
        <div className="mb-2 flex items-center justify-between text-[10px] font-bold">
          <span>December</span>
          <span className="rounded-full bg-rose/10 px-1.5 py-0.5 text-rose">2 missed</span>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className={`text-center text-[9px] font-bold ${i === 4 ? "text-ink" : "text-sage"}`}>{d}</span>
          ))}
          {Array.from({ length: 4 }, (_, w) => Array.from({ length: 7 }, (_, d) => {
            const x = cell(w, d);
            return (
              <span key={`${w}${d}`} className={`relative flex h-[18px] w-[18px] items-center justify-center rounded-md text-[9px] font-extrabold ${x.c}`}>
                {x.t}
                {x.late && <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#0f1f17] px-1 text-[7px] leading-3 ring-1 ring-line text-white">late</span>}
              </span>
            );
          }))}
        </div>
      </div>
      {/* the reminder that keeps getting snoozed */}
      <div className="bob -mt-16 w-32 shrink-0 rounded-xl border border-line bg-bg p-2 shadow-[0_10px_24px_-12px_rgba(15,31,23,0.45)]">
        <div className="flex items-center gap-1.5 text-[10px] font-bold">
          <span aria-hidden>⏰</span> Reminder
          <span className="ml-auto rounded-full bg-rose px-1.5 text-[9px] text-white">3</span>
        </div>
        <div className="mt-0.5 text-[10px] leading-tight">Send Ada&apos;s allowance</div>
        <div className="mt-1 text-[9px] font-semibold text-rose">Snoozed · Snoozed · Snoozed</div>
      </div>
    </div>
  );
}

function NoLimits() {
  // one wallet, money free to go anywhere
  const ends = [[150, 22], [168, 58], [150, 94], [120, 112], [120, 4]];
  return (
    <svg viewBox="0 0 200 116" className="mx-auto h-28 w-auto" aria-hidden>
      {ends.map(([x, y], i) => (
        <g key={i}>
          <path d={`M52 58 C 90 58, 90 ${y + 6}, ${x} ${y + 6}`} fill="none" stroke="var(--ink)" strokeWidth="1.6" strokeDasharray="4 4" className="flow" />
          <circle cx={x + 8} cy={y + 6} r="7" fill="var(--bg)" stroke="var(--ink)" strokeWidth="1.6" />
          <text x={x + 8} y={y + 9.5} textAnchor="middle" fontSize="9" fontWeight="800" fill="var(--ink)">?</text>
        </g>
      ))}
      <rect x="14" y="40" width="40" height="36" rx="9" fill="var(--naira)" stroke="var(--ink)" strokeWidth="1.6" />
      <text x="34" y="63" textAnchor="middle" fontSize="14" fontWeight="800" fill="#ffffff">₦</text>
    </svg>
  );
}

function Irregular() {
  // amounts jumping around week to week
  const bars = [70, 25, 95, 0, 45, 80, 15];
  return (
    <div className="flex h-24 items-end justify-center gap-2.5">
      {bars.map((h, i) => (
        <div key={i} className="flex h-full flex-col items-center justify-end gap-1">
          {h === 0
            ? <span className="mb-1 text-xs font-bold text-rose">0</span>
            : <div className="w-5 rounded-t-md bg-ink" style={{ height: `${h}%` }} />}
          <span className="text-[10px] font-semibold">W{i + 1}</span>
        </div>
      ))}
    </div>
  );
}

const PROBLEMS = [
  { title: "Parents forget", body: "Busy weeks mean late or missed allowances. The habit breaks before it forms.", Pic: Forgotten },
  { title: "No limits once it leaves", body: "A normal transfer has no cap and no rule about where the money can go.", Pic: NoLimits },
  { title: "Kids get mixed signals", body: "Irregular amounts on irregular days make it hard to learn to plan.", Pic: Irregular },
];

export function ProblemCards() {
  return (
    <div className="mt-10 grid gap-5 md:grid-cols-3">
      {PROBLEMS.map(({ title, body, Pic }) => (
        <div key={title} className="group overflow-hidden rounded-3xl border border-line bg-bg transition hover:-translate-y-1 hover:shadow-[0_12px_30px_-12px_rgba(15,31,23,0.25)]">
          <div className="flex h-48 items-center justify-center overflow-hidden border-b border-line bg-[radial-gradient(var(--line)_1px,transparent_1px)] bg-[size:14px_14px] px-6">
            <Pic />
          </div>
          <div className="p-6">
            <h3 className="text-lg font-bold">{title}</h3>
            <p className="mt-2 leading-relaxed text-muted">{body}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
