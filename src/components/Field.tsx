export function Field({
  label, htmlFor, error, hint, required, children, className,
}: {
  label: string; htmlFor?: string; error?: string; hint?: string; required?: boolean; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`field ${className ?? ""}`}>
      <label htmlFor={htmlFor} className={required ? "req" : undefined}>{label}</label>
      {children}
      {error ? <span className="err" id={htmlFor ? `${htmlFor}-err` : undefined} role="alert">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}

export function FormAlert({ state }: { state?: { error?: string; ok?: string } }) {
  if (state?.error) return <div className="alert alert-error" role="alert">{state.error}</div>;
  if (state?.ok) return <div className="alert alert-ok" role="status">{state.ok}</div>;
  return null;
}
