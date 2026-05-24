"use client";

import { localeLabels, locales } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";
import { cn } from "@/lib/utils/cn";

export function LanguageToggle() {
  const { locale, setLocale } = useI18n();

  return (
    <div
      aria-label="Language"
      className="grid grid-cols-2 rounded-full border border-brand-line bg-white p-1 text-xs font-black shadow-soft"
      role="group"
    >
      {locales.map((item) => (
        <button
          aria-pressed={locale === item}
          className={cn(
            "rounded-full px-3 py-2 transition",
            locale === item
              ? "bg-brand-red text-white shadow-soft"
              : "text-brand-muted hover:bg-brand-cream hover:text-brand-ink",
          )}
          key={item}
          onClick={() => setLocale(item)}
          type="button"
        >
          {localeLabels[item]}
        </button>
      ))}
    </div>
  );
}
