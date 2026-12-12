import { NextResponse, type NextRequest } from "next/server";

/**
 * Her istek için nonce üreten Content-Security-Policy.
 * Next.js istek başlığındaki CSP'den nonce'u okuyup kendi script etiketlerine ekler.
 */
export function middleware(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV !== "production";

  let imgExtra = "";
  const pub = process.env.S3_PUBLIC_URL;
  if (pub) {
    try {
      imgExtra = " " + new URL(pub).origin;
    } catch {}
  }

  if (process.env.BLOB_READ_WRITE_TOKEN && !pub) imgExtra += " https://*.public.blob.vercel-storage.com";

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${imgExtra}`,
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(!dev && (process.env.APP_URL ?? "").startsWith("https://") ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const reqHeaders = new Headers(req.headers);
  reqHeaders.set("x-nonce", nonce);
  reqHeaders.set("Content-Security-Policy", csp);

  const res = NextResponse.next({ request: { headers: reqHeaders } });
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = {
  matcher: [
    {
      source: "/((?!api/img|api/cron|_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|icons/|img/|sw.js|manifest.webmanifest|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
