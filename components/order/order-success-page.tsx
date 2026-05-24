"use client";

import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, MessageCircle, Printer, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { restaurantContactLinks } from "@/lib/data/contact";
import { useI18n } from "@/lib/i18n/provider";
import { fadeUp, scaleIn, staggerContainer } from "@/lib/motion/variants";
import { localizeCartItem } from "@/lib/utils/cart-display";
import { formatPrice } from "@/lib/utils/format-price";
import {
  getLatestLocalOrderId,
  getLocalOrderSuccess,
} from "@/lib/utils/order-storage";

export function OrderSuccessPage() {
  const searchParams = useSearchParams();
  const { dictionary, locale } = useI18n();
  const copy = dictionary.orderSuccessPage;
  const requestedOrderNumber =
    searchParams.get("orderNumber") ?? searchParams.get("orderId");
  const order = useSyncExternalStore(
    () => () => undefined,
    () => getLocalOrderSuccess(requestedOrderNumber ?? getLatestLocalOrderId()),
    () => null,
  );
  const fallbackOrderNumber = requestedOrderNumber;

  if (!order && !fallbackOrderNumber) {
    return (
      <Section className="py-10 md:py-14">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <ReceiptText className="mx-auto h-14 w-14 text-brand-orange" />
          <h1 className="mt-5 text-3xl font-black leading-[1.14] text-brand-ink">
            {copy.missing.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-brand-muted md:leading-8">
            {copy.missing.text}
          </p>
          <Button className="mt-6" href="/menu">
            {copy.backToMenu}
          </Button>
        </Card>
      </Section>
    );
  }

  const displayCartItems = order?.cartItems?.map((item) =>
    localizeCartItem(item, locale),
  ) ?? [];
  const orderNumber = order?.orderNumber ?? fallbackOrderNumber ?? "";
  const estimatedDelivery =
    typeof order?.estimatedDeliveryTime === "string"
      ? order.estimatedDeliveryTime
      : order?.estimatedDeliveryTime[locale];
  const deliveryZone =
    typeof order?.deliveryZoneName === "string"
      ? order.deliveryZoneName
      : order?.deliveryZoneName?.[locale];

  return (
    <Section className="py-10 md:py-14">
      <motion.div
        animate="visible"
        className="mx-auto max-w-5xl"
        initial="hidden"
        variants={staggerContainer}
      >
        <motion.div className="text-center" variants={scaleIn}>
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-success text-white shadow-soft">
            <CheckCircle2 className="h-10 w-10" />
          </span>
          <p className="mt-6 text-sm font-black uppercase leading-relaxed text-brand-orange">
            {copy.eyebrow}
          </p>
          <h1 className="mt-2 text-4xl font-black leading-[1.12] text-brand-ink md:text-5xl md:leading-[1.1]">
            {copy.title}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-brand-muted md:text-base md:leading-8">
            {copy.subtitle}
          </p>
        </motion.div>

        <motion.div
          className="mt-8 grid gap-6 lg:grid-cols-[1fr_0.8fr]"
          variants={fadeUp}
        >
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-brand-ink to-brand-charcoal p-5 text-white">
              <p className="text-sm font-bold leading-relaxed text-white/70">
                {copy.orderId}
              </p>
              <h2 className="mt-1 text-3xl font-black leading-tight">
                {orderNumber}
              </h2>
              <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-yellow px-4 py-2 text-sm font-black leading-relaxed text-brand-ink">
                <Clock className="h-4 w-4" />
                {copy.status}: {copy.pending}
              </span>
            </div>
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              {order ? (
                <>
                  <Info label={copy.customerName} value={order.customerName} />
                  <Info label={copy.phone} value={order.customerPhone} />
                  <Info
                    label={copy.paymentMethod}
                    value={copy.paymentMethods[order.paymentMethod]}
                  />
                  <Info
                    label={copy.total}
                    value={formatPrice(order.total, locale)}
                  />
                </>
              ) : null}
              {order?.deliveryAddress ? (
                <div className="sm:col-span-2">
                  <Info
                    label={copy.deliveryAddress}
                    value={order.deliveryAddress}
                  />
                </div>
              ) : null}
              {deliveryZone ? (
                <Info
                  label={copy.deliveryZone}
                  value={deliveryZone}
                />
              ) : null}
              {estimatedDelivery ? (
                <Info
                  label={copy.estimatedDelivery}
                  value={estimatedDelivery}
                />
              ) : null}
              <p className="rounded-lg bg-brand-cream p-4 text-sm font-bold leading-7 text-brand-muted sm:col-span-2">
                {copy.saveOrderNumber}
              </p>
            </div>
            {displayCartItems.length ? (
              <div className="border-t border-brand-line p-5">
                <h3 className="text-sm font-black uppercase leading-relaxed text-brand-orange">
                  {copy.itemsTitle}
                </h3>
                <div className="mt-3 grid gap-3">
                  {displayCartItems.map((item) => (
                    <div
                      className="flex items-center justify-between gap-4 rounded-lg bg-brand-cream px-4 py-3"
                      key={item.lineId}
                    >
                      <div>
                        <p className="font-black leading-snug text-brand-ink">
                          {item.name}
                        </p>
                        <p className="text-sm font-bold leading-relaxed text-brand-muted">
                          x{item.quantity}
                        </p>
                      </div>
                      <p className="font-black leading-tight text-brand-red">
                        {formatPrice(item.itemTotal, locale)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
              {copy.supportTitle}
            </p>
            <h2 className="mt-2 text-2xl font-black leading-[1.16] text-brand-ink">
              {copy.supportHeading}
            </h2>
            <p className="mt-3 text-sm leading-7 text-brand-muted md:leading-8">
              {copy.supportText}
            </p>
            <div className="mt-6 grid gap-3">
              <Button href="/track-order">
                <ReceiptText className="h-5 w-5" />
                {copy.trackOrder}
              </Button>
              <Button href="/menu" variant="secondary">
                {copy.backToMenu}
              </Button>
              <Button type="button" variant="ghost">
                <Printer className="h-5 w-5" />
                {copy.printInvoice}
              </Button>
              <Button
                className="bg-brand-ink text-white hover:bg-brand-charcoal"
                href={restaurantContactLinks.whatsapp}
                rel="noreferrer"
                target="_blank"
              >
                <MessageCircle className="h-5 w-5" />
                {copy.whatsapp}
              </Button>
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </Section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-brand-cream p-4">
      <p className="text-xs font-black uppercase leading-relaxed text-brand-muted">
        {label}
      </p>
      <p className="mt-1 font-black leading-snug text-brand-ink">{value}</p>
    </div>
  );
}
