"use client";
import { useActionState } from "react";
import { resendVerificationAction } from "@/app/actions/auth";
import { FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";

export function ResendForm({ email }: { email?: string }) {
  const [state, action] = useActionState(resendVerificationAction, undefined);
  return (
    <form action={action} style={{ display: "grid", gap: 8 }}>
      <strong style={{ fontSize: 13 }}>Doğrulama e-postası gelmedi mi?</strong>
      <FormAlert state={state} />
      <div style={{ display: "flex", gap: 6 }}>
        <label htmlFor="resend-email" className="sr-only">E-posta</label>
        <input id="resend-email" name="email" type="email" className="input" defaultValue={email} required maxLength={254} placeholder="E-posta adresiniz" />
        <SubmitButton className="btn" pendingText="Gönderiliyor…">Tekrar gönder</SubmitButton>
      </div>
    </form>
  );
}
