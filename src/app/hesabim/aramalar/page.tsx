import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { formatShortDate } from "@/lib/format";
import { MAX_SAVED_SEARCHES } from "@/lib/constants";
import { updateSavedSearchAction, deleteSavedSearchAction } from "@/app/actions/profile";
import { SubmitButton, ConfirmSubmit } from "@/components/SubmitButton";
import { PushToggle } from "@/components/pwa/PushToggle";

export const metadata = { title: "Kayıtlı aramalar" };

function Toggle({ id, field, on, label }: { id: string; field: "emailEnabled" | "pushEnabled"; on: boolean; label: string }) {
  return (
    <form action={updateSavedSearchAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={on ? "0" : "1"} />
      <SubmitButton className={`btn btn-sm ${on ? "btn-dark" : ""}`} aria-pressed={on}>{label}: {on ? "Açık" : "Kapalı"}</SubmitButton>
    </form>
  );
}

export default async function SavedSearches() {
  const me = await requireUser();
  const list = await db.savedSearch.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="page-title">Kayıtlı aramalar</h1>
      <div className="box box-b" style={{ marginBottom: 12, display: "grid", gap: 8 }}>
        <p className="small" style={{ margin: 0 }}>
          İlan arama sayfasında <strong>&quot;Bu aramayı kaydet&quot;</strong> ile en fazla {MAX_SAVED_SEARCHES} arama kaydedebilirsiniz.
          Uygun yeni ilanlar <strong>günde bir kez e-posta özeti</strong> olarak gönderilir; telefon bildirimleri açıksa anında haber verilir.
        </p>
        <PushToggle />
      </div>
      <div className="box">
        {list.length === 0 ? (
          <div className="empty"><strong>Kayıtlı aramanız yok</strong><Link href="/ilanlar">İlan aramaya başlayın</Link></div>
        ) : (
          <table className="table">
            <thead><tr><th>Arama</th><th>Bildirim</th><th /></tr></thead>
            <tbody>
              {list.map((s) => (
                <tr key={s.id}>
                  <td><Link href={`/ilanlar?${s.query}`}>{s.name}</Link><div className="small muted">Kaydedildi: {formatShortDate(s.createdAt)}</div></td>
                  <td><div className="actions" style={{ justifyContent: "flex-start" }}>
                    <Toggle id={s.id} field="emailEnabled" on={s.emailEnabled} label="E-posta" />
                    <Toggle id={s.id} field="pushEnabled" on={s.pushEnabled} label="Telefon" />
                  </div></td>
                  <td><form action={deleteSavedSearchAction} className="actions"><input type="hidden" name="id" value={s.id} /><ConfirmSubmit message="Aramayı sil">Sil</ConfirmSubmit></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
