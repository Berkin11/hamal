import "server-only";
import nodemailer from "nodemailer";
import { SITE_NAME } from "./constants";

function appUrl() {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

// Kopyala-yapıştırda araya karışan boşlukları temizle
const env = (k: string) => (process.env[k] ?? "").trim();

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;
function getTransport() {
  const host = env("SMTP_HOST");
  if (!host) return null;
  if (!transporter) {
    const port = Number(env("SMTP_PORT") || 465);
    const user = env("SMTP_USER");
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass: env("SMTP_PASS") } : undefined,
    });
  }
  return transporter;
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

async function send(to: string, subject: string, text: string, html: string) {
  const t = getTransport();
  if (!t) {
    // SMTP ayarlanmamış: geliştirme ortamında linki konsola yaz
    console.warn(`[mail] SMTP_HOST ayarlı değil. "${subject}" e-postası gönderilemedi (${to}).\n${text}`);
    return;
  }
  console.log(`[mail] "${subject}" gönderiliyor`);
  await t.sendMail({ from: env("MAIL_FROM") || `${SITE_NAME} <no-reply@localhost>`, to, subject, text, html });
}

function layout(title: string, body: string, ctaText: string, ctaUrl: string) {
  return `<!doctype html><html><body style="margin:0;background:#f3f1ec;font-family:Arial,sans-serif;color:#1b2230">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table width="520" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #d9d5cc">
<tr><td style="background:#1b2230;padding:14px 20px;color:#f5b400;font-weight:bold;font-size:18px">${SITE_NAME}</td></tr>
<tr><td style="padding:24px 20px"><h1 style="font-size:18px;margin:0 0 12px">${esc(title)}</h1>
<p style="font-size:14px;line-height:1.5;margin:0 0 20px">${body}</p>
<a href="${esc(ctaUrl)}" style="display:inline-block;background:#f5b400;color:#1b2230;padding:10px 18px;text-decoration:none;font-weight:bold">${esc(ctaText)}</a>
<p style="font-size:12px;color:#6b6f78;margin:20px 0 0">Buton çalışmazsa bu adresi tarayıcınıza yapıştırın:<br>${esc(ctaUrl)}</p>
</td></tr></table></td></tr></table></body></html>`;
}

export async function sendVerificationEmail(to: string, name: string, token: string) {
  const url = `${appUrl()}/dogrula?token=${encodeURIComponent(token)}`;
  await send(
    to,
    `${SITE_NAME} hesabınızı doğrulayın`,
    `Merhaba ${name},\n\nHesabınızı etkinleştirmek için bu linke gidin (24 saat geçerli):\n${url}\n\nBu kaydı siz yapmadıysanız bu e-postayı yok sayın.`,
    layout(
      "E-posta adresinizi doğrulayın",
      `Merhaba ${esc(name)}, hesabınızı etkinleştirmek için aşağıdaki butona tıklayın. Link 24 saat geçerlidir. Bu kaydı siz yapmadıysanız bu e-postayı yok sayabilirsiniz.`,
      "Hesabımı doğrula",
      url,
    ),
  );
}

export async function sendAlreadyRegisteredEmail(to: string) {
  const url = `${appUrl()}/sifremi-unuttum`;
  await send(
    to,
    `${SITE_NAME} — bu e-posta zaten kayıtlı`,
    `Bu e-posta adresiyle yeni bir kayıt denemesi yapıldı ancak adresin zaten bir hesabı var.\nŞifrenizi hatırlamıyorsanız: ${url}\nBu denemeyi siz yapmadıysanız bir şey yapmanıza gerek yok.`,
    layout(
      "Bu e-posta zaten kayıtlı",
      "Bu adresle yeni bir kayıt denemesi yapıldı, fakat adresin zaten bir hesabı var. Şifrenizi hatırlamıyorsanız sıfırlayabilirsiniz. Bu denemeyi siz yapmadıysanız bir şey yapmanıza gerek yok.",
      "Şifremi sıfırla",
      url,
    ),
  );
}

export async function sendPasswordResetEmail(to: string, name: string, token: string) {
  const url = `${appUrl()}/sifre-sifirla?token=${encodeURIComponent(token)}`;
  await send(
    to,
    `${SITE_NAME} şifre sıfırlama`,
    `Merhaba ${name},\n\nŞifrenizi sıfırlamak için (1 saat geçerli):\n${url}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayın.`,
    layout(
      "Şifre sıfırlama",
      `Merhaba ${esc(name)}, şifrenizi sıfırlamak için aşağıdaki butona tıklayın. Link 1 saat geçerlidir. Bu isteği siz yapmadıysanız yok sayabilirsiniz.`,
      "Yeni şifre belirle",
      url,
    ),
  );
}

export type DigestSection = {
  name: string;
  query: string;
  items: { id: number; title: string; place: string; price: string }[];
};

export async function sendSavedSearchDigest(to: string, name: string, sections: DigestSection[]) {
  const base = appUrl();
  const total = sections.reduce((a, s) => a + s.items.length, 0);
  const text =
    `Merhaba ${name},\n\nKayıtlı aramalarınıza uyan ${total} yeni ilan var:\n\n` +
    sections
      .map((s) => `${s.name}\n` + s.items.map((i) => `- ${i.title} (${i.place}, ${i.price})\n  ${base}/ilan/${i.id}`).join("\n"))
      .join("\n\n") +
    `\n\nBu e-postaları almak istemiyorsanız: ${base}/hesabim/aramalar`;
  const body = sections
    .map(
      (s) => `<h2 style="font-size:15px;margin:18px 0 6px">${esc(s.name)}</h2>
<table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e9e5dc">` +
        s.items
          .map(
            (i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e9e5dc">
<a href="${esc(`${base}/ilan/${i.id}`)}" style="color:#1b4d9c;font-weight:bold;text-decoration:none">${esc(i.title)}</a><br>
<span style="font-size:12px;color:#646a74">${esc(i.place)} · ${esc(i.price)}</span></td></tr>`,
          )
          .join("") +
        `</table><p style="margin:6px 0 0;font-size:12px"><a href="${esc(`${base}/ilanlar?${s.query}`)}" style="color:#1b4d9c">Tüm sonuçları gör ›</a></p>`,
    )
    .join("");
  const html = `<!doctype html><html><body style="margin:0;background:#f3f1ec;font-family:Arial,sans-serif;color:#1b2230">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border:1px solid #d9d5cc">
<tr><td style="background:#1b2230;padding:14px 20px;color:#f5b400;font-weight:bold;font-size:18px">${SITE_NAME}</td></tr>
<tr><td style="padding:20px">
<p style="margin:0;font-size:14px">Merhaba ${esc(name)}, kayıtlı aramalarınıza uyan <strong>${total} yeni ilan</strong> var.</p>
${body}
<p style="font-size:12px;color:#6b6f78;margin:24px 0 0">Bu özet günde en fazla bir kez gönderilir. Kapatmak için <a href="${esc(`${base}/hesabim/aramalar`)}" style="color:#6b6f78">kayıtlı aramalar</a> sayfasını kullanın.</p>
</td></tr></table></td></tr></table></body></html>`;
  await send(to, `${total} yeni ilan kayıtlı aramalarınıza uyuyor`, text, html);
}
