import type { Metadata } from "next";
import Link from "next/link";
import { CATEGORY_GROUPS, CITIES, PRICE_TYPES, categoryName } from "@/lib/constants";
import { CategoryOptions } from "@/components/CategoryOptions";
import { parseSearch, searchListings, searchHref } from "@/lib/queries";
import { ListingTable } from "@/components/ListingTable";
import { Pager } from "@/components/Pager";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = parseSearch(await searchParams);
  const grup = q.grup ? CATEGORY_GROUPS.find((g) => g.id === q.grup)?.name : null;
  const parts = [q.kategori ? categoryName(q.kategori) : grup, q.il, q.tip === "is" ? "İş İlanları" : q.tip === "hamal" ? "Usta & Hamal İlanları" : "Tüm İlanlar"];
  return { title: parts.filter(Boolean).join(" · ") };
}

export default async function Listings({ searchParams }: { searchParams: SP }) {
  const q = parseSearch(await searchParams);
  const { total, items, page, pages } = await searchListings(q);
  const heading = q.tip === "is" ? "İş ilanları" : q.tip === "hamal" ? "Usta & hamal ilanları" : "Tüm ilanlar";
  const grupName = q.grup ? CATEGORY_GROUPS.find((g) => g.id === q.grup)?.name : undefined;

  const chips: { label: string; href: string }[] = [];
  if (q.kategori) chips.push({ label: categoryName(q.kategori), href: searchHref(q, { kategori: undefined }) });
  else if (grupName) chips.push({ label: grupName, href: searchHref(q, { grup: undefined }) });
  if (q.il) chips.push({ label: q.il, href: searchHref(q, { il: undefined, ilce: undefined }) });
  if (q.ilce) chips.push({ label: q.ilce, href: searchHref(q, { ilce: undefined }) });
  if (q.q) chips.push({ label: `"${q.q}"`, href: searchHref(q, { q: undefined }) });
  if (q.ucret) chips.push({ label: PRICE_TYPES[q.ucret], href: searchHref(q, { ucret: undefined }) });
  if (q.min != null || q.max != null) chips.push({ label: `${q.min ?? 0} – ${q.max ?? "∞"} TL`, href: searchHref(q, { min: undefined, max: undefined }) });

  return (
    <div className="wrap page">
      <nav className="crumbs" aria-label="Konum">
        <Link href="/">Ana sayfa</Link><span aria-hidden>›</span>
        <Link href={searchHref({}, { tip: q.tip })}>{heading}</Link>
        {(q.kategori || grupName) && <><span aria-hidden>›</span><span>{q.kategori ? categoryName(q.kategori) : grupName}</span></>}
      </nav>
      <div className="results">
        <aside className="box filters" aria-label="Filtreler">
          <input type="checkbox" id="ftoggle" className="ftoggle sr-only" />
          <label htmlFor="ftoggle" className="ftoggle-btn">Filtrele ve daralt ▾</label>
          <form action="/ilanlar">
            <div className="fgroup">
              <span className="lbl">İlan tipi</span>
              {[["", "Tümü"], ["is", "İş ilanları (eleman aranıyor)"], ["hamal", "Usta & hamal ilanları (hizmet veren)"]].map(([v, l]) => (
                <label key={v} className="radio"><input type="radio" name="tip" value={v} defaultChecked={(q.tip ?? "") === v} /> {l}</label>
              ))}
            </div>
            <div className="fgroup">
              <label htmlFor="f-kat">Kategori</label>
              <select id="f-kat" name="kategori" className="select" defaultValue={q.kategori ?? ""}>
                <option value="">Tüm kategoriler</option>
                <CategoryOptions />
              </select>
            </div>
            <div className="fgroup">
              <label htmlFor="f-il">Adres</label>
              <select id="f-il" name="il" className="select" defaultValue={q.il ?? ""}>
                <option value="">Tüm iller</option>
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <label htmlFor="f-ilce" className="sr-only">İlçe</label>
              <input id="f-ilce" name="ilce" className="input" placeholder="İlçe" defaultValue={q.ilce ?? ""} maxLength={40} />
            </div>
            <div className="fgroup">
              <span className="lbl">Ücret (TL)</span>
              <div className="row2">
                <input name="min" className="input num" inputMode="numeric" placeholder="En az" defaultValue={q.min ?? ""} aria-label="En az ücret" />
                <input name="max" className="input num" inputMode="numeric" placeholder="En çok" defaultValue={q.max ?? ""} aria-label="En çok ücret" />
              </div>
              <label htmlFor="f-ucret" className="sr-only">Ücret tipi</label>
              <select id="f-ucret" name="ucret" className="select" defaultValue={q.ucret ?? ""}>
                <option value="">Tüm ücret tipleri</option>
                {Object.entries(PRICE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div className="fgroup">
              <label htmlFor="f-q">Kelime</label>
              <input id="f-q" name="q" className="input" defaultValue={q.q ?? ""} maxLength={80} placeholder="örn. piyano, 3. kat" />
            </div>
            {q.sirala && <input type="hidden" name="sirala" value={q.sirala} />}
            {q.grup && !q.kategori && <input type="hidden" name="grup" value={q.grup} />}
            <div className="fsubmit">
              <button className="btn btn-dark btn-block" type="submit">Sonuçları göster</button>
              <Link href="/ilanlar" className="small" style={{ textAlign: "center" }}>Filtreleri temizle</Link>
            </div>
          </form>
        </aside>

        <section className="box">
          <div className="typetabs">
            <Link href={searchHref(q, { tip: undefined })} className={`all ${!q.tip ? "on" : ""}`}>Tümü</Link>
            <Link href={searchHref(q, { tip: "is" })} className={`job ${q.tip === "is" ? "on" : ""}`}>İş ilanları</Link>
            <Link href={searchHref(q, { tip: "hamal" })} className={`svc ${q.tip === "hamal" ? "on" : ""}`}>Usta & hamal ilanları</Link>
          </div>
          <div className="rhead">
            <h1>{heading} <span>· {total.toLocaleString("tr-TR")} ilan</span></h1>
            <form action="/ilanlar" className="small" style={{ display: "flex", gap: 6, alignItems: "center" }}>
              {Object.entries(q).filter(([k, v]) => k !== "sirala" && k !== "sayfa" && v != null).map(([k, v]) => (
                <input key={k} type="hidden" name={k} value={String(v)} />
              ))}
              <label htmlFor="sirala">Sırala</label>
              <select id="sirala" name="sirala" className="select" style={{ width: "auto" }} defaultValue={q.sirala ?? "yeni"}>
                <option value="yeni">En yeni</option>
                <option value="eski">En eski</option>
                <option value="ucuz">Ücret (düşükten yükseğe)</option>
                <option value="pahali">Ücret (yüksekten düşüğe)</option>
              </select>
              <button className="btn btn-sm" type="submit">Uygula</button>
            </form>
          </div>
          {chips.length > 0 && (
            <div className="chips" aria-label="Uygulanan filtreler">
              {chips.map((c) => <Link key={c.label} href={c.href} className="chip" aria-label={`${c.label} filtresini kaldır`}>{c.label} ✕</Link>)}
            </div>
          )}
          {items.length ? (
            <ListingTable items={items} showType={!q.tip} />
          ) : (
            <div className="empty">
              <strong>Aramanıza uygun ilan bulunamadı</strong>
              Filtreleri genişletmeyi deneyin ya da <Link href="/ilan/ver">kendi ilanınızı verin</Link>.
            </div>
          )}
          <Pager page={page} pages={pages} href={(p) => searchHref(q, { sayfa: p })} />
        </section>
      </div>
    </div>
  );
}
