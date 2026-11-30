import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { ProfileForm, PasswordForm, DeleteAccountForm } from "@/components/forms/SettingsForms";

export const metadata = { title: "Hesap ayarları" };

export default async function Settings() {
  const me = await requireUser();
  return (
    <>
      <h1 className="page-title">Hesap ayarları</h1>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Profil bilgileri</h2><span className="small muted">{me.email} · {ROLE_LABEL[me.role]} hesabı</span></div>
        <ProfileForm initial={{ name: me.name, phone: me.phone ? `0${me.phone}` : "", city: me.city ?? "İstanbul", bio: me.bio ?? "" }} />
      </section>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Şifre değiştir</h2></div>
        <PasswordForm />
      </section>
      <section className="box">
        <div className="box-h"><h2 style={{ color: "var(--danger)" }}>Hesabı sil</h2></div>
        <DeleteAccountForm />
      </section>
    </>
  );
}
