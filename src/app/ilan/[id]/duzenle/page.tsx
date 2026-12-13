import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { imageUrl } from "@/lib/storage";
import { updateListingAction } from "@/app/actions/listings";
import { ListingForm } from "@/components/forms/ListingForm";

export const metadata = { title: "İlanı düzenle" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  const me = await requireUser(`/ilan/${raw}/duzenle`);
  if (!Number.isInteger(id) || id <= 0 || id > 2_000_000_000) notFound();
  const l = await db.listing.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } } } });
  if (!l || (l.ownerId !== me.id && !me.isAdmin)) notFound();
  const asAdmin = l.ownerId !== me.id;
  const owner = asAdmin ? await db.user.findUnique({ where: { id: l.ownerId }, select: { name: true, phone: true } }) : null;

  const s = (v: unknown) => (v == null ? "" : String(v));
  const yn = (v: boolean | null) => (v === true ? "yes" : v === false ? "no" : "");
  const initial = {
    title: l.title, description: l.description, category: l.category, city: l.city, district: s(l.district),
    priceType: l.priceType, price: s(l.price), showPhone: l.showPhone ? "on" : "", acceptsOffers: l.acceptsOffers ? "on" : "",
    workDate: l.workDate ? l.workDate.toISOString().slice(0, 10) : "", workersNeeded: s(l.workersNeeded), floor: s(l.floor),
    hasElevator: yn(l.hasElevator), experience: s(l.experience), hasVehicle: yn(l.hasVehicle), availability: s(l.availability),
  };
  return (
    <div className="wrap page" style={{ maxWidth: 860 }}>
      <nav className="crumbs"><Link href="/hesabim/ilanlarim">İlanlarım</Link><span aria-hidden>›</span><Link href={`/ilan/${l.id}`}>#{l.id}</Link><span aria-hidden>›</span><span>Düzenle</span></nav>
      <div className="box">
        <div className="box-h"><h1 style={{ fontSize: 17 }}>İlanı düzenle <span className="muted num">#{l.id}</span></h1></div>
        {asAdmin && <div className="box-b" style={{ paddingBottom: 0 }}><div className="alert alert-info" style={{ margin: 0 }}>Yönetici olarak <strong>{owner?.name}</strong> adlı kullanıcının ilanını düzenliyorsunuz. Bu işlem kayda geçer.</div></div>}
        {l.status === "REMOVED" && <div className="box-b" style={{ paddingBottom: 0 }}><div className="alert alert-error" style={{ margin: 0 }}>Bu ilan yönetici tarafından yayından kaldırıldı. Düzenleme yapmanız ilanı tekrar yayına almaz.</div></div>}
        <ListingForm
          type={l.type}
          action={updateListingAction.bind(null, l.id)}
          initial={initial}
          existingImages={l.images.map((i) => ({ key: i.key, url: imageUrl(i.key, true) }))}
          hasPhone={asAdmin ? !!owner?.phone : !!me.phone}
          submitLabel="Değişiklikleri kaydet"
        />
      </div>
    </div>
  );
}
