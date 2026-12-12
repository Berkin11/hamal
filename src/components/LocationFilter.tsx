"use client";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CITIES } from "@/lib/constants";
import { districtsOf, NEAR_RADII } from "@/lib/locations";

/** İl → ilçe seçimi ve "yakınımdaki ilanlar" (tarayıcı konumu, 2 ondalığa yuvarlanır) */
export function LocationFilter({ city, district, near, km }: { city?: string; district?: string; near?: string; km?: number }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [c, setC] = useState(city ?? "");
  const [d, setD] = useState(district ?? "");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function go(patch: Record<string, string | null>) {
    const p = new URLSearchParams(sp.toString());
    p.delete("sayfa");
    for (const [k, v] of Object.entries(patch)) (v ? p.set(k, v) : p.delete(k));
    router.push(`/ilanlar?${p.toString()}`);
  }

  function locate() {
    if (!("geolocation" in navigator)) return setMsg("Tarayıcınız konum özelliğini desteklemiyor.");
    setBusy(true);
    setMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        const lat = pos.coords.latitude.toFixed(2);
        const lng = pos.coords.longitude.toFixed(2);
        go({ yakin: `${lat},${lng}`, km: String(km ?? 10), il: null, ilce: null, sirala: null });
      },
      (err) => {
        setBusy(false);
        setMsg(err.code === err.PERMISSION_DENIED ? "Konum izni verilmedi. Tarayıcı ayarlarından izin verebilirsiniz." : "Konumunuz alınamadı.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  }

  if (near) {
    return (
      <div className="fgroup">
        <span className="lbl">Konum</span>
        <div className="small">📍 Yakınımdaki ilanlar</div>
        <label htmlFor="f-km" className="sr-only">Mesafe</label>
        <select id="f-km" className="select" value={km ?? 10} onChange={(e) => go({ km: e.target.value })}>
          {NEAR_RADII.map((r) => <option key={r} value={r}>{r} km içinde</option>)}
        </select>
        <button type="button" className="linkbtn small" style={{ textAlign: "left" }} onClick={() => go({ yakin: null, km: null })}>Konum filtresini kaldır</button>
      </div>
    );
  }

  return (
    <div className="fgroup">
      <label htmlFor="f-il">Adres</label>
      <select id="f-il" name="il" className="select" value={c} onChange={(e) => { setC(e.target.value); setD(""); }}>
        <option value="">Tüm iller</option>
        {CITIES.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <label htmlFor="f-ilce" className="sr-only">İlçe</label>
      <select id="f-ilce" name="ilce" className="select" value={d} onChange={(e) => setD(e.target.value)} disabled={!c}>
        <option value="">{c ? "Tüm ilçeler" : "Önce il seçin"}</option>
        {c && districtsOf(c).map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <button type="button" className="btn btn-sm" onClick={locate} disabled={busy}>{busy ? "Konum alınıyor…" : "📍 Yakınımdaki ilanlar"}</button>
      {msg && <span className="err small">{msg}</span>}
    </div>
  );
}
