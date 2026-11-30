"use client";
import { useEffect, useState } from "react";

export function UnreadBadge({ initial }: { initial: number }) {
  const [n, setN] = useState(initial);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/bildirim", { cache: "no-store" });
        if (r.ok && alive) setN((await r.json()).unread ?? 0);
      } catch {}
    };
    const t = setInterval(tick, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  if (!n) return null;
  return <span className="badge-count" aria-label={`${n} okunmamış konuşma`}>{n}</span>;
}
