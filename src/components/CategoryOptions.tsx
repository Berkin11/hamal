import { CATEGORY_GROUPS } from "@/lib/constants";

export function CategoryOptions() {
  return (
    <>
      {CATEGORY_GROUPS.map((g) => (
        <optgroup key={g.id} label={g.name}>
          {g.items.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </optgroup>
      ))}
    </>
  );
}
