// Kullanıcı gösterimi için ortak yardımcılar (sunucu ve istemci güvenli)

export type PublicUserLike = {
  name: string;
  isCompany?: boolean | null;
  companyName?: string | null;
  companyVerifiedAt?: Date | string | null;
};

export function displayName(u: PublicUserLike): string {
  return u.isCompany && u.companyName ? u.companyName : u.name;
}

export function accountKind(u: PublicUserLike): string {
  if (!u.isCompany) return "Bireysel";
  return u.companyVerifiedAt ? "Doğrulanmış firma" : "Firma";
}

/** Herkese açık kullanıcı alanları (Prisma select) — e-posta, telefon, vergi no ASLA burada olmaz */
export const publicUserSelect = {
  id: true,
  name: true,
  city: true,
  createdAt: true,
  isCompany: true,
  companyName: true,
  companyVerifiedAt: true,
  companyLogoKey: true,
} as const;

/** Türkiye vergi kimlik numarası (10 hane) kontrol algoritması */
export function isValidVkn(v: string): boolean {
  if (!/^\d{10}$/.test(v)) return false;
  const d = v.split("").map(Number);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const t = (d[i] + 10 - (i + 1)) % 10;
    let r = (t * 2 ** (10 - (i + 1))) % 9;
    if (t !== 0 && r === 0) r = 9;
    sum += r;
  }
  return (10 - (sum % 10)) % 10 === d[9];
}

/** T.C. kimlik no (11 hane) kontrol algoritması — şahıs şirketleri için */
export function isValidTckn(v: string): boolean {
  if (!/^[1-9]\d{10}$/.test(v)) return false;
  const d = v.split("").map(Number);
  const odd = d[0] + d[2] + d[4] + d[6] + d[8];
  const even = d[1] + d[3] + d[5] + d[7];
  if ((((odd * 7 - even) % 10) + 10) % 10 !== d[9]) return false;
  return d.slice(0, 10).reduce((a, b) => a + b, 0) % 10 === d[10];
}
