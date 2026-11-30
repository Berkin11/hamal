import Link from "next/link";
import { ForgotForm } from "@/components/forms/SimpleForms";

export const metadata = { title: "Şifremi unuttum" };

export default function Page() {
  return (
    <div className="wrap">
      <div className="auth box">
        <div className="box-b">
          <h1>Şifremi unuttum</h1>
          <p style={{ margin: 0 }} className="muted">Hesabınıza kayıtlı e-posta adresini girin; şifrenizi sıfırlamanız için bir link gönderelim.</p>
          <ForgotForm />
          <p className="alt"><Link href="/giris">Giriş sayfasına dön</Link></p>
        </div>
      </div>
    </div>
  );
}
