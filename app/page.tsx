import Link from "next/link";
import { Nav } from "@/components/Nav";
import { HeroDiagram } from "@/components/HeroDiagram";
import { FlowDiagram } from "@/components/FlowDiagram";
import { Wordmark } from "@/components/Logo";
import { BuiltWith } from "@/components/BuiltWith";
import { ProblemCards } from "@/components/ProblemCards";
import { HeroHeadline } from "@/components/HeroHeadline";

const steps = [
  { t: "Confirm you're an adult", d: "Open a passkey wallet and confirm you're 18+. Add a Self badge if you want proof onchain." },
  { t: "Say it in plain words", d: "“Send 15,000 cNGN every Friday to Ada.” Tendly reads it back to confirm." },
  { t: "Approve it once", d: "Your rule goes onchain: Ada, 15,000, Fridays. The agent gets a key that can only trigger that rule." },
  { t: "Forget about it", d: "The agent pays on schedule. You see every payment and can stop it any time." },
];

const guards = [
  { k: "Spend cap", v: "15,000 / week", d: "The contract pays the exact amount you set, once per period. The agent can't change it." },
  { k: "Recipient", v: "Child only", d: "The child's address is fixed in the contract. The agent's key can't send money anywhere else." },
  { k: "Expiry", v: "90 days", d: "The permission ends by itself. Renew it when you want to keep going." },
  { k: "Stop", v: "1 transaction", d: "Change your mind? One transaction ends every future payment. Your wallet was never handed over." },
];

const compare = [
  ["Runs without you", "No", "Sometimes", "Yes"],
  ["Hard cap enforced onchain", "No", "Rarely", "Yes"],
  ["Pays only your child", "No", "No", "Yes"],
  ["Proof of a real adult", "No", "No", "Optional · Self"],
  ["You keep custody", "Yes", "Often no", "Yes"],
  ["Local stablecoins", "Varies", "Varies", "cNGN, cKES…"],
];

function Fridays() {
  return (
    <div className="grid grid-cols-7 gap-1.5">
      {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
        <div key={i} className="pb-1 text-center text-xs font-semibold text-muted">{d}</div>
      ))}
      {Array.from({ length: 28 }, (_, i) => {
        const friday = i % 7 === 5;
        return (
          <div key={i}
            className={`flex aspect-square items-center justify-center rounded-lg text-xs ${
              friday ? "bg-lime font-extrabold text-ink" : "bg-bg text-sage"}`}>
            {friday ? "₦" : i + 1}
          </div>
        );
      })}
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        {/* HERO */}
        <section className="glow">
          <div className="mx-auto max-w-6xl px-4 pt-12 pb-8 text-center sm:px-6 sm:pt-20">
            <HeroHeadline />
            <p className="mx-auto mt-8 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Tell Tendly once: “15,000 cNGN every Friday to my child.” The agent pays on time, every time,
              under limits the chain enforces. You keep your wallet. You can stop it in one tap.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/app" className="btn-primary">Set up an allowance</Link>
              <a href="#how" className="btn-ghost">See how it works</a>
            </div>
            <div className="mx-auto mt-10 max-w-5xl">
              <HeroDiagram />
            </div>
            <BuiltWith />
          </div>
        </section>

        {/* PROBLEM */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow">The problem</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            Allowances are a weekly chore, and chores get skipped.
          </h2>
          <ProblemCards />
        </section>

        {/* HOW */}
        <section id="how" className="scroll-mt-20 border-y border-line/60 bg-surface/60 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="eyebrow">How it works</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
              One sentence in. Every Friday handled.
            </h2>
            <div className="mt-10"><FlowDiagram /></div>
            <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((s, i) => (
                <li key={s.t}>
                  <div className="text-sm font-bold text-accent">Step {i + 1}</div>
                  <h3 className="mt-1 text-lg font-bold">{s.t}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{s.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* SAFETY */}
        <section id="safety" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-20">
          <p className="eyebrow">Safety</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            The agent can only do what you allowed. The chain makes sure of it.
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {guards.map((g) => (
              <div key={g.k} className="card p-6">
                <div className="text-sm font-semibold text-muted">{g.k}</div>
                <div className="mt-1 text-2xl font-extrabold text-accent">{g.v}</div>
                <p className="mt-3 leading-relaxed text-muted">{g.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* MONTH */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="card grid items-center gap-10 p-6 sm:p-10 md:grid-cols-2">
            <div>
              <p className="eyebrow">A month with Tendly</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Four Fridays. Zero reminders.</h2>
              <div className="mt-8 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-bg px-4 py-3">
                  <span className="text-muted">Without Tendly</span>
                  <span className="font-bold">4 reminders · 4 transfers</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-accent/40 bg-raised px-4 py-3">
                  <span className="text-accent">With Tendly</span>
                  <span className="font-bold text-accent">1 message · 1 approval</span>
                </div>
              </div>
            </div>
            <Fridays />
          </div>
        </section>

        {/* WHY */}
        <section id="why" className="scroll-mt-20 border-y border-line/60 bg-surface/60 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="eyebrow">Why Tendly</p>
            <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
              Parental control, not general finance.
            </h2>
            <p className="mt-4 max-w-2xl text-lg text-muted">
              Built for one job, family allowances, and built so a parent never has to trust the agent blindly.
            </p>

            {/* table on md+, cards on mobile */}
            <div className="mt-10 hidden overflow-hidden rounded-2xl border border-line md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-bg text-muted">
                  <tr>
                    <th className="px-5 py-4 font-semibold"><span className="sr-only">Feature</span></th>
                    <th className="px-5 py-4 font-semibold">Manual transfer</th>
                    <th className="px-5 py-4 font-semibold">General finance agent</th>
                    <th className="px-5 py-4 font-bold text-accent">Tendly</th>
                  </tr>
                </thead>
                <tbody>
                  {compare.map((row) => (
                    <tr key={row[0]} className="border-t border-line">
                      <td className="px-5 py-4 font-semibold">{row[0]}</td>
                      <td className="px-5 py-4 text-muted">{row[1]}</td>
                      <td className="px-5 py-4 text-muted">{row[2]}</td>
                      <td className="px-5 py-4 font-bold text-accent">{row[3]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-8 space-y-3 md:hidden">
              {compare.map((row) => (
                <div key={row[0]} className="card p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{row[0]}</span>
                    <span className="shrink-0 font-bold text-accent">{row[3]}</span>
                  </div>
                  <div className="mt-2 text-xs text-muted">Manual: {row[1]} · Finance agent: {row[2]}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="forest rounded-3xl bg-bg px-6 py-14 text-center sm:px-12">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Set it once. Raise good habits.</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted">Your first allowance takes a few minutes to set up.</p>
            <Link href="/app" className="btn-primary mt-8">Open the app</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6">
          <Wordmark className="text-xl" />
          <p>Non-custodial · Revocable · Built on Celo</p>
        </div>
      </footer>
    </>
  );
}
