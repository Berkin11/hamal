"use client";
import { useFormKey } from "@/components/useFormKey";
import { useActionState, useState } from "react";
import { Field, FormAlert } from "@/components/Field";
import { SubmitButton } from "@/components/SubmitButton";
import { resizeInputImages } from "@/components/resizeImages";
import { CITIES, MAX_IMAGES, PRICE_TYPES } from "@/lib/constants";
import { CategoryOptions } from "@/components/CategoryOptions";
import { districtsOf, isValidDistrict } from "@/lib/locations";
import type { FormState } from "@/app/actions/types";

type Props = {
  /** Düzenlemede sabit tür; yeni ilanda kullanıcı seçer */
  type?: "JOB" | "SERVICE";
  action: (state: FormState, fd: FormData) => Promise<FormState>;
  initial?: Record<string, string>;
  existingImages?: { key: string; url: string }[];
  hasPhone: boolean;
  submitLabel: string;
};

export function ListingForm({ type, action, initial = {}, existingImages = [], hasPhone, submitLabel }: Props) {
  const [state, formAction] = useActionState(action, undefined);
  const formKey = useFormKey(state);
  const v = { ...initial, ...(state?.values ?? {}) };
  const f = state?.fields ?? {};
  const [priceType, setPriceType] = useState(v.priceType ?? "DAILY");
  const [desc, setDesc] = useState(v.description ?? "");
  const [fileCount, setFileCount] = useState(0);
  const [fileBytes, setFileBytes] = useState(0);
  const [resizing, setResizing] = useState(false);
  const tooBig = fileBytes > 4_000_000;
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const remaining = existingImages.length - removed.size;
  const [kind, setKind] = useState<"JOB" | "SERVICE">((type ?? (v.type as "JOB" | "SERVICE")) || "JOB");
  const isJob = kind === "JOB";
  const [city, setCity] = useState(v.city ?? "");
  const [district, setDistrict] = useState(v.city && v.district && isValidDistrict(v.city, v.district) ? v.district : "");
  const legacyDistrict = v.district && !(v.city && isValidDistrict(v.city, v.district)) ? v.district : null;
  const [offers, setOffers] = useState(v.acceptsOffers === "on");
  const inv = (k: string) => (f[k] ? { "aria-invalid": true as const, "aria-describedby": `${k}-err` } : {});
  const hasErrors = !!state?.error || Object.keys(f).length > 0;

  return (
    <form key={formKey} action={formAction} className="box-b" style={{ display: "grid", gap: 16 }}>
      <FormAlert state={state} />
      {hasErrors && !state?.error && (
        <div className="alert alert-error" role="alert">
          Formda düzeltilmesi gereken alanlar var.{fileCount > 0 || f.images ? " Seçtiğiniz fotoğrafları yeniden eklemeniz gerekebilir." : ""}
        </div>
      )}

      {type ? (
        <input type="hidden" name="type" value={type} />
      ) : (
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="req" style={{ fontWeight: 600, fontSize: 13, marginBottom: 6 }}>Ne için ilan veriyorsunuz?</legend>
          <div className="rolepick">
            <label>
              <input type="radio" name="type" value="JOB" checked={kind === "JOB"} onChange={() => setKind("JOB")} />
              <div className="card"><strong>Eleman arıyorum</strong><span>Bir işim var; usta, hamal ya da işçi arıyorum.</span></div>
            </label>
            <label>
              <input type="radio" name="type" value="SERVICE" checked={kind === "SERVICE"} onChange={() => setKind("SERVICE")} />
              <div className="card"><strong>Hizmet veriyorum</strong><span>Usta ya da hamalım; hizmetimi ilan edip iş arıyorum.</span></div>
            </label>
          </div>
          {f.type && <span className="err" role="alert">{f.type}</span>}
        </fieldset>
      )}

      <div className="form-grid">
        <Field label="İlan başlığı" htmlFor="title" error={f.title} required className="full"
          hint={isJob ? "örn. Kadıköy'de 3+1 daire boya badana yaptırılacak" : "örn. 15 yıllık boya ustası — iç/dış cephe, Avrupa yakası"}>
          <input id="title" name="title" className="input" maxLength={90} defaultValue={v.title} {...inv("title")} />
        </Field>
        <Field label="Kategori" htmlFor="category" error={f.category} required>
          <select id="category" name="category" className="select" defaultValue={v.category ?? ""} {...inv("category")}>
            <option value="" disabled>Seçin</option>
            <CategoryOptions />
          </select>
        </Field>
        <div />
        <Field label="İl" htmlFor="city" error={f.city} required>
          <select id="city" name="city" className="select" value={city} onChange={(e) => { setCity(e.target.value); setDistrict(""); }} {...inv("city")}>
            <option value="" disabled>Seçin</option>
            {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="İlçe" htmlFor="district" error={f.district}
          hint={legacyDistrict ? `Önceki kayıt: "${legacyDistrict}". Lütfen listeden seçin.` : "Mesafe araması ilçe merkezine göre yapılır."}>
          <select id="district" name="district" className="select" value={district} onChange={(e) => setDistrict(e.target.value)} disabled={!city} {...inv("district")}>
            <option value="">{city ? "İlçe seçin (isteğe bağlı)" : "Önce il seçin"}</option>
            {city && districtsOf(city).map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </Field>
      </div>

      <div className="formsec">
        <h3>Ücret</h3>
        {isJob && (
          <label className="check" style={{ marginBottom: 12 }}>
            <input type="checkbox" name="acceptsOffers" checked={offers} onChange={(e) => setOffers(e.target.checked)} />
            <span>
              <strong>Ustalardan fiyat teklifi al</strong>
              <span className="muted"> — Usta ve hamallar bu ilana fiyat teklifi gönderebilir, siz karşılaştırıp birini seçersiniz. Ücret alanını boş bırakabilirsiniz.</span>
            </span>
          </label>
        )}
        <div className="form-grid">
          <div className="field">
            <span className="lbl req">Ücret tipi</span>
            <div className="seg" role="radiogroup" aria-label="Ücret tipi">
              {Object.entries(PRICE_TYPES).map(([k, label]) => (
                <label key={k}>
                  <input type="radio" name="priceType" value={k} checked={priceType === k} onChange={() => setPriceType(k)} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            {f.priceType && <span className="err" role="alert">{f.priceType}</span>}
          </div>
          <Field label={isJob ? "Verilecek ücret (TL)" : "İstenen ücret (TL)"} htmlFor="price" error={f.price}
            hint={priceType === "NEGOTIABLE" ? "Pazarlıklı ilanlarda ücret gösterilmez." : isJob && offers ? "İsteğe bağlı: tahmini bütçenizi yazabilirsiniz." : "Kişi başı tutarı yazın."}>
            <input id="price" name="price" className="input num" inputMode="numeric" pattern="[0-9]*" maxLength={7}
              disabled={priceType === "NEGOTIABLE"} defaultValue={v.price} {...inv("price")} />
          </Field>
        </div>
      </div>

      <div className="formsec">
        <h3>{isJob ? "İşin detayları" : "Hizmet detayları"}</h3>
        <div className="form-grid">
          {isJob ? (
            <>
              <Field label="İş tarihi" htmlFor="workDate" error={f.workDate} hint="Belli değilse boş bırakın.">
                <input id="workDate" name="workDate" type="date" className="input" defaultValue={v.workDate} {...inv("workDate")} />
              </Field>
              <Field label="Kaç kişi gerekli?" htmlFor="workersNeeded" error={f.workersNeeded}>
                <input id="workersNeeded" name="workersNeeded" type="number" min={1} max={100} className="input num" defaultValue={v.workersNeeded} {...inv("workersNeeded")} />
              </Field>
              <Field label="Kat" htmlFor="floor" error={f.floor} hint="Zemin için 0, bodrum için -1">
                <input id="floor" name="floor" type="number" min={-5} max={60} className="input num" defaultValue={v.floor} {...inv("floor")} />
              </Field>
              <div className="field">
                <span className="lbl">Asansör</span>
                <div className="seg">
                  {[["", "Belirtilmedi"], ["yes", "Var"], ["no", "Yok"]].map(([val, l]) => (
                    <label key={val}><input type="radio" name="hasElevator" value={val} defaultChecked={(v.hasElevator ?? "") === val} /><span>{l}</span></label>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <Field label="Deneyim (yıl)" htmlFor="experience" error={f.experience}>
                <input id="experience" name="experience" type="number" min={0} max={60} className="input num" defaultValue={v.experience} {...inv("experience")} />
              </Field>
              <div className="field">
                <span className="lbl">Kendi aracınız var mı?</span>
                <div className="seg">
                  {[["", "Belirtilmedi"], ["yes", "Araçlıyım"], ["no", "Araçsızım"]].map(([val, l]) => (
                    <label key={val}><input type="radio" name="hasVehicle" value={val} defaultChecked={(v.hasVehicle ?? "") === val} /><span>{l}</span></label>
                  ))}
                </div>
              </div>
              <Field label="Müsaitlik" htmlFor="availability" error={f.availability} hint="örn. Hafta içi her gün, 08:00–20:00" className="full">
                <input id="availability" name="availability" className="input" maxLength={120} defaultValue={v.availability} {...inv("availability")} />
              </Field>
            </>
          )}
          <Field label="Açıklama" htmlFor="description" error={f.description} required className="full"
            hint={`${desc.length}/4000 — ${isJob ? "İşin kapsamı (m², oda sayısı, ağır parçalar), malzemeyi kimin alacağı, ilçe (tam adres yazmayın), çalışma saatleri…" : "Hangi işleri yaptığınız, malzeme temin edip etmediğiniz, ekip olup olmadığınız, çalıştığınız bölgeler…"}`}>
            <textarea id="description" name="description" className="textarea" rows={8} maxLength={4000}
              value={desc} onChange={(e) => setDesc(e.target.value)} {...inv("description")} />
          </Field>
        </div>
      </div>

      <div className="formsec">
        <h3>Fotoğraflar</h3>
        {existingImages.length > 0 && (
          <div className="imgpick" style={{ marginBottom: 10 }}>
            {existingImages.map((img) => (
              <label key={img.key} className="it">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.url} alt="" style={{ aspectRatio: "4/3", objectFit: "cover", opacity: removed.has(img.key) ? 0.35 : 1 }} />
                <span className="check">
                  <input type="checkbox" name="removeImage" value={img.key} checked={removed.has(img.key)}
                    onChange={(e) => {
                      const n = new Set(removed);
                      if (e.target.checked) n.add(img.key); else n.delete(img.key);
                      setRemoved(n);
                    }} />
                  Kaldır
                </span>
              </label>
            ))}
          </div>
        )}
        <Field label={`Fotoğraf ekle (en fazla ${MAX_IMAGES - remaining} adet daha, her biri en çok 5 MB)`} htmlFor="images" error={f.images}
          hint="JPG, PNG, WEBP veya HEIC. Konum bilgisi gibi üst veriler otomatik silinir.">
          <input id="images" name="images" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple
            onChange={async (e) => {
              const input = e.currentTarget;
              setFileCount(input.files?.length ?? 0);
              setResizing(true);
              setFileBytes(await resizeInputImages(input));
              setResizing(false);
            }} {...inv("images")} />
        </Field>
        {fileCount > MAX_IMAGES - remaining && <p className="err small">En fazla {MAX_IMAGES - remaining} fotoğraf seçebilirsiniz.</p>}
        {resizing && <p className="small muted">Fotoğraflar hazırlanıyor…</p>}
        {tooBig && !resizing && <p className="err small">Seçilen fotoğrafların toplam boyutu çok büyük (en fazla 4 MB). Daha az fotoğraf seçin.</p>}
      </div>

      <div className="formsec">
        <h3>İletişim</h3>
        <label className="check">
          <input type="checkbox" name="showPhone" defaultChecked={v.showPhone === "on"} disabled={!hasPhone} />
          <span>
            Telefon numaram ilanda gösterilsin <span className="muted">(yalnızca üye girişi yapmış kişiler &quot;Numarayı göster&quot; ile görebilir)</span>
            {!hasPhone && <><br /><span className="muted">Bunun için önce <a href="/hesabim/ayarlar">profilinize telefon ekleyin</a>.</span></>}
          </span>
        </label>
      </div>

      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", borderTop: "1px solid var(--line-2)", paddingTop: 16 }}>
        <SubmitButton pendingText="Kaydediliyor…" disabled={fileCount > MAX_IMAGES - remaining || resizing || tooBig}>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
