import { ResendForm } from "@/components/forms/ResendForm";

export const metadata = { title: "E-postanızı kontrol edin" };

export default function Page() {
  return (
    <div className="wrap">
      <div className="auth box">
        <div className="box-b">
          <h1>E-postanızı kontrol edin</h1>
          <p style={{ margin: 0 }}>
            Hesabınızı etkinleştirmek için e-posta adresinize bir <strong>doğrulama linki</strong> gönderdik. Link 24 saat geçerlidir.
            Gelen kutunuzda göremiyorsanız <strong>spam / gereksiz</strong> klasörüne bakın.
          </p>
          <div className="alert alert-info" style={{ margin: 0 }}>Doğrulama yapmadan giriş yapamaz, ilan veremez ve mesaj gönderemezsiniz.</div>
          <ResendForm />
        </div>
      </div>
    </div>
  );
}
