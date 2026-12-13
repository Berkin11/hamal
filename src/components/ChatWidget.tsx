"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { sendMessageAction } from "@/app/actions/messages";

type Conv = {
  id: string; other: string; listingId: number; listingTitle: string; thumb: string | null;
  last: string; lastMine: boolean; unread: boolean; at: string; blocked: boolean;
};
type Msg = { id: string; body: string; createdAt: string; mine: boolean };

const fmtTime = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });
const fmtShort = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "short" });
const fmtDay = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" });
const STORE = "hb-chat";

function when(iso: string) {
  const d = new Date(iso);
  return fmtDay.format(d) === fmtDay.format(new Date()) ? fmtTime.format(d) : fmtShort.format(d);
}

export function ChatWidget({ initialUnread }: { initialUnread: number }) {
  const pathname = usePathname();
  const hidden = pathname.startsWith("/mesajlar");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [unread, setUnread] = useState(initialUnread);
  const [convs, setConvs] = useState<Conv[] | null>(null);
  const [failed, setFailed] = useState(false);
  const barRef = useRef<HTMLButtonElement>(null);

  // Sayfa geçişlerinde açık/kapalı durumu ve açık konuşma korunur
  useEffect(() => {
    try {
      const s = JSON.parse(sessionStorage.getItem(STORE) ?? "null");
      if (s?.open) setOpen(true);
      if (typeof s?.active === "string") setActive(s.active);
    } catch {}
  }, []);
  useEffect(() => {
    try { sessionStorage.setItem(STORE, JSON.stringify({ open, active })); } catch {}
  }, [open, active]);

  const loadList = useCallback(async () => {
    try {
      const r = await fetch("/api/sohbet", { cache: "no-store" });
      if (!r.ok) { setFailed(true); return; }
      const d: { conversations: Conv[]; unread: number } = await r.json();
      setConvs(d.conversations); setUnread(d.unread); setFailed(false);
    } catch { setFailed(true); }
  }, []);

  // Açıkken liste 10 sn'de bir, kapalıyken yalnızca okunmamış sayısı 30 sn'de bir yenilenir
  useEffect(() => {
    if (hidden) return;
    if (open) {
      loadList();
      const t = setInterval(() => { if (!document.hidden) loadList(); }, 10000);
      return () => clearInterval(t);
    }
    const tick = async () => {
      if (document.hidden) return;
      try { const r = await fetch("/api/bildirim", { cache: "no-store" }); if (r.ok) setUnread((await r.json()).unread ?? 0); } catch {}
    };
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, [open, hidden, loadList]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); barRef.current?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (hidden) return null;
  const conv = active ? convs?.find((c) => c.id === active) : undefined;

  return (
    <div className={`chatdock ${open ? "is-open" : ""}`}>
      {open && (
        <section id="chat-panel" className="chatpanel" role="dialog" aria-label="Mesajlar">
          <div className="chat-h">
            {active ? (
              <button type="button" className="chat-icon" onClick={() => { setActive(null); loadList(); }} aria-label="Konuşmalara dön">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            ) : null}
            <div className="chat-title">
              {active && conv ? (
                <>
                  <strong>{conv.other}</strong>
                  <Link href={`/ilan/${conv.listingId}`} className="chat-sub">#{conv.listingId} · {conv.listingTitle}</Link>
                </>
              ) : <strong>Mesajlar</strong>}
            </div>
            {active && <Link href={`/mesajlar/${active}`} className="chat-icon" aria-label="Tam ekranda aç" title="Tam ekranda aç (iş anlaşması ve değerlendirme)">
              <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>}
            <button type="button" className="chat-icon" onClick={() => { setOpen(false); barRef.current?.focus(); }} aria-label="Küçült">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
          {active ? (
            <ChatThread key={active} id={active} blocked={!!conv?.blocked} onSent={loadList} />
          ) : (
            <div className="chat-list">
              {convs === null && !failed && <p className="chat-empty">Yükleniyor…</p>}
              {failed && convs === null && <p className="chat-empty">Mesajlar yüklenemedi. <button type="button" className="linkbtn" onClick={loadList}>Tekrar dene</button></p>}
              {convs?.length === 0 && (
                <p className="chat-empty"><strong>Henüz mesajınız yok</strong>Bir ilana mesaj gönderdiğinizde konuşmalar burada görünür.</p>
              )}
              {convs?.map((c) => (
                <button key={c.id} type="button" className={`chat-conv ${c.unread ? "unread" : ""}`} onClick={() => setActive(c.id)}>
                  <span className="chat-av" aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {c.thumb ? <img src={c.thumb} alt="" loading="lazy" /> : c.other.slice(0, 1).toLocaleUpperCase("tr-TR")}
                  </span>
                  <span className="chat-conv-b">
                    <span className="chat-conv-top"><span className="who">{c.other}</span><time dateTime={c.at}>{when(c.at)}</time></span>
                    <span className="chat-conv-sub">{c.listingTitle}</span>
                    <span className="chat-conv-snip">{c.lastMine ? "Siz: " : ""}{c.last}</span>
                  </span>
                  {c.unread && <span className="chat-dot"><span className="sr-only">okunmamış</span></span>}
                </button>
              ))}
            </div>
          )}
        </section>
      )}
      <button ref={barRef} type="button" className="chatbar" aria-expanded={open} aria-controls="chat-panel"
        onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
        <span>Mesajlar</span>
        {unread > 0 && <span className="badge-count" aria-label={`${unread} okunmamış konuşma`}>{unread}</span>}
        <svg className="chatbar-caret" viewBox="0 0 24 24" width="16" height="16" aria-hidden><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
    </div>
  );
}

function ChatThread({ id, blocked, onSent }: { id: string; blocked: boolean; onSent: () => void }) {
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const lastRef = useRef<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const poll = useCallback(async () => {
    try {
      const qs = lastRef.current ? `?after=${encodeURIComponent(lastRef.current)}` : "";
      const r = await fetch(`/api/mesajlar/${encodeURIComponent(id)}${qs}`, { cache: "no-store" });
      if (!r.ok) { if (lastRef.current === null) setErr("Konuşma açılamadı."); return; }
      const d: { messages: Msg[] } = await r.json();
      setMsgs((prev) => {
        const base = prev ?? [];
        const seen = new Set(base.map((m) => m.id));
        const add = d.messages.filter((m) => !seen.has(m.id));
        return add.length || !prev ? [...base, ...add] : prev;
      });
      if (d.messages.length) {
        // Karşı taraftan yeni mesaj okundu sayıldı: liste ve rozet güncellensin
        if (d.messages.some((m) => !m.mine)) onSent();
        lastRef.current = d.messages.at(-1)!.createdAt;
      }
    } catch {}
  }, [id, onSent]);

  useEffect(() => {
    poll();
    const t = setInterval(() => { if (!document.hidden) poll(); }, 4000);
    inputRef.current?.focus();
    return () => clearInterval(t);
  }, [poll]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs?.length]);

  async function send() {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true); setErr(null);
    const fd = new FormData();
    fd.set("body", body);
    try {
      const res = await sendMessageAction(id, undefined, fd);
      if (res?.error) setErr(res.error);
      else { setText(""); await poll(); onSent(); }
    } catch { setErr("Mesaj gönderilemedi. Bağlantınızı kontrol edin."); }
    setSending(false);
    inputRef.current?.focus();
  }

  let lastDay = "";
  return (
    <>
      <div className="chat-msgs" ref={listRef} aria-live="polite">
        {msgs === null && !err && <p className="chat-empty">Yükleniyor…</p>}
        {msgs?.length === 0 && <p className="chat-empty">Henüz mesaj yok.</p>}
        {msgs?.map((m) => {
          const d = new Date(m.createdAt);
          const day = fmtDay.format(d);
          const sep = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id} style={{ display: "contents" }}>
              {sep && <div className="daysep">{day}</div>}
              <div className={`msg ${m.mine ? "mine" : ""}`}>{m.body}<time dateTime={m.createdAt}>{fmtTime.format(d)}</time></div>
            </div>
          );
        })}
      </div>
      {err && <div className="chat-err" role="alert">{err}</div>}
      {blocked ? (
        <div className="chat-compose"><span className="muted small">Bu kullanıcı askıya alındığı için mesaj gönderilemiyor.</span></div>
      ) : (
        <form className="chat-compose" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <label htmlFor="chat-input" className="sr-only">Mesaj</label>
          <textarea id="chat-input" ref={inputRef} rows={1} maxLength={2000} value={text} placeholder="Mesaj yazın…"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
          <button type="submit" className="chat-send" disabled={sending || !text.trim()} aria-label="Gönder">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden><path d="M4 12l16-8-6 16-2.5-6.5z" fill="currentColor" /></svg>
          </button>
        </form>
      )}
    </>
  );
}
