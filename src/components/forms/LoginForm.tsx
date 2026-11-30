"use client";
import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/app/actions/auth";
import { Field, FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";
import { ResendForm } from "./ResendForm";

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <>
      <form action={action} className="box-b">
        <h1>Giriş yap</h1>
        <FormAlert state={state} />
        <input type="hidden" name="next" value={next ?? "/"} />
        <Field label="E-posta" htmlFor="email">
          <input id="email" name="email" type="email" className="input" autoComplete="email" required maxLength={254} defaultValue={state?.values?.email} />
        </Field>
        <Field label="Şifre" htmlFor="password">
          <input id="password" name="password" type="password" className="input" autoComplete="current-password" required maxLength={128} />
        </Field>
        <div style={{ textAlign: "right", marginTop: -6 }} className="small"><Link href="/sifremi-unuttum">Şifremi unuttum</Link></div>
        <SubmitButton className="btn btn-primary btn-block" pendingText="Giriş yapılıyor…">Giriş yap</SubmitButton>
        <p className="alt">Hesabınız yok mu? <Link href="/kayit">Ücretsiz üye olun</Link></p>
      </form>
      {state?.unverified && (
        <div className="box-b" style={{ borderTop: "1px solid var(--line-2)" }}>
          <ResendForm email={state.values?.email} />
        </div>
      )}
    </>
  );
}
