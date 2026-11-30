import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap page">
      <div className="box empty" style={{ padding: "64px 16px" }}>
        <strong style={{ fontSize: 18 }}>Aradığınız sayfa ya da ilan bulunamadı</strong>
        <p>İlan yayından kaldırılmış ya da silinmiş olabilir.</p>
        <Link href="/ilanlar" className="btn btn-primary">İlanlara göz at</Link>
      </div>
    </div>
  );
}
