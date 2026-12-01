import { Prisma } from '@prisma/client';

/** Money is always Decimal(12,2) EGP — never float arithmetic for totals. */
export function toDecimal(value: number | string | Prisma.Decimal): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function round2(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function moneyToString(value: Prisma.Decimal): string {
  return round2(value).toFixed(2);
}
