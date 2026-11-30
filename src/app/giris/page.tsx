import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { LoginForm } from "@/components/forms/LoginForm";

export const metadata = { title: "Giriş yap" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next, "/");
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="wrap">
      <div className="auth box">
        {sp.sifirlandi && <div className="box-b" style={{ paddingBottom: 0 }}><div className="alert alert-ok" style={{ margin: 0 }}>Şifreniz değiştirildi. Yeni şifrenizle giriş yapabilirsiniz.</div></div>}
        {sp.next && <div className="box-b" style={{ paddingBottom: 0 }}><div className="alert alert-info" style={{ margin: 0 }}>Devam etmek için giriş yapın.</div></div>}
        <LoginForm next={next} />
      </div>
    </div>
  );
}
