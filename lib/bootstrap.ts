import { type Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const REQUIRED_CURRENCIES: Array<{
  code: string;
  name: string;
  symbol: string;
  decimalPlaces: number;
}> = [
  { code: "BDT", name: "Bangladeshi Taka", symbol: "Tk", decimalPlaces: 2 },
  { code: "USD", name: "US Dollar", symbol: "$", decimalPlaces: 2 }
];

export async function ensureBaseCurrencies(
  tx: Prisma.TransactionClient | typeof prisma = prisma
) {
  for (const currency of REQUIRED_CURRENCIES) {
    await tx.currency.upsert({
      where: { code: currency.code },
      create: { ...currency, isActive: true },
      update: {
        name: currency.name,
        symbol: currency.symbol,
        decimalPlaces: currency.decimalPlaces,
        isActive: true
      }
    });
  }
}

export function isSuperAdminEmail(email?: string | null) {
  const configured = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!configured || !email) return false;
  return email.trim().toLowerCase() === configured;
}

export function roleForEmail(email?: string | null) {
  return isSuperAdminEmail(email) ? UserRole.ADMIN : UserRole.USER;
}
