"use client";

import { useEffect } from "react";
import { CHAIN_NAME } from "@/lib/config";
import { Wordmark } from "./Logo";

export type ReceiptData = {
  kind: "setup" | "payment";
  title: string;
  amount: string;
  rows: [string, string][];
  tx?: string;
  at: string;
  sample?: boolean;
};

const short = (a: string) => `${a.slice(0, 8)}…${a.slice(-6)}`;

/** A receipt that feeds out of a little 3D printer. */
export function ReceiptPrinter({ data, onClose }: { data: ReceiptData; onClose: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const lines: React.ReactNode[] = [
    <div key="brand" className="flex items-center justify-between">
      <Wordmark className="text-lg !text-ink" />
      <span className="text-[10px] font-bold tracking-widest text-moss">RECEIPT</span>
    </div>,
    <div key="t" className="pt-2 text-xs font-bold tracking-wider text-moss uppercase">{data.title}</div>,
    <div key="a" className="text-3xl font-extrabold tracking-tight">{data.amount}</div>,
    <div key="d1" className="border-t border-dashed border-sage/60" />,
    ...data.rows.map(([k, v]) => (
      <div key={k} className="flex justify-between gap-3 text-sm">
        <span className="text-moss">{k}</span>
        <span className="truncate text-right font-semibold">{v}</span>
      </div>
    )),
    <div key="d2" className="border-t border-dashed border-sage/60" />,
    <div key="m" className="flex justify-between text-[11px] text-moss">
      <span>{new Date(data.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>
      {data.tx && <span className="font-mono">{short(data.tx)}</span>}
    </div>,
    <div key="bar" className="flex h-8 items-end gap-[2px] pt-2" aria-hidden>
      {Array.from({ length: 42 }, (_, i) => (
        <span key={i} className="bg-ink" style={{ width: (i * 7) % 3 === 0 ? 3 : 1.5, height: "100%" }} />
      ))}
    </div>,
    <div key="f" className="text-center text-[10px] text-moss">{data.sample ? "sample receipt · not a real payment" : `recorded on ${CHAIN_NAME}`}</div>,
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0f1f17]/80 backdrop-blur-sm" role="dialog" aria-modal
      aria-label={`${data.title} receipt`}>
      <div className="mx-auto flex min-h-full max-w-sm flex-col items-center px-4 py-10">
        {/* printer */}
        <div className="forest relative z-10 w-full" style={{ perspective: "900px" }}>
          {/* top face */}
          <div className="mx-auto h-12 w-[92%] rounded-t-2xl border border-line"
            style={{
              transform: "rotateX(58deg)", transformOrigin: "bottom",
              background: "linear-gradient(180deg, var(--moss), var(--raised))",
            }} />
          {/* front face */}
          <div className="relative -mt-px rounded-2xl border border-line px-5 pt-4 pb-6 shadow-2xl shadow-black/50"
            style={{ background: "linear-gradient(180deg, var(--raised), var(--surface))" }}>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-[0.25em] text-sage">TENDLY · PRINT</span>
              <span className="led h-2.5 w-2.5 rounded-full bg-lime shadow-[0_0_10px_var(--lime)]" />
            </div>
            {/* window with moving extruder */}
            <div className="relative mt-3 h-16 overflow-hidden rounded-xl border border-line bg-bg">
              <div className="absolute top-4 right-3 left-3 h-1 rounded bg-line" />
              <div className="printer-head absolute top-2 left-1/2 -ml-5 flex w-10 flex-col items-center">
                <div className="h-6 w-10 rounded-md border border-sage bg-raised" />
                <div className="h-3 w-2 bg-sage" />
                <div className="h-1.5 w-1.5 rounded-full bg-lime shadow-[0_0_12px_4px_rgba(214,227,111,0.6)]" />
              </div>
              <div className="absolute right-6 bottom-1.5 left-6 h-1 rounded bg-lime/30" />
            </div>
            {/* output slot */}
            <div className="absolute right-6 -bottom-1 left-6 h-2 rounded-full bg-black/80" />
          </div>
        </div>

        {/* paper */}
        <div className="-mt-0.5 w-[82%] overflow-hidden">
          <div className="paper-feed light relative">
            <div className="space-y-2.5 px-5 pt-5 pb-4 text-ink" style={{ background: "#eceee2" }}>
              {lines.map((l, i) => (
                <div key={i} className="print-line" style={{ animationDelay: `${0.5 + i * 0.2}s` }}>{l}</div>
              ))}
              <div className="stamp pointer-events-none absolute right-4 bottom-10 flex h-20 w-20 items-center justify-center rounded-full border-4 border-moss text-center text-xs leading-tight font-extrabold text-moss">
                {data.kind === "setup" ? <>KEY<br />ACTIVE</> : <>PAID<br />✓</>}
              </div>
            </div>
            <svg viewBox="0 0 100 6" preserveAspectRatio="none" className="block h-3 w-full" aria-hidden>
              <path d={"M0 0 " + Array.from({ length: 20 }, (_, i) => `L${i * 5 + 2.5} 6 L${i * 5 + 5} 0`).join(" ") + " Z"}
                fill="#eceee2" />
            </svg>
          </div>
        </div>

        <div className="pop-in mt-8 flex gap-3" style={{ animationDelay: "3.9s" }}>
          <button onClick={onClose} className="btn-primary">Done</button>
          <button onClick={() => window.print()} className="btn-ghost">Print</button>
        </div>
      </div>
    </div>
  );
}
