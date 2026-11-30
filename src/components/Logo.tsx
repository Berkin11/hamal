export function LogoMark({ size = 30 }: { size?: number }) {
  // El arabası (dolly) üzerinde koli
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="3" fill="#f5b400" />
      <path d="M8 5.5h2.6v17.2H24" fill="none" stroke="#18202c" strokeWidth="2.4" strokeLinecap="square" />
      <rect x="13.2" y="10.6" width="9.6" height="9.2" fill="#18202c" />
      <path d="M13.2 14.2h9.6" stroke="#f5b400" strokeWidth="1.2" />
      <circle cx="11.6" cy="25.6" r="2.6" fill="#f5b400" stroke="#18202c" strokeWidth="2.2" />
    </svg>
  );
}
