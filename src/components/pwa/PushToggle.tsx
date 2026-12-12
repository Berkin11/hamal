"use client";
import { useEffect, useState } from "react";
import { savePushSubscriptionAction, removePushSubscriptionAction } from "@/app/actions/profile";

function b64ToBytes(b64: string) {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type St = "loading" | "unsupported" | "ios-install" | "denied" | "off" | "on" | "busy";

export function PushToggle({ compact = false }: { compact?: boolean }) {
  const [st, setSt] = useState<St>("loading");
  const [err, setErr] = useState<string | null>(null);
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    (async () => {
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
      if (!key || !("serviceWorker" in navigator)) return setSt("unsupported");
      if (!("PushManager" in window)) return setSt(ios && !standalone ? "ios-install" : "unsupported");
      if (Notification.permission === "denied") return setSt("denied");
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      setSt(sub ? "on" : "off");
    })().catch(() => setSt("unsupported"));
  }, [key]);

  async function enable() {
    setErr(null);
    setSt("busy");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setSt(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(key!) });
      const r = await savePushSubscriptionAction(JSON.parse(JSON.stringify(sub)));
      if (!r.ok) throw new Error();
      setSt("on");
    } catch {
      setErr("Bildirimler açılamadı. Lütfen tekrar deneyin.");
      setSt("off");
    }
  }

  async function disable() {
    setSt("busy");
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await removePushSubscriptionAction(sub.endpoint);
      await sub.unsubscribe();
    }
    setSt("off");
  }

  if (st === "loading") return null;
  if (st === "unsupported") return compact ? null : <p className="small muted" style={{ margin: 0 }}>Bu tarayıcı telefon bildirimlerini desteklemiyor.</p>;
  if (st === "ios-install")
    return <p className="small muted" style={{ margin: 0 }}>iPhone&apos;da bildirim almak için Safari&apos;de <strong>Paylaş → Ana Ekrana Ekle</strong> ile HamalBul&apos;u ekleyin, sonra oradan açıp bildirimleri açın.</p>;
  if (st === "denied")
    return <p className="small muted" style={{ margin: 0 }}>Bildirim izni tarayıcı ayarlarından engellenmiş. Açmak için tarayıcının site ayarlarından HamalBul&apos;a bildirim izni verin.</p>;
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      {st === "on" ? (
        <>
          <span className="tag tag-svc">Bildirimler açık</span>
          <button type="button" className="btn btn-sm" onClick={disable}>Bu cihazda kapat</button>
        </>
      ) : (
        <button type="button" className="btn btn-sm btn-dark" onClick={enable} disabled={st === "busy"}>
          {st === "busy" ? "…" : "Bu cihazda bildirimleri aç"}
        </button>
      )}
      {!compact && <span className="small muted">Yeni mesaj, teklif ve kayıtlı aramanıza uyan ilanlar için.</span>}
      {err && <span className="err small">{err}</span>}
    </div>
  );
}
