"use client";
import { useActionState } from "react";
import { saveReviewAction } from "@/app/actions/reviews";
import { FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";

export function ReviewForm({ userId, initial }: { userId: string; initial?: { rating: number; comment: string | null } }) {
  const [state, action] = useActionState(saveReviewAction.bind(null, userId), undefined);
  return (
    <form action={action} className="box-b" style={{ display: "grid", gap: 10 }}>
      <FormAlert state={state} />
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="small" style={{ fontWeight: 600, marginBottom: 4 }}>Puanınız</legend>
        <div className="rate-input">
          {[5, 4, 3, 2, 1].map((n) => (
            <span key={n} style={{ display: "contents" }}>
              <input type="radio" id={`r${n}`} name="rating" value={n} defaultChecked={initial?.rating === n} required />
              <label htmlFor={`r${n}`} title={`${n} yıldız`}>★<span className="sr-only">{n} yıldız</span></label>
            </span>
          ))}
        </div>
      </fieldset>
      <label htmlFor="comment" className="sr-only">Yorum</label>
      <textarea id="comment" name="comment" className="textarea" rows={3} maxLength={500} defaultValue={initial?.comment ?? ""} placeholder="Deneyiminizi kısaca anlatın (isteğe bağlı)" />
      <div><SubmitButton className="btn btn-dark" pendingText="Kaydediliyor…">{initial ? "Değerlendirmeyi güncelle" : "Değerlendir"}</SubmitButton></div>
    </form>
  );
}
