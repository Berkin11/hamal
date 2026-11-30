export function Stars({ value, count }: { value: number | null; count?: number }) {
  if (value == null || count === 0) return <span className="muted small">Henüz değerlendirme yok</span>;
  const full = Math.round(value);
  return (
    <span className="small">
      <span className="stars" aria-hidden="true">{"★".repeat(full)}{"☆".repeat(5 - full)}</span>{" "}
      <span className="sr-only">5 üzerinden </span>
      <strong>{value.toFixed(1)}</strong>
      {count != null && <span className="muted"> ({count} değerlendirme)</span>}
    </span>
  );
}
