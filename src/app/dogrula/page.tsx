import Link from "next/link";
import { VerifyForm } from "@/components/forms/SimpleForms";

export const metadata = { title: "Hesap doğrulama", referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { token } = await searchParams;
  return (
    <div className="wrap">
      <div className="auth box">
        <div className="box-b">
          <h1>Hesap doğrulama</h1>
          {token && token.length < 100 ? (
            <>
              <p style={{ margin: 0 }}>E-posta adresinizi doğrulamak için aşağıdaki butona tıklayın.</p>
              <VerifyForm token={token} />
            </>
          ) : (
            <p style={{ margin: 0 }}>Doğrulama linki eksik. E-postadaki linki eksiksiz açtığınızdan emin olun ya da <Link href="/kayit/tamam">yeni link isteyin</Link>.</p>
          )}
        </div>
      </div>
    </div>
  );
}
