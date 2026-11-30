"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap page">
      <div className="box empty" style={{ padding: "64px 16px" }}>
        <strong style={{ fontSize: 18 }}>Bir şeyler ters gitti</strong>
        <p>İşleminiz tamamlanamadı. Lütfen tekrar deneyin.</p>
        <button className="btn btn-primary" onClick={reset}>Tekrar dene</button>
      </div>
    </div>
  );
}
