import Link from "next/link";
import { Logo } from "@/components/Logo";
import { HERO_VARIANTS } from "@/components/heroes/variants";
import { HERO_CHOICE } from "@/components/HeroDiagram";

export const metadata = { title: "Tendly — hero options" };

export default function HeroOptions() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link href="/" className="btn-ghost !py-2 text-sm">Back to site</Link>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Pick a hero animation</h1>
        <p className="mt-2 text-muted">Five options, all animating live. Tell Claude the letter you want.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {HERO_VARIANTS.map(({ id, name, note, Comp }) => (
            <section key={id} className={`card p-5 ${id === HERO_CHOICE ? "ring-2 ring-accent" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-lg font-extrabold">
                    <span className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-lime text-sm">{id}</span>
                    {name}
                  </div>
                  <p className="mt-1 text-sm text-muted">{note}</p>
                </div>
                {id === HERO_CHOICE && (
                  <span className="shrink-0 rounded-full bg-raised px-2.5 py-1 text-xs font-bold text-accent">On site now</span>
                )}
              </div>
              <div className="mt-5 rounded-2xl bg-bg px-2 py-6"><Comp /></div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
