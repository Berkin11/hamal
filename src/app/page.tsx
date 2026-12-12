import Link from "next/link";
import { db } from "@/lib/db";
import { CATEGORY_GROUPS } from "@/lib/constants";
import { listingCardSelect, publicWhere } from "@/lib/queries";
import { ListingTiles } from "@/components/ListingTable";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [counts, jobs, services] = await Promise.all([
    db.listing.groupBy({ by: ["type", "category"], where: publicWhere(), _count: true }),
    db.listing.findMany({ where: { ...publicWhere(), type: "JOB" }, orderBy: { createdAt: "desc" }, take: 8, select: listingCardSelect }),
    db.listing.findMany({ where: { ...publicWhere(), type: "SERVICE" }, orderBy: { createdAt: "desc" }, take: 8, select: listingCardSelect }),
  ]);
  const count = (type?: "JOB" | "SERVICE", cats?: readonly string[]) =>
    counts.filter((c) => (!type || c.type === type) && (!cats || cats.includes(c.category))).reduce((a, c) => a + c._count, 0);

  return (
    <div className="wrap home">
      <aside className="box catnav" aria-label="Kategoriler">
        {CATEGORY_GROUPS.map((g, i) => (
          <div key={g.id}>
            {i > 0 && <hr />}
            <h3>{g.name}</h3>
            <ul>
              {g.items.length > 1 && (
                <li><Link href={`/ilanlar?grup=${g.id}`}><strong>Tümü</strong><span>{count(undefined, g.items.map((c) => c.slug))}</span></Link></li>
              )}
              {g.items.map((c) => (
                <li key={c.slug}><Link href={`/ilanlar?kategori=${c.slug}`}>{c.name}<span>{count(undefined, [c.slug])}</span></Link></li>
              ))}
            </ul>
          </div>
        ))}
      </aside>

      <div>
        {sp["hesap-silindi"] && <div className="alert alert-ok" role="status">Hesabınız ve ilanlarınız silindi.</div>}
        <div className="paths">
          <section className="path job has-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="path-photo" src="/img/tasima-kolileri.webp" alt="" width={760} height={230} loading="eager" />
            <div className="figure num">{count("JOB")}<small>açık iş</small></div>
            <div>
              <h2>İşin mi var?</h2>
              <p>Taşıma, boya badana, tadilat ya da günlük iş için ilan ver; bölgendeki ustalar ve hamallar sana ulaşsın.</p>
              <Link href="/ilan/ver" className="btn btn-primary btn-sm">Eleman arıyorum</Link>{" "}
              <Link href="/ilanlar?tip=hamal" className="btn btn-sm">Ustaları gör</Link>
            </div>
          </section>
          <section className="path svc has-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="path-photo" src="/img/usta-boya-rulosu.webp" alt="" width={760} height={230} loading="eager" />
            <div className="figure num">{count("SERVICE")}<small>usta & hamal</small></div>
            <div>
              <h2>İş mi arıyorsun?</h2>
              <p>Ne iş yaptığını, hangi bölgede çalıştığını ve ücretini yaz; işverenler sana mesaj atsın.</p>
              <Link href="/ilan/ver" className="btn btn-primary btn-sm">İş arıyorum</Link>{" "}
              <Link href="/ilanlar?tip=is" className="btn btn-sm">İş ilanlarını gör</Link>
            </div>
          </section>
        </div>

        <section className="box" style={{ marginBottom: 16 }}>
          <div className="box-h"><h2>Son iş ilanları <span className="tag tag-job">Eleman Aranıyor</span></h2><Link href="/ilanlar?tip=is" className="small">Tümünü gör ›</Link></div>
          {jobs.length ? <ListingTiles items={jobs} /> : <div className="empty"><strong>Henüz iş ilanı yok</strong>İlk ilanı sen ver.</div>}
        </section>

        <section className="box">
          <div className="box-h"><h2>Son usta & hamal ilanları <span className="tag tag-svc">Hizmet Veren</span></h2><Link href="/ilanlar?tip=hamal" className="small">Tümünü gör ›</Link></div>
          {services.length ? <ListingTiles items={services} /> : <div className="empty"><strong>Henüz usta / hamal ilanı yok</strong>İlk ilanı sen ver.</div>}
        </section>
      </div>
    </div>
  );
}
