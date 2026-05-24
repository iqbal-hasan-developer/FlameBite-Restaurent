"use client";

/**
 * Cart review page.
 * Delivery zone selection intentionally happens on checkout only; this page
 * reviews cart lines and shows the subtotal before area-based delivery charge.
 */
import { useMemo } from "react";
import { Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { Section } from "@/components/ui/section";
import { useCart } from "@/components/cart/cart-provider";
import { useI18n } from "@/lib/i18n/provider";
import { formatPrice } from "@/lib/utils/format-price";
import { localizeCartItem } from "@/lib/utils/cart-display";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import type { CartItem } from "@/types/cart";

export function CartPage() {
  const { dictionary, locale } = useI18n();
  const copy = dictionary.cartPage;
  const {
    cartItems,
    clearCart,
    getSubtotal,
    removeItem,
    updateQuantity,
  } = useCart();
  const displayCartItems = useMemo(
    () => cartItems.map((item) => localizeCartItem(item, locale)),
    [cartItems, locale],
  );
  const subtotal = getSubtotal();

  if (!cartItems.length) {
    return (
      <Section className="py-10 md:py-14">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-lg bg-brand-red text-white shadow-glow">
            <ShoppingBag className="h-8 w-8" />
          </span>
          <h1 className="mt-6 text-3xl font-black leading-[1.14] text-brand-ink">
            {copy.emptyTitle}
          </h1>
          <p className="mt-3 text-sm leading-7 text-brand-muted md:leading-8">
            {copy.emptyText}
          </p>
          <Button className="mt-6" href="/menu">
            {copy.continueOrdering}
          </Button>
        </Card>
      </Section>
    );
  }

  return (
    <Section className="py-8 md:py-12">
      <motion.div
        animate="visible"
        className="grid gap-6 lg:grid-cols-[1fr_24rem]"
        initial="hidden"
        variants={staggerContainer}
      >
        <motion.div variants={fadeUp}>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
                {copy.eyebrow}
              </p>
              <h1 className="mt-2 text-4xl font-black leading-[1.12] text-brand-ink">
                {copy.title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-brand-muted md:leading-8">
                {copy.subtitle}
              </p>
            </div>
            <button
              className="inline-flex justify-center items-center gap-2 rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-black text-brand-muted transition hover:border-brand-red hover:text-brand-red"
              onClick={clearCart}
              type="button"
            >
              <Trash2 className="h-4 w-4" />
              {copy.clearCart}
            </button>
          </div>
          <div className="grid gap-4">
            {displayCartItems.map((item) => (
              <CartLine
                copy={copy}
                item={item}
                key={item.lineId}
                locale={locale}
                removeItem={removeItem}
                updateQuantity={updateQuantity}
              />
            ))}
          </div>
        </motion.div>

        <motion.aside variants={fadeUp}>
          <Card className="sticky top-28 overflow-hidden">
            <div className="bg-gradient-to-br from-brand-ink to-brand-charcoal p-5 text-white">
              <p className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
                {copy.summary}
              </p>
              <h2 className="mt-2 text-2xl font-black leading-[1.16]">
                {copy.orderPreview}
              </h2>
            </div>
            <div className="grid gap-4 p-5">
              <label className="block">
                <span className="mb-2 block text-sm font-black leading-relaxed text-brand-ink">
                  {copy.coupon}
                </span>
                <input
                  className="h-12 w-full rounded-lg border border-brand-line bg-brand-cream px-4 text-sm font-semibold outline-none transition placeholder:text-brand-muted focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                  placeholder={copy.couponPlaceholder}
                />
              </label>
              <div className="grid gap-3 border-t border-brand-line pt-4 text-sm font-bold">
                <SummaryRow
                  label={copy.subtotal}
                  value={formatPrice(subtotal, locale)}
                />
                <SummaryRow
                  label={copy.deliveryCharge}
                  value={copy.calculatedAtCheckout}
                />
                <SummaryRow
                  label={copy.grandTotal}
                  strong
                  value={formatPrice(subtotal, locale)}
                />
              </div>
              <p className="flex items-start gap-2 rounded-lg bg-brand-cream p-3 text-xs font-bold leading-6 text-brand-muted md:leading-7">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
                {copy.deliveryCheckoutNote}
              </p>
              <p className="rounded-lg border border-brand-line bg-white p-3 text-xs font-bold leading-6 text-brand-muted md:leading-7">
                {copy.nextStepHint}
              </p>
              <div className="grid gap-3">
                <Button href="/checkout" size="lg">
                  {copy.checkout}
                </Button>
                <Button href="/menu" size="lg" variant="secondary">
                  {copy.continueOrdering}
                </Button>
              </div>
            </div>
          </Card>
        </motion.aside>
      </motion.div>
    </Section>
  );
}

function CartLine({
  copy,
  item,
  locale,
  removeItem,
  updateQuantity,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["cartPage"];
  item: CartItem;
  locale: ReturnType<typeof useI18n>["locale"];
  removeItem: (lineId: string) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
}) {
  return (
    <Card className="overflow-hidden p-4">
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <div className="relative h-36 overflow-hidden rounded-lg bg-brand-cream sm:h-full">
          <SafeImage
            alt={item.name}
            className="h-full w-full"
            imageClassName="object-cover"
            sizes="(min-width: 640px) 8rem, 100vw"
            src={item.image}
          />
        </div>
        <div className="grid gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-xl font-black leading-[1.18] text-brand-ink">
                {item.name}
              </h2>
              <p className="mt-1 text-sm font-bold leading-relaxed text-brand-red">
                {formatPrice(item.basePrice, locale)}
              </p>
            </div>
            <button
              className="inline-flex items-center gap-2 self-start rounded-full bg-brand-cream px-3 py-2 text-xs font-black text-brand-muted transition hover:text-brand-red"
              onClick={() => removeItem(item.lineId)}
              type="button"
            >
              <Trash2 className="h-4 w-4" />
              {copy.remove}
            </button>
          </div>

          <div className="grid gap-2.5 text-sm leading-6">
            {item.selectedSpiceLevel ? (
              <OptionLine
                label={copy.spiceLevel}
                value={item.selectedSpiceLevel.name}
              />
            ) : null}
            <OptionList
              label={copy.addons}
              locale={locale}
              options={item.selectedAddons}
              placeholder={copy.none}
            />
            <OptionList
              label={copy.toppings}
              locale={locale}
              options={item.selectedToppings}
              placeholder={copy.none}
            />
            {item.selectedComboOption ? (
              <OptionLine
                label={copy.combo}
                value={`${item.selectedComboOption.name} (${formatPrice(
                  item.selectedComboOption.price,
                  locale,
                )})`}
              />
            ) : null}
            {item.includedItems?.length ? (
              <OptionLine
                label={copy.includedItems}
                value={item.includedItems.join(", ")}
              />
            ) : null}
            {item.customerNote ? (
              <OptionLine label={copy.note} value={item.customerNote} />
            ) : null}
          </div>

          <div className="flex flex-col gap-4 border-t border-brand-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center rounded-full border border-brand-line bg-white p-1">
              <button
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-cream text-brand-ink"
                onClick={() => updateQuantity(item.lineId, item.quantity - 1)}
                type="button"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-12 text-center text-sm font-black text-brand-ink">
                {item.quantity}
              </span>
              <button
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-red text-white"
                onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
                type="button"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase leading-relaxed text-brand-muted">
                {copy.itemTotal}
              </p>
              <p className="text-2xl font-black leading-tight text-brand-ink">
                {formatPrice(item.itemTotal, locale)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function OptionLine({ label, value }: { label: string; value: string }) {
  return (
    <p className="leading-6 text-brand-muted">
      <span className="font-black text-brand-ink">{label}: </span>
      {value}
    </p>
  );
}

function OptionList({
  label,
  locale,
  options,
  placeholder,
}: {
  label: string;
  locale: ReturnType<typeof useI18n>["locale"];
  options: CartItem["selectedAddons"];
  placeholder: string;
}) {
  return (
    <p className="leading-6 text-brand-muted">
      <span className="font-black text-brand-ink">{label}: </span>
      {options.length
        ? options
            .map((option) => `${option.name} (+${formatPrice(option.price, locale)})`)
            .join(", ")
        : placeholder}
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
