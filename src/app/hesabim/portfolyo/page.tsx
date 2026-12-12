import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { imageUrl } from "@/lib/storage";
import { MAX_PORTFOLIO } from "@/lib/constants";
import { deletePortfolioAction } from "@/app/actions/profile";
import { ConfirmSubmit } from "@/components/SubmitButton";
import { PortfolioForm } from "@/components/forms/PortfolioForm";

export const metadata = { title: "Portfolyo" };
const KIND = { once: "Önce", sonra: "Sonra", normal: "" } as Record<string, string>;

export default async function Portfolio() {
  const me = await requireUser();
  const imgs = await db.portfolioImage.findMany({ where: { userId: me.id }, orderBy: { position: "asc" } });
  return (
    <>
      <h1 className="page-title">Portfolyo</h1>
      <p className="small muted" style={{ marginTop: -6 }}>
        Yaptığınız işlerin fotoğrafları <Link href={`/kullanici/${me.id}`}>profil sayfanızda</Link> görünür. Boya, parke, seramik gibi işlerde &quot;önce / sonra&quot; fotoğrafları güven verir. Fotoğraflardaki konum bilgileri otomatik silinir.
      </p>
      {imgs.length < MAX_PORTFOLIO && (
        <section className="box" style={{ marginBottom: 16 }}>
          <div className="box-h"><h2>Fotoğraf ekle</h2></div>
          <PortfolioForm remaining={MAX_PORTFOLIO - imgs.length} />
        </section>
      )}
      <section className="box">
        <div className="box-h"><h2>Fotoğraflarınız ({imgs.length}/{MAX_PORTFOLIO})</h2></div>
        {imgs.length === 0 ? <div className="empty">Henüz fotoğraf eklemediniz.</div> : (
          <div className="box-b portfolio">
            {imgs.map((p) => (
              <figure key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(p.key, true)} alt={p.caption ?? ""} />
                {KIND[p.kind] && <span className={`tag ${p.kind === "sonra" ? "tag-svc" : "tag-job"} kind`}>{KIND[p.kind]}</span>}
                <figcaption>{p.caption}</figcaption>
                <form action={deletePortfolioAction} style={{ marginTop: 4 }}><input type="hidden" name="id" value={p.id} /><ConfirmSubmit message="Fotoğrafı sil">Sil</ConfirmSubmit></form>
              </figure>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
