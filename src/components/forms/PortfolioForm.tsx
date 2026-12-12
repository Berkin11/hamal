"use client";
import { useActionState, useRef, useState } from "react";
import { addPortfolioAction } from "@/app/actions/profile";
import { FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";
import { resizeInputImages } from "@/components/resizeImages";
import { useFormKey } from "@/components/useFormKey";

export function PortfolioForm({ remaining }: { remaining: number }) {
  const [state, action] = useActionState(addPortfolioAction, undefined);
  const formKey = useFormKey(state);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [bytes, setBytes] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const tooMany = count > remaining;
  const tooBig = bytes > 4_000_000;
  return (
    <form key={formKey} action={action} className="box-b" style={{ display: "grid", gap: 12 }}>
      <FormAlert state={state} />
      <div className="form-grid">
        <div className="field">
          <label htmlFor="pf-images">Fotoğraflar (en fazla {remaining} adet daha)</label>
          <input ref={ref} id="pf-images" name="images" type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            onChange={async (e) => { const i = e.currentTarget; setCount(i.files?.length ?? 0); setBusy(true); setBytes(await resizeInputImages(i)); setBusy(false); }} />
          {tooMany && <span className="err">En fazla {remaining} fotoğraf seçebilirsiniz.</span>}
          {tooBig && <span className="err">Toplam boyut çok büyük; daha az fotoğraf seçin.</span>}
        </div>
        <div className="field">
          <label htmlFor="pf-kind">Fotoğraf türü</label>
          <select id="pf-kind" name="kind" className="select" defaultValue="normal">
            <option value="normal">Bitmiş iş</option>
            <option value="once">Önce (işten önce)</option>
            <option value="sonra">Sonra (işten sonra)</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="pf-caption">Kısa açıklama (isteğe bağlı)</label>
          <input id="pf-caption" name="caption" className="input" maxLength={120} placeholder="örn. Kadıköy 3+1 salon — saten alçı ve boya" />
        </div>
      </div>
      <div><SubmitButton disabled={busy || tooMany || tooBig || !count} pendingText="Yükleniyor…">{busy ? "Hazırlanıyor…" : "Portfolyoya ekle"}</SubmitButton></div>
    </form>
  );
}
