import type { Currency } from "./types";

/**
 * Fixed demo FX rates (units of currency per 1 USD). A production build would pull
 * daily rates from an FX provider and store the rate used alongside each document.
 */
export const USD_RATES: Record<Currency, number> = {
  USD: 1,
  NGN: 1550,
  GBP: 0.79,
  EUR: 0.92,
};

export function convert(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount;
  return (amount / USD_RATES[from]) * USD_RATES[to];
}
