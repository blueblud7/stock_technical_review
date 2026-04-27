import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(price: number, currency: string): string {
  if (currency === 'KRW') {
    return price.toLocaleString('ko-KR') + '원';
  }
  return '$' + price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatPercent(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function detectMarket(symbol: string): 'KR' | 'CRYPTO' | 'US' {
  if (symbol.endsWith('.KS') || symbol.endsWith('.KQ')) return 'KR';
  if (symbol.includes('-USD') || symbol.includes('-KRW') || symbol.includes('-BTC')) return 'CRYPTO';
  return 'US';
}
