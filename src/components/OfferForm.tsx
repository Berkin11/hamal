"use client";
import { useActionState } from "react";
import { submitOfferAction } from "@/app/actions/jobs";
import { FormAlert } from "./Field";
import { SubmitButton } from "./SubmitButton";

export function OfferForm({ listingId, initial }: { listingId: number; initial?: { price: number; note: string | null } }) {
  const [state, action] = useActionState(submitOfferAction.bind(null, listingId), undefined);
  return (
    <form action={action} style={{ display: "grid", gap: 8 }}>
      <FormAlert state={state} />
      <label htmlFor="offer-price" className="small" style={{ fontWeight: 600 }}>Teklifiniz (TL)</label>
      <input id="offer-price" name="price" className="input num" inputMode="numeric" pattern="[0-9]*" maxLength={8} required
        defaultValue={state?.values?.price ?? initial?.price ?? ""} placeholder="örn. 4500" />
      <label htmlFor="offer-note" className="sr-only">Not</label>
      <textarea id="offer-note" name="note" className="textarea" rows={3} maxLength={1000}
        defaultValue={state?.values?.note ?? initial?.note ?? ""} placeholder="Ne zaman başlayabilirsiniz, malzeme dahil mi, kaç kişi gelirsiniz…" />
      <SubmitButton className="btn btn-primary btn-block" pendingText="Gönderiliyor…">{initial ? "Teklifi güncelle" : "Teklif ver"}</SubmitButton>
    </form>
  );
}
