"use client";

import { Banknote, Smartphone, WalletCards } from "lucide-react";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils/cn";
import type { PaymentMethod } from "@/types/order";
import type { SiteSettings } from "@/types/settings";

const paymentOptions: Array<{
  icon: typeof Banknote;
  id: PaymentMethod;
}> = [
  { id: "cod", icon: Banknote },
  { id: "bkash", icon: Smartphone },
  { id: "nagad", icon: WalletCards },
];

type PaymentMethodSelectorProps = {
  copy: Dictionary["checkoutPage"];
  error?: string;
  method: PaymentMethod | "";
  locale: Locale;
  onMethodChange: (method: PaymentMethod) => void;
  onTransactionChange: (value: string) => void;
  settings: SiteSettings;
  transactionId: string;
};

export function PaymentMethodSelector({
  copy,
  error,
  method,
  locale,
  onMethodChange,
  onTransactionChange,
  settings,
  transactionId,
}: PaymentMethodSelectorProps) {
  const needsTransaction = method === "bkash" || method === "nagad";
  const merchantNumber =
    method === "bkash"
      ? settings.paymentSettings.bkashNumber
      : settings.paymentSettings.nagadNumber;
  const enabledPaymentOptions = paymentOptions.filter((option) =>
    isPaymentEnabled(option.id, settings),
  );

  return (
    <div className="rounded-lg border border-brand-line bg-white p-5 shadow-soft">
      <h2 className="text-xl font-black leading-[1.18] text-brand-ink">
        {copy.payment.title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-brand-muted md:leading-7">
        {copy.payment.subtitle}
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {enabledPaymentOptions.map((option) => {
          const Icon = option.icon;
          const active = method === option.id;

          return (
            <button
              className={cn(
                "rounded-lg border p-4 text-left transition",
                active
                  ? "border-brand-red bg-brand-cream shadow-soft"
                  : "border-brand-line bg-white hover:border-brand-orange",
              )}
              key={option.id}
              onClick={() => onMethodChange(option.id)}
              type="button"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-red text-white">
                <Icon className="h-5 w-5" />
              </span>
              <span className="mt-3 block font-black leading-snug text-brand-ink">
                {copy.payment.methods[option.id]}
              </span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p className="mt-2 text-sm font-bold leading-6 text-brand-red">
          {error}
        </p>
      ) : null}
      {needsTransaction ? (
        <div className="mt-4 rounded-lg border border-brand-orange/25 bg-brand-cream p-4">
          <p className="text-sm font-bold leading-6 text-brand-ink md:leading-7">
            {settings.paymentSettings.manualPaymentInstruction[locale] ||
              copy.payment.manualInstruction}
          </p>
          <p className="mt-2 text-sm font-black leading-relaxed text-brand-red">
            {copy.payment.merchantNumber}: {merchantNumber}
          </p>
          <label className="mt-4 block">
            <span className="mb-2 block text-sm font-black leading-relaxed text-brand-ink">
              {copy.payment.transactionId}
            </span>
            <input
              className="h-12 w-full rounded-lg border border-brand-line bg-white px-4 text-sm font-semibold outline-none transition placeholder:text-brand-muted focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
              onChange={(event) => onTransactionChange(event.target.value)}
              placeholder={copy.payment.transactionPlaceholder}
              value={transactionId}
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}

function isPaymentEnabled(method: PaymentMethod, settings: SiteSettings) {
  if (method === "cod") {
    return settings.paymentSettings.codEnabled;
  }

  if (method === "bkash") {
    return settings.paymentSettings.bkashEnabled;
  }

  return settings.paymentSettings.nagadEnabled;
}
