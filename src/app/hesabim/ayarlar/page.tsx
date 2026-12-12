import { requireUser } from "@/lib/auth";
import { imageUrl } from "@/lib/storage";
import { PushToggle } from "@/components/pwa/PushToggle";
import { ProfileForm, PasswordForm, DeleteAccountForm, CompanyForm } from "@/components/forms/SettingsForms";

export const metadata = { title: "Hesap ayarları" };

export default async function Settings() {
  const me = await requireUser();
  return (
    <>
      <h1 className="page-title">Hesap ayarları</h1>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Profil bilgileri</h2><span className="small muted">{me.email}</span></div>
        <ProfileForm initial={{ name: me.name, phone: me.phone ? `0${me.phone}` : "", city: me.city ?? "İstanbul", bio: me.bio ?? "" }} />
      </section>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Firma bilgileri</h2></div>
        <CompanyForm initial={{
          isCompany: me.isCompany, companyName: me.companyName ?? "", taxNumber: me.taxNumber ?? "",
          teamSize: me.teamSize ? String(me.teamSize) : "", verified: !!me.companyVerifiedAt,
          logoUrl: me.companyLogoKey ? imageUrl(me.companyLogoKey, true) : null,
        }} />
      </section>
      <section className="box" style={{ marginBottom: 16 }}>
        <div className="box-h"><h2>Telefon bildirimleri</h2></div>
        <div className="box-b"><PushToggle /></div>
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
