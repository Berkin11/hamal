"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

export function SubmitButton({
  children, pendingText, className = "btn btn-primary", ...rest
}: { children: React.ReactNode; pendingText?: string; className?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-disabled={pending} {...rest}>
      {pending ? pendingText ?? "Lütfen bekleyin…" : children}
    </button>
  );
}

export function ConfirmSubmit({ children, message, className, confirmLabel = "Emin misiniz? Evet, sil" }: { children: React.ReactNode; message: string; className?: string; confirmLabel?: string }) {
  const { pending } = useFormStatus();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);
  if (!armed) {
    return (
      // Ayrı key: React aynı DOM düğümünü "submit"e çevirirse tarayıcı bu tıklamayı gönderim sayar
      <button key="arm" type="button" className={className ?? "btn btn-sm btn-danger"} onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  }
  return (
    <button key="confirm" type="submit" className="btn btn-sm btn-danger" style={{ background: "var(--danger)", color: "#fff" }}
      disabled={pending} title={message} aria-label={message}>
      {pending ? "…" : confirmLabel}
    </button>
  );
}
