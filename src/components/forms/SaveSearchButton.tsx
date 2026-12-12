"use client";
import { useActionState } from "react";
import { saveSearchAction } from "@/app/actions/profile";
import { SubmitButton } from "@/components/SubmitButton";

export function SaveSearchButton({ qs }: { qs: string }) {
  const [state, action] = useActionState(saveSearchAction, undefined);
  if (state?.ok) return <span className="small" style={{ color: "var(--ok)" }} role="status">✓ {state.ok}</span>;
  return (
    <form action={action} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <input type="hidden" name="qs" value={qs} />
      <SubmitButton className="btn btn-sm" pendingText="…">🔔 Bu aramayı kaydet</SubmitButton>
      {state?.error && <span className="err small" role="alert">{state.error}</span>}
    </form>
  );
}
