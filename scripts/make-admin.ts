// Kullanım: npm run make-admin -- eposta@ornek.com
import { PrismaClient } from "@prisma/client";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Kullanım: npm run make-admin -- eposta@ornek.com");
  process.exit(1);
}
const db = new PrismaClient();
db.user
  .update({ where: { email }, data: { isAdmin: true } })
  .then((u) => console.log(`${u.email} artık yönetici.`))
  .catch(() => { console.error("Bu e-posta ile kayıtlı kullanıcı bulunamadı."); process.exitCode = 1; })
  .finally(() => db.$disconnect());
