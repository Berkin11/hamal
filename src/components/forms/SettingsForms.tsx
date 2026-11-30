"use client";
import { useFormKey } from "@/components/useFormKey";
import { useActionState } from "react";
import { updateProfileAction, changePasswordAction, deleteAccountAction } from "@/app/actions/auth";
import { Field, FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";
import { CITIES } from "@/lib/constants";

export function ProfileForm({ initial }: { initial: { name: string; phone: string; city: string; bio: string } }) {
  const [state, action] = useActionState(updateProfileAction, undefined);
  const formKey = useFormKey(state);
  const v = { ...initial, ...(state?.values ?? {}) };
  const f = state?.fields ?? {};
  return (
    <form key={formKey} action={action} className="box-b" style={{ display: "grid", gap: 14 }}>
      <FormAlert state={state} />
      <div className="form-grid">
        <Field label="Ad soyad / Firma adı" htmlFor="name" error={f.name} required>
          <input id="name" name="name" className="input" maxLength={60} defaultValue={v.name} />
        </Field>
        <Field label="İl" htmlFor="city" error={f.city} required>
          <select id="city" name="city" className="select" defaultValue={v.city}>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Cep telefonu" htmlFor="phone" error={f.phone} hint="Yalnızca ilanda göstermeyi seçerseniz görünür.">
          <input id="phone" name="phone" type="tel" className="input num" maxLength={20} defaultValue={v.phone} placeholder="05XX XXX XX XX" />
        </Field>
        <Field label="Hakkımda" htmlFor="bio" error={f.bio} className="full" hint="Profil sayfanızda görünür. En fazla 500 karakter.">
          <textarea id="bio" name="bio" className="textarea" rows={4} maxLength={500} defaultValue={v.bio} />
        </Field>
      </div>
      <div><SubmitButton pendingText="Kaydediliyor…">Kaydet</SubmitButton></div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action] = useActionState(changePasswordAction, undefined);
  const f = state?.fields ?? {};
  return (
    <form action={action} className="box-b" style={{ display: "grid", gap: 14 }}>
      <FormAlert state={state} />
      <div className="form-grid">
        <Field label="Mevcut şifre" htmlFor="current" error={f.current} className="full">
          <input id="current" name="current" type="password" className="input" autoComplete="current-password" maxLength={128} />
        </Field>
        <Field label="Yeni şifre" htmlFor="password" error={f.password}>
          <input id="password" name="password" type="password" className="input" autoComplete="new-password" maxLength={128} />
        </Field>
        <Field label="Yeni şifre (tekrar)" htmlFor="password2" error={f.password2}>
          <input id="password2" name="password2" type="password" className="input" autoComplete="new-password" maxLength={128} />
        </Field>
      </div>
      <div><SubmitButton className="btn btn-dark" pendingText="Kaydediliyor…">Şifreyi değiştir</SubmitButton></div>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccountAction, undefined);
  return (
    <form action={action} className="box-b" style={{ display: "grid", gap: 12 }}>
      <FormAlert state={state} />
      <p style={{ margin: 0 }} className="small">Hesabınızı sildiğinizde tüm ilanlarınız, fotoğraflarınız, mesajlarınız ve değerlendirmeleriniz kalıcı olarak silinir.</p>
      <label className="check">
        <input type="checkbox" name="confirm" required />
        <span>Hesabımın ve tüm verilerimin kalıcı olarak silineceğini anlıyorum.</span>
      </label>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <label htmlFor="del-pw" className="sr-only">Şifreniz</label>
        <input id="del-pw" name="password" type="password" className="input" style={{ maxWidth: 260 }} placeholder="Onay için şifreniz" autoComplete="current-password" required maxLength={128} />
        <SubmitButton className="btn btn-danger" pendingText="Siliniyor…">Hesabımı sil</SubmitButton>
      </div>
    </form>
  );
}
