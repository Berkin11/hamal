"use client";
import { useFormKey } from "@/components/useFormKey";
import { useActionState } from "react";
import Link from "next/link";
import { registerAction } from "@/app/actions/auth";
import { Field, FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";
import { CITIES } from "@/lib/constants";

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, undefined);
  const formKey = useFormKey(state);
  const v = state?.values ?? {};
  const f = state?.fields ?? {};
  const inv = (k: string) => (f[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});
  return (
    <form key={formKey} action={action} className="box-b" noValidate>
      <h1>Üye ol</h1>
      <FormAlert state={state} />
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="req" style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>Hesap türü</legend>
        <div className="rolepick">
          <label>
            <input type="radio" name="role" value="WORKER" defaultChecked={v.role === "WORKER"} required />
            <div className="card"><strong>Usta / Hamalım</strong><span>İş arıyorum. Hizmetimi (taşıma, boya, tadilat…) ilan edip iş ilanlarına başvuracağım.</span></div>
          </label>
          <label>
            <input type="radio" name="role" value="EMPLOYER" defaultChecked={v.role === "EMPLOYER"} />
            <div className="card"><strong>İşverenim</strong><span>Usta ya da hamal arıyorum. İş ilanı verip hizmet verenlerle iletişime geçeceğim.</span></div>
          </label>
        </div>
        {f.role && <span className="err" role="alert" style={{ display: "block", marginTop: 6 }}>{f.role}</span>}
      </fieldset>
      <div className="form-grid">
        <Field label="Ad soyad / Firma adı" htmlFor="name" error={f.name} required className="full">
          <input id="name" name="name" className="input" autoComplete="name" maxLength={60} defaultValue={v.name} {...inv("name")} />
        </Field>
        <Field label="E-posta" htmlFor="email" error={f.email} required>
          <input id="email" name="email" type="email" className="input" autoComplete="email" maxLength={254} defaultValue={v.email} {...inv("email")} />
        </Field>
        <Field label="Şifre" htmlFor="password" error={f.password} hint="En az 8 karakter, harf ve rakam" required>
          <input id="password" name="password" type="password" className="input" autoComplete="new-password" maxLength={128} {...inv("password")} />
        </Field>
        <Field label="Cep telefonu" htmlFor="phone" error={f.phone} hint="İsteğe bağlı. Yalnızca siz izin verdiğinizde ilanda gösterilir.">
          <input id="phone" name="phone" type="tel" className="input num" autoComplete="tel" placeholder="05XX XXX XX XX" maxLength={20} defaultValue={v.phone} {...inv("phone")} />
        </Field>
        <Field label="İl" htmlFor="city" error={f.city} required>
          <select id="city" name="city" className="select" defaultValue={v.city ?? ""} {...inv("city")}>
            <option value="" disabled>Seçin</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
      </div>
      <label className="check">
        <input type="checkbox" name="terms" defaultChecked={v.terms === "on"} />
        <span>
          <Link href="/kurallar" target="_blank">İlan kurallarını</Link> ve{" "}
          <Link href="/gizlilik" target="_blank">Gizlilik ve KVKK metnini</Link> okudum, kabul ediyorum.
        </span>
      </label>
      {f.terms && <span className="err" role="alert">{f.terms}</span>}
      <SubmitButton className="btn btn-primary btn-block" pendingText="Kaydediliyor…">Üye ol</SubmitButton>
      <p className="alt">Zaten üye misiniz? <Link href="/giris">Giriş yapın</Link></p>
    </form>
  );
}
