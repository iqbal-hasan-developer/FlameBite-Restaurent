import type { Locale } from "@/lib/i18n/config";

const banglaDigits: Record<string, string> = {
  "0": "০",
  "1": "১",
  "2": "২",
  "3": "৩",
  "4": "৪",
  "5": "৫",
  "6": "৬",
  "7": "৭",
  "8": "৮",
  "9": "৯",
};

export function formatPrice(amount: number, locale: Locale) {
  const formatted = new Intl.NumberFormat("en-US").format(amount);
  const value =
    locale === "bn"
      ? formatted.replace(/[0-9]/g, (digit) => banglaDigits[digit])
      : formatted;

  return `৳ ${value}`;
}
