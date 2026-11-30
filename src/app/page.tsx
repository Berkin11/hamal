import Link from "next/link";
import { db } from "@/lib/db";
import { CATEGORIES } from "@/lib/constants";
import { listingCardSelect, publicListing } from "@/lib/queries";
import { ListingTiles } from "@/components/ListingTable";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [counts, jobs, services] = await Promise.all([
    db.listing.groupBy({ by: ["type", "category"], where: publicListing, _count: true }),
    db.listing.findMany({ where: { ...publicListing, type: "JOB" }, orderBy: { createdAt: "desc" }, take: 8, select: listingCardSelect }),
    db.listing.findMany({ where: { ...publicListing, type: "SERVICE" }, orderBy: { createdAt: "desc" }, take: 8, select: listingCardSelect }),
  ]);
  const count = (type: "JOB" | "SERVICE", cat?: string) =>
    counts.filter((c) => c.type === type && (!cat || c.category === cat)).reduce((a, c) => a + c._count, 0);

  return (
    <div className="wrap home">
      <aside className="box catnav" aria-label="Kategoriler">
        <h3>İş ilanları</h3>
        <ul>
          <li><Link href="/ilanlar?tip=is"><strong>Tümü</strong><span>{count("JOB")}</span></Link></li>
          {CATEGORIES.map((c) => (
            <li key={c.slug}><Link href={`/ilanlar?tip=is&kategori=${c.slug}`}>{c.name}<span>{count("JOB", c.slug)}</span></Link></li>
          ))}
        </ul>
        <hr />
        <h3>Hamal ilanları</h3>
        <ul>
          <li><Link href="/ilanlar?tip=hamal"><strong>Tümü</strong><span>{count("SERVICE")}</span></Link></li>
          {CATEGORIES.map((c) => (
            <li key={c.slug}><Link href={`/ilanlar?tip=hamal&kategori=${c.slug}`}>{c.name}<span>{count("SERVICE", c.slug)}</span></Link></li>
          ))}
        </ul>
      </aside>

      <div>
        {sp["hesap-silindi"] && <div className="alert alert-ok" role="status">Hesabınız ve ilanlarınız silindi.</div>}
        <div className="paths">
          <section className="path job">
            <div className="figure num">{count("JOB")}<small>açık iş</small></div>
            <div>
              <h2>Yükün mü var?</h2>
              <p>Taşıma, indirme-bindirme ya da günlük iş için ilan ver; bölgendeki hamallar sana ulaşsın.</p>
              <Link href="/ilan/ver" className="btn btn-primary btn-sm">Hamal arıyorum</Link>{" "}
              <Link href="/ilanlar?tip=hamal" className="btn btn-sm">Hamalları gör</Link>
            </div>
          </section>
          <section className="path svc">
            <div className="figure num">{count("SERVICE")}<small>hamal</small></div>
            <div>
              <h2>İş mi arıyorsun?</h2>
              <p>Ne iş yaptığını, hangi bölgede çalıştığını ve ücretini yaz; işverenler sana mesaj atsın.</p>
              <Link href="/ilan/ver" className="btn btn-primary btn-sm">İş arıyorum</Link>{" "}
              <Link href="/ilanlar?tip=is" className="btn btn-sm">İş ilanlarını gör</Link>
            </div>
          </section>
        </div>

        <section className="box" style={{ marginBottom: 16 }}>
          <div className="box-h"><h2>Son iş ilanları <span className="tag tag-job">Hamal Aranıyor</span></h2><Link href="/ilanlar?tip=is" className="small">Tümünü gör ›</Link></div>
          {jobs.length ? <ListingTiles items={jobs} /> : <div className="empty"><strong>Henüz iş ilanı yok</strong>İlk ilanı sen ver.</div>}
        </section>

        <section className="box">
          <div className="box-h"><h2>Son hamal ilanları <span className="tag tag-svc">Hizmet Veren</span></h2><Link href="/ilanlar?tip=hamal" className="small">Tümünü gör ›</Link></div>
          {services.length ? <ListingTiles items={services} /> : <div className="empty"><strong>Henüz hamal ilanı yok</strong>İlk ilanı sen ver.</div>}
        </section>
      </div>
    </div>
  );
}
