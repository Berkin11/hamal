import "server-only";
import { db } from "./db";
import { buildWhere, parseQueryString } from "./queries";
import { sendSavedSearchDigest, type DigestSection } from "./mail";
import { formatPrice } from "./format";

const MAX_EMAILS_PER_RUN = 300; // Gmail'in günlük ~500 sınırının altında kal (doğrulama e-postalarına yer bırak)

/** Kayıtlı aramalar için günlük e-posta özeti. Kullanıcı başına tek e-posta. */
export async function runSavedSearchDigest() {
  const startedAt = new Date();
  const searches = await db.savedSearch.findMany({
    where: { emailEnabled: true, user: { bannedAt: null, emailVerifiedAt: { not: null } } },
    orderBy: { lastEmailedAt: "asc" }, // en uzun süredir e-posta almayan önce
    select: { id: true, userId: true, name: true, query: true, lastEmailedAt: true, user: { select: { email: true, name: true } } },
    take: 3000,
  });
  const byUser = new Map<string, typeof searches>();
  for (const s of searches) byUser.set(s.userId, [...(byUser.get(s.userId) ?? []), s]);

  let sent = 0;
  let checked = 0;
  for (const [userId, list] of byUser) {
    if (sent >= MAX_EMAILS_PER_RUN) break;
    const sections: DigestSection[] = [];
    for (const s of list) {
      const where = buildWhere(parseQueryString(s.query));
      const items = await db.listing.findMany({
        where: { AND: [where, { createdAt: { gt: s.lastEmailedAt } }, { ownerId: { not: userId } }] },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, title: true, city: true, district: true, priceType: true, price: true, acceptsOffers: true },
      });
      if (items.length) {
        sections.push({
          name: s.name,
          query: s.query,
          items: items.map((l) => ({
            id: l.id,
            title: l.title,
            place: l.district ? `${l.city} / ${l.district}` : l.city,
            price: formatPrice(l.priceType, l.price, l.acceptsOffers),
          })),
        });
      }
    }
    checked++;
    if (sections.length) {
      try {
        await sendSavedSearchDigest(list[0].user.email, list[0].user.name, sections);
        sent++;
      } catch (e) {
        console.error("[digest] gönderilemedi", e);
        continue; // başarısızsa lastEmailedAt güncellenmez, yarın yeniden denenir
      }
    }
    await db.savedSearch.updateMany({ where: { id: { in: list.map((s) => s.id) } }, data: { lastEmailedAt: startedAt } });
  }
  return { users: byUser.size, checked, sent };
}
