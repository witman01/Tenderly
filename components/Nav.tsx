"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "./Logo";

const links = [
  { href: "#how", label: "How it works" },
  { href: "#safety", label: "Safety" },
  { href: "#why", label: "Why Tendly" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted md:flex">
          {links.map((l) => <a key={l.href} href={l.href} className="hover:text-ink">{l.label}</a>)}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/app" className="btn-primary !px-4 !py-2 text-sm">Open app</Link>
          <button onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line md:hidden">
            <svg width="18" height="18" viewBox="0 0 18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M4 4l10 10M14 4L4 14" /> : <path d="M2 5h14M2 9h14M2 13h14" />}
            </svg>
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-line/60 px-4 pb-4 md:hidden">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}
              className="block border-b border-line/40 py-3 font-medium text-muted last:border-0">
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
