import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { createListingAction } from "@/app/actions/listings";
import { ListingForm } from "@/components/forms/ListingForm";
import { TypeTag } from "@/components/TypeTag";

export const metadata = { title: "İlan ver" };

export default async function Page() {
  const me = await requireUser("/ilan/ver");
  const type = me.role === "EMPLOYER" ? "JOB" : "SERVICE";
  return (
    <div className="wrap page" style={{ maxWidth: 860 }}>
      <nav className="crumbs"><Link href="/">Ana sayfa</Link><span aria-hidden>›</span><span>İlan ver</span></nav>
      <div className="box">
        <div className="box-h">
          <h1 style={{ fontSize: 17 }}>{type === "JOB" ? "Eleman arıyorum — iş ilanı ver" : "İş arıyorum — hizmet ilanı ver"}</h1>
          <TypeTag type={type} />
        </div>
        <div className="box-b" style={{ paddingBottom: 0 }}>
          <div className="alert alert-info" style={{ margin: 0 }}>
            İlanınıza tam adres, IBAN ya da kimlik bilgisi yazmayın. İletişim site içi mesajlarla ya da isterseniz telefonla kurulur.{" "}
            <Link href="/kurallar">İlan kuralları</Link>
          </div>
        </div>
        <ListingForm type={type} action={createListingAction} hasPhone={!!me.phone} submitLabel="İlanı yayınla" initial={{ city: me.city ?? "" }} />
      </div>
    </div>
  );
}
