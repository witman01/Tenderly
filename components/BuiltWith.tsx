/* eslint-disable @next/next/no-img-element */
// Official marks, taken from each project's own website icon / logo files (public/brands/).
const BRANDS = [
  { name: "Celo", file: "/brands/celo.png", role: "Network" },
  { name: "Self Agent ID", file: "/brands/self.png", role: "Optional adult proof" },
  { name: "Altana", file: "/brands/altana.svg", role: "Agent wallets · session keys", wordmark: true },
];

function Brand({ name, file, role, wordmark }: (typeof BRANDS)[number]) {
  return (
    <div className="light flex h-16 shrink-0 items-center gap-3 rounded-2xl border border-line bg-surface px-5">
      {wordmark ? (
        <img src={file} alt={name} className="h-6 w-auto" />
      ) : (
        <img src={file} alt="" className="h-9 w-9 rounded-lg object-contain" />
      )}
      <div className="text-left">
        {!wordmark && <div className="text-sm font-bold whitespace-nowrap">{name}</div>}
        <div className="text-xs whitespace-nowrap text-muted">{role}</div>
      </div>
    </div>
  );
}

export function BuiltWith() {
  const row = [...BRANDS, ...BRANDS, ...BRANDS];
  return (
    <div className="mx-auto mt-10 max-w-4xl border-t border-line pt-6">
      <p className="text-sm font-semibold text-muted">Built with</p>
      <div className="marquee relative mt-4 overflow-hidden">
        <div className="marquee-track flex w-max gap-4">
          {[...row, ...row].map((b, i) => <Brand key={i} {...b} />)}
        </div>
      </div>
    </div>
  );
}
