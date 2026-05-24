"use client";

/**
 * Checkout order summary.
 * Displays the customer's current local totals; createOrder validates and
 * recalculates the same numbers server-side before saving.
 */
import { ReceiptText } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { localizeCartItem } from "@/lib/utils/cart-display";
import { formatPrice } from "@/lib/utils/format-price";
import type { CartItem } from "@/types/cart";

type OrderSummaryProps = {
  cartItems: CartItem[];
  copy: Dictionary["checkoutPage"];
  deliveryCharge: number;
  discountAmount: number;
  grandTotal: number;
  locale: Locale;
  subtotal: number;
};

export function OrderSummary({
  cartItems,
  copy,
  deliveryCharge,
  discountAmount,
  grandTotal,
  locale,
  subtotal,
}: OrderSummaryProps) {
  const displayCartItems = cartItems.map((item) =>
    localizeCartItem(item, locale),
  );

  return (
    <Card className="sticky top-28 overflow-hidden">
      <div className="bg-gradient-to-br from-brand-ink to-brand-charcoal p-5 text-white">
        <p className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
          {copy.summary.title}
        </p>
        <h2 className="mt-2 text-2xl font-black leading-[1.16]">
          {copy.summary.subtitle}
        </h2>
      </div>
      <div className="max-h-[28rem] overflow-y-auto p-5">
        <div className="grid gap-4">
          {displayCartItems.map((item) => (
            <div
              className="grid grid-cols-[4.5rem_1fr] gap-3 border-b border-brand-line pb-4 last:border-b-0 last:pb-0"
              key={item.lineId}
            >
              <div className="relative h-20 overflow-hidden rounded-lg bg-brand-cream">
                <SafeImage
                  alt={item.name}
                  className="h-full w-full"
                  imageClassName="object-cover"
                  sizes="4.5rem"
                  src={item.image}
                />
              </div>
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-black leading-snug text-brand-ink">
                      {item.name}
                    </h3>
                    <p className="text-sm font-bold leading-relaxed text-brand-muted">
                      {copy.summary.qty} {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-black leading-relaxed text-brand-red">
                    {formatPrice(item.itemTotal, locale)}
                  </p>
                </div>
                <div className="mt-2 space-y-1.5 text-xs leading-5 text-brand-muted md:leading-6">
                  {item.selectedSpiceLevel ? (
                    <p>
                      <span className="font-black text-brand-ink">
                        {copy.summary.spice}:{" "}
                      </span>
                      {item.selectedSpiceLevel.name}
                    </p>
                  ) : null}
                  <OptionLine
                    label={copy.summary.addons}
                    options={item.selectedAddons}
                    placeholder={copy.summary.none}
                  />
                  <OptionLine
                    label={copy.summary.toppings}
                    options={item.selectedToppings}
                    placeholder={copy.summary.none}
                  />
                  {item.selectedComboOption ? (
                    <p>
                      <span className="font-black text-brand-ink">
                        {copy.summary.combo}:{" "}
                      </span>
                      {item.selectedComboOption.name}
                    </p>
                  ) : null}
                  {item.includedItems?.length ? (
                    <p>
                      <span className="font-black text-brand-ink">
                        {copy.summary.includedItems}:{" "}
                      </span>
                      {item.includedItems.join(", ")}
                    </p>
                  ) : null}
                  {item.customerNote ? (
                    <p>
                      <span className="font-black text-brand-ink">
                        {copy.summary.note}:{" "}
                      </span>
                      {item.customerNote}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-brand-line bg-white p-5">
        <div className="grid gap-3 text-sm font-bold leading-6">
          <SummaryRow
            label={copy.summary.subtotal}
            value={formatPrice(subtotal, locale)}
          />
          <SummaryRow
            label={copy.summary.deliveryCharge}
            value={formatPrice(deliveryCharge, locale)}
          />
          <SummaryRow
            label={copy.summary.discount}
            value={`- ${formatPrice(discountAmount, locale)}`}
          />
          <SummaryRow
            label={copy.summary.grandTotal}
            strong
            value={formatPrice(grandTotal, locale)}
          />
        </div>
        <p className="mt-4 flex items-start gap-2 rounded-lg bg-brand-cream p-3 text-xs font-bold leading-6 text-brand-muted md:leading-7">
          <ReceiptText className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
          {copy.summary.localOnly}
        </p>
      </div>
    </Card>
  );
}

function OptionLine({
  label,
  options,
  placeholder,
}: {
  label: string;
  options: CartItem["selectedAddons"];
  placeholder: string;
}) {
  return (
    <p>
      <span className="font-black text-brand-ink">{label}: </span>
      {options.length ? options.map((option) => option.name).join(", ") : placeholder}
    </p>
  );
}

function SummaryRow({
  label,
  strong = false,
  value,
}: {
  label: string;
  strong?: boolean;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={strong ? "text-brand-ink" : "text-brand-muted"}>
        {label}
      </span>
      <span
        className={strong ? "text-xl font-black leading-tight text-brand-red" : "text-brand-ink"}
      >
        {value}
      </span>
    </div>
  );
}
