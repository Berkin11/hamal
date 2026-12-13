"use client";
import { useActionState } from "react";
import { adminUpdateUser } from "@/app/actions/admin";
import { Field, FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";
import { useFormKey } from "@/components/useFormKey";
import { CITIES } from "@/lib/constants";

export function AdminUserForm({ userId, initial }: { userId: string; initial: { name: string; phone: string; city: string; bio: string } }) {
  const [state, action] = useActionState(adminUpdateUser.bind(null, userId), undefined);
  const formKey = useFormKey(state);
  const v = { ...initial, ...(state?.values ?? {}) };
  const f = state?.fields ?? {};
  return (
    <form key={formKey} action={action} className="box-b" style={{ display: "grid", gap: 14 }}>
      <FormAlert state={state} />
      <div className="form-grid">
        <Field label="Ad soyad" htmlFor="name" error={f.name} required>
          <input id="name" name="name" className="input" maxLength={60} defaultValue={v.name} />
        </Field>
        <Field label="İl" htmlFor="city" error={f.city} required>
          <select id="city" name="city" className="select" defaultValue={v.city}>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Cep telefonu" htmlFor="phone" error={f.phone}>
          <input id="phone" name="phone" type="tel" className="input num" maxLength={20} defaultValue={v.phone} />
        </Field>
        <Field label="Hakkında" htmlFor="bio" error={f.bio} className="full">
          <textarea id="bio" name="bio" className="textarea" rows={3} maxLength={500} defaultValue={v.bio} />
        </Field>
      </div>
      <div><SubmitButton pendingText="Kaydediliyor…">Kaydet</SubmitButton></div>
    </form>
  );
}
