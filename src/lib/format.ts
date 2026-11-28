import type { Language } from '../../shared/types';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

export function formatDigits(value: string | number, lang: Language): string {
  const str = String(value);
  return lang === 'bn' ? toBengaliDigits(str) : str;
}

export function formatBdt(amountBdt: number, lang: Language = 'en'): string {
  const rounded = Math.round(amountBdt);
  const formatted = rounded.toLocaleString('en-US');
  return `৳${lang === 'bn' ? toBengaliDigits(formatted) : formatted}`;
}

export function formatWeight(grams: number, lang: Language = 'en'): string {
  if (grams >= 1000) {
    const kg = Number((grams / 1000).toFixed(2));
    return lang === 'bn' ? `${toBengaliDigits(kg)} কেজি` : `${kg} kg`;
  }
  return lang === 'bn' ? `${toBengaliDigits(grams)} গ্রাম` : `${grams}g`;
}

export function formatNumber(n: number, lang: Language = 'en'): string {
  const formatted = n.toLocaleString('en-US');
  return lang === 'bn' ? toBengaliDigits(formatted) : formatted;
}

/**
 * Computes HH:MM:SS remaining until the next 11:00 AM Asia/Dhaka morning dispatch cutoff.
 */
export function getDhakaDispatchCountdown(now: Date = new Date()): {
  hours: string;
  minutes: string;
  seconds: string;
  isTomorrow: boolean;
} {
  // Asia/Dhaka is permanently UTC+6 (no DST)
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const dhakaNow = new Date(utcMs + 6 * 3_600_000);

  const cutoff = new Date(dhakaNow);
  cutoff.setHours(11, 0, 0, 0);

  let isTomorrow = false;
  if (dhakaNow.getTime() >= cutoff.getTime()) {
    cutoff.setDate(cutoff.getDate() + 1);
    isTomorrow = true;
  }

  const diffSec = Math.max(0, Math.floor((cutoff.getTime() - dhakaNow.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;

  return {
    hours: String(h).padStart(2, '0'),
    minutes: String(m).padStart(2, '0'),
    seconds: String(s).padStart(2, '0'),
    isTomorrow,
  };
}
