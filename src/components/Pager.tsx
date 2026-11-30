import Link from "next/link";

export function Pager({ page, pages, href }: { page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null;
  const nums = new Set<number>([1, pages, page - 2, page - 1, page, page + 1, page + 2]);
  const list = [...nums].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  list.forEach((n, i) => {
    if (i > 0 && n - list[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return (
    <nav className="pager" aria-label="Sayfalar">
      {page > 1 && <Link href={href(page - 1)} rel="prev">‹ Önceki</Link>}
      {out.map((n, i) =>
        n === "gap" ? <span key={`g${i}`} aria-hidden="true">…</span> : n === page ? (
          <span key={n} className="cur" aria-current="page">{n}</span>
        ) : (
          <Link key={n} href={href(n)}>{n}</Link>
        ),
      )}
      {page < pages && <Link href={href(page + 1)} rel="next">Sonraki ›</Link>}
    </nav>
  );
}
