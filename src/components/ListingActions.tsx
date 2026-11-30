"use client";
import { useActionState, useState, useTransition } from "react";
import { revealPhoneAction, reportListingAction } from "@/app/actions/listings";
import { startConversationAction } from "@/app/actions/messages";
import { FormAlert } from "./Field";
import { SubmitButton } from "./SubmitButton";
import { REPORT_REASONS } from "@/lib/constants";

export function PhoneReveal({ listingId, masked }: { listingId: number; masked: string }) {
  const [phone, setPhone] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (phone) {
    const d = phone.slice(-10);
    const pretty = `0 (${d.slice(0, 3)}) ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8)}`;
    return <a className="phone num" href={`tel:+90${d}`}>{pretty}</a>;
  }
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span className="phone num">{masked}</span>
        <button type="button" className="btn btn-sm" disabled={pending}
          onClick={() => start(async () => {
            const r = await revealPhoneAction(listingId);
            if (r.phone) setPhone(r.phone); else setErr(r.error ?? "Gösterilemedi.");
          })}>
          {pending ? "…" : "Numarayı göster"}
        </button>
      </div>
      {err && <p className="err small" role="alert" style={{ margin: "6px 0 0" }}>{err}</p>}
    </div>
  );
}

export function MessageBox({ listingId, placeholder }: { listingId: number; placeholder: string }) {
  const [state, action] = useActionState(startConversationAction.bind(null, listingId), undefined);
  return (
    <form action={action} style={{ display: "grid", gap: 8 }}>
      <FormAlert state={state} />
      <label htmlFor="msg" className="sr-only">Mesajınız</label>
      <textarea id="msg" name="body" className="textarea" rows={4} maxLength={2000} required placeholder={placeholder} defaultValue={state?.values?.body} />
      <SubmitButton className="btn btn-primary btn-block" pendingText="Gönderiliyor…">Mesaj gönder</SubmitButton>
    </form>
  );
}

export function ReportForm({ listingId }: { listingId: number }) {
  const [state, action] = useActionState(reportListingAction.bind(null, listingId), undefined);
  if (state?.ok) return <div className="alert alert-ok" role="status" style={{ margin: 0 }}>{state.ok}</div>;
  return (
    <details className="report">
      <summary>Bu ilanı şikayet et</summary>
      <form action={action} style={{ display: "grid", gap: 8 }}>
        <FormAlert state={state} />
        <label htmlFor="reason" className="sr-only">Şikayet nedeni</label>
        <select id="reason" name="reason" className="select" defaultValue="" required>
          <option value="" disabled>Neden seçin</option>
          {REPORT_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <label htmlFor="details" className="sr-only">Açıklama</label>
        <textarea id="details" name="details" className="textarea" rows={3} maxLength={1000} placeholder="Açıklama (isteğe bağlı)" />
        <SubmitButton className="btn btn-sm btn-danger" pendingText="Gönderiliyor…">Şikayeti gönder</SubmitButton>
      </form>
    </details>
  );
}
