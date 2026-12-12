import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

const SESSION_DAYS = 30;
const isProd = process.env.NODE_ENV === "production";
// __Host- öneki: yalnızca HTTPS, Path=/ ve Domain'siz çerezlere izin verir (alt alan adı saldırılarına karşı)
export const SESSION_COOKIE = isProd ? "__Host-hb_session" : "hb_session";

export async function createSession(userId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.session.create({ data: { id: sha256(token), userId, expiresAt } });
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async () => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const session = await db.session.findUnique({
    where: { id: sha256(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true, name: true, email: true, isAdmin: true,
          isCompany: true, companyName: true, taxNumber: true, teamSize: true, companyVerifiedAt: true, companyLogoKey: true,
          emailVerifiedAt: true, bannedAt: true, phone: true, city: true, bio: true, createdAt: true,
        },
      },
    },
  });
  if (!session || session.expiresAt < new Date() || session.user.bannedAt || !session.user.emailVerifiedAt) {
    return null;
  }
  return session.user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(next?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(next ? `/giris?next=${encodeURIComponent(next)}` : "/giris");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !user.isAdmin) redirect("/");
  return user;
}

/** Yalnızca site içi göreli yollara yönlendirmeye izin ver (açık yönlendirme açığına karşı). */
export function safeNext(next: unknown, fallback = "/"): string {
  if (typeof next !== "string") return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next.slice(0, 300);
}
