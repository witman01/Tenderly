import Link from "next/link";

/** The "l" of tendly, grown into a sprout. Sized in em so it tracks the text. */
function SproutL() {
  return (
    <svg viewBox="0 0 48 100" aria-hidden
      style={{ height: "1em", width: "0.48em", verticalAlign: "baseline", display: "inline-block", margin: "0 0.01em", overflow: "visible" }}>
      {/* stem = the l, same height as the d's ascender */}
      <rect x="17" y="28" width="14" height="72" rx="7" fill="currentColor" />
      {/* two leaves sprouting from the top */}
      <path className="leaf leaf-r" d="M25 30 C 24 14, 34 2, 48 1 C 48 17, 39 28, 25 30 Z" fill="var(--leaf)" />
      <path className="leaf leaf-l" d="M23 31 C 23 18, 14 9, 1 9 C 1 22, 10 30, 23 31 Z" fill="var(--sage)" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-extrabold tracking-tight text-ink ${className}`} aria-label="tendly">
      <span aria-hidden>tend</span>
      <SproutL />
      <span aria-hidden>y</span>
    </span>
  );
}

/** Square mark (favicon / small spots): the sprout-l on pine. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="18" fill="var(--raised)" />
      <rect x="26.5" y="28" width="11" height="26" rx="5.5" fill="var(--ink)" />
      <path d="M33 30 C 33 20, 39 13, 47 12 C 47 22, 41 29, 33 30 Z" fill="var(--leaf)" />
      <path d="M31 30 C 31 21, 25 15, 17 15 C 17 23, 23 29, 31 30 Z" fill="var(--sage)" />
    </svg>
  );
}

export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <Link href="/" aria-label="Tendly home" className="inline-flex items-center">
      <Wordmark className={className} />
    </Link>
  );
}
