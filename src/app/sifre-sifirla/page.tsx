import Link from "next/link";
import { ResetForm } from "@/components/forms/SimpleForms";

export const metadata = { title: "Yeni şifre belirle", referrer: "no-referrer" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const { token } = await searchParams;
  return (
    <div className="wrap">
      <div className="auth box">
        <div className="box-b">
          <h1>Yeni şifre belirle</h1>
          {token && token.length < 100 ? <ResetForm token={token} /> : <p>Link geçersiz. <Link href="/sifremi-unuttum">Yeniden isteyin</Link>.</p>}
        </div>
      </div>
    </div>
  );
}
