"use client";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/actions/auth";

/** Çıkışta bu cihazın bildirim aboneliğini de sunucudan siler */
export function LogoutButton({ className, style, label = "Çıkış yap" }: { className?: string; style?: React.CSSProperties; label?: string }) {
  const [endpoint, setEndpoint] = useState("");
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.getRegistration().then((r) => r?.pushManager.getSubscription()).then((s) => s && setEndpoint(s.endpoint)).catch(() => {});
  }, []);
  return (
    <form action={logoutAction}
      onSubmit={() => {
        // Tarayıcıdaki aboneliği de iptal et
        navigator.serviceWorker?.getRegistration().then((r) => r?.pushManager.getSubscription()).then((s) => s?.unsubscribe()).catch(() => {});
      }}>
      <input type="hidden" name="pushEndpoint" value={endpoint} />
      <button type="submit" className={className ?? "linkbtn"} style={style}>{label}</button>
    </form>
  );
}
