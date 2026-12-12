export function LogoMark({ size = 30 }: { size?: number }) {
  // El arabası (dolly) üzerinde koli — renkler tema değişkenlerinden (koyu modda da uyumlu)
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" style={{ fill: "var(--accent)" }} />
      <path d="M8 5.5h2.6v17.2H24" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: "var(--accent-ink)" }} />
      <rect x="13.2" y="10.6" width="9.6" height="9.2" rx="1.5" style={{ fill: "var(--accent-ink)" }} />
      <path d="M13.2 14.2h9.6" strokeWidth="1.2" style={{ stroke: "var(--accent)" }} />
      <circle cx="11.6" cy="25.6" r="2.6" strokeWidth="2.2" style={{ fill: "var(--accent)", stroke: "var(--accent-ink)" }} />
    </svg>
  );
}
