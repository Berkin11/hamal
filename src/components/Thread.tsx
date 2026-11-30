"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { sendMessageAction } from "@/app/actions/messages";
import { SubmitButton } from "./SubmitButton";

type Msg = { id: string; body: string; createdAt: string; mine: boolean };

const fmtTime = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit" });
const fmtDay = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" });

export function Thread({ conversationId, initial, canSend, disabledReason }: { conversationId: string; initial: Msg[]; canSend: boolean; disabledReason?: string }) {
  const [msgs, setMsgs] = useState<Msg[]>(initial);
  const [state, action] = useActionState(sendMessageAction.bind(null, conversationId), undefined);
  const listRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const lastRef = useRef<string | null>(initial.at(-1)?.createdAt ?? null);

  async function poll() {
    try {
      const qs = lastRef.current ? `?after=${encodeURIComponent(lastRef.current)}` : "";
      const r = await fetch(`/api/mesajlar/${encodeURIComponent(conversationId)}${qs}`, { cache: "no-store" });
      if (!r.ok) return;
      const data: { messages: Msg[] } = await r.json();
      if (data.messages.length) {
        setMsgs((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...data.messages.filter((m) => !seen.has(m.id))];
        });
        lastRef.current = data.messages.at(-1)!.createdAt;
      }
    } catch {}
  }

  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) poll(); }, 4000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  useEffect(() => {
    if (state?.ok) { formRef.current?.reset(); poll(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [msgs.length]);

  let lastDay = "";
  return (
    <>
      <div className="msgs" ref={listRef} aria-live="polite">
        {msgs.length === 0 && <p className="muted small" style={{ textAlign: "center" }}>Henüz mesaj yok.</p>}
        {msgs.map((m) => {
          const d = new Date(m.createdAt);
          const day = fmtDay.format(d);
          const sep = day !== lastDay;
          lastDay = day;
          return (
            <div key={m.id} style={{ display: "contents" }}>
              {sep && <div className="daysep">{day}</div>}
              <div className={`msg ${m.mine ? "mine" : ""}`}>
                {m.body}
                <time dateTime={m.createdAt}>{fmtTime.format(d)}</time>
              </div>
            </div>
          );
        })}
      </div>
      {canSend ? (
        <form ref={formRef} action={action} className="composer"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && (e.target as HTMLElement).tagName === "TEXTAREA") {
              e.preventDefault();
              formRef.current?.requestSubmit();
            }
          }}>
          <label htmlFor="body" className="sr-only">Mesaj</label>
          <textarea id="body" name="body" className="textarea" maxLength={2000} required placeholder="Mesajınızı yazın… (Enter: gönder, Shift+Enter: yeni satır)" />
          <SubmitButton pendingText="…">Gönder</SubmitButton>
        </form>
      ) : (
        <div className="composer"><span className="muted small">{disabledReason}</span></div>
      )}
      {state?.error && <div className="alert alert-error" role="alert" style={{ margin: 10 }}>{state.error}</div>}
    </>
  );
}
