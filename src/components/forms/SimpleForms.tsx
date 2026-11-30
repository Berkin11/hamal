"use client";
import { useActionState } from "react";
import { forgotPasswordAction, resetPasswordAction, verifyEmailAction } from "@/app/actions/auth";
import { Field, FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";

export function VerifyForm({ token }: { token: string }) {
  const [state, action] = useActionState(verifyEmailAction, undefined);
  return (
    <form action={action} style={{ display: "grid", gap: 12 }}>
      <FormAlert state={state} />
      <input type="hidden" name="token" value={token} />
      <SubmitButton className="btn btn-primary btn-block" pendingText="Doğrulanıyor…">Hesabımı doğrula ve giriş yap</SubmitButton>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, undefined);
  return (
    <form action={action} style={{ display: "grid", gap: 12 }}>
      <FormAlert state={state} />
      <Field label="E-posta" htmlFor="email">
        <input id="email" name="email" type="email" className="input" autoComplete="email" required maxLength={254} />
      </Field>
      <SubmitButton className="btn btn-primary btn-block" pendingText="Gönderiliyor…">Sıfırlama linki gönder</SubmitButton>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, undefined);
  const f = state?.fields ?? {};
  return (
    <form action={action} style={{ display: "grid", gap: 12 }}>
      <FormAlert state={state} />
      <input type="hidden" name="token" value={token} />
      <Field label="Yeni şifre" htmlFor="password" error={f.password} hint="En az 8 karakter, harf ve rakam">
        <input id="password" name="password" type="password" className="input" autoComplete="new-password" required maxLength={128} />
      </Field>
      <Field label="Yeni şifre (tekrar)" htmlFor="password2" error={f.password2}>
        <input id="password2" name="password2" type="password" className="input" autoComplete="new-password" required maxLength={128} />
      </Field>
      <SubmitButton className="btn btn-primary btn-block" pendingText="Kaydediliyor…">Şifreyi değiştir</SubmitButton>
    </form>
  );
}
