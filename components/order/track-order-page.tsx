"use client";

/**
 * Customer order tracking page.
 * Looks up orders through a server action requiring order number + phone, never
 * by reading Firestore directly from the browser.
 */
import { type FormEvent, type ReactNode, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  ReceiptText,
  Search,
  Truck,
  WalletCards,
  XCircle,
} from "lucide-react";
import { getOrderByTracking } from "@/app/actions/get-order-by-tracking";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { Section } from "@/components/ui/section";
import { restaurantContactLinks } from "@/lib/data/contact";
import { useI18n } from "@/lib/i18n/provider";
import { fadeUp, scaleIn, staggerContainer } from "@/lib/motion/variants";
import { isValidBangladeshPhone } from "@/lib/orders/phone";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format-price";
import type {
  CreateOrderItemInput,
  OrderStatus,
  TrackedOrder,
} from "@/types/order";

type TrackingErrors = {
  orderNumber?: string;
  customerPhone?: string;
};

const orderStatusFlow = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
] as const satisfies readonly OrderStatus[];

const statusIcons = {
  pending: Clock,
  confirmed: ReceiptText,
  preparing: PackageCheck,
  out_for_delivery: Truck,
  delivered: CheckCircle2,
};

export function TrackOrderPage() {
  const { dictionary, locale } = useI18n();
  const copy = dictionary.trackOrderPage;
  const [orderNumber, setOrderNumber] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [errors, setErrors] = useState<TrackingErrors>({});
  const [lookupError, setLookupError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  // Include the order number in the support message after a successful lookup.
  const whatsappHref = useMemo(() => {
    const message = order
      ? `${copy.support.messagePrefix} ${order.orderNumber}`
      : copy.support.defaultMessage;

    return `${restaurantContactLinks.whatsapp}?text=${encodeURIComponent(
      message,
    )}`;
  }, [copy.support.defaultMessage, copy.support.messagePrefix, order]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const validationErrors = validateTrackingForm(
      orderNumber,
      customerPhone,
      copy,
    );

    setErrors(validationErrors);
    setLookupError("");

    if (Object.keys(validationErrors).length) {
      return;
    }

    setIsLoading(true);

    try {
      const result = await getOrderByTracking({
        orderNumber,
        customerPhone,
      });

      if (result.success) {
        setOrder(result.order);
        setLookupError("");
        return;
      }

      setOrder(null);
      setLookupError(getFriendlyLookupError(result.error, copy));
    } catch {
      setOrder(null);
      setLookupError(copy.errors.generic);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Section className="pb-24 pt-8 md:pb-16 md:pt-12">
      <motion.div
        animate="visible"
        className="mx-auto max-w-6xl"
        initial="hidden"
        variants={staggerContainer}
      >
        <motion.div className="text-center" variants={fadeUp}>
          <span className="inline-flex rounded-full bg-brand-red/10 px-4 py-2 text-sm font-black uppercase leading-relaxed text-brand-red">
            {copy.eyebrow}
          </span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-black leading-[1.12] text-brand-ink md:text-6xl md:leading-[1.05]">
            {copy.title}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-brand-muted md:text-lg md:leading-9">
            {copy.subtitle}
          </p>
        </motion.div>

        <motion.div
          className="mt-8 grid gap-6 lg:grid-cols-[0.88fr_1.12fr]"
          variants={fadeUp}
        >
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-brand-ink via-brand-charcoal to-brand-red p-5 text-white md:p-6">
              <p className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
                {copy.form.title}
              </p>
              <h2 className="mt-2 text-2xl font-black leading-[1.16] md:text-3xl">
                {copy.form.subtitle}
              </h2>
            </div>
            <form className="grid gap-4 p-5 md:p-6" onSubmit={handleSubmit}>
              <TrackingField
                error={errors.orderNumber}
                label={copy.form.orderNumber}
                onChange={(value) => {
                  setOrderNumber(value.toUpperCase());
                  setErrors((current) => ({
                    ...current,
                    orderNumber: undefined,
                  }));
                  setLookupError("");
                }}
                placeholder={copy.form.orderNumberPlaceholder}
                value={orderNumber}
              />
              <TrackingField
                error={errors.customerPhone}
                label={copy.form.phone}
                onChange={(value) => {
                  setCustomerPhone(value);
                  setErrors((current) => ({
                    ...current,
                    customerPhone: undefined,
                  }));
                  setLookupError("");
                }}
                placeholder={copy.form.phonePlaceholder}
                value={customerPhone}
              />
              {lookupError ? (
                <p className="flex items-start gap-2 rounded-lg border border-brand-red/20 bg-brand-red/5 p-3 text-sm font-bold leading-7 text-brand-red">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {lookupError}
                </p>
              ) : null}
              <Button
                className="w-full"
                disabled={isLoading}
                size="lg"
                type="submit"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Search className="h-5 w-5" />
                )}
                {isLoading ? copy.form.loading : copy.form.button}
              </Button>
            </form>
          </Card>

          {order ? (
            <OrderResultCard
              copy={copy}
              locale={locale}
              order={order}
              whatsappHref={whatsappHref}
            />
          ) : (
            <DefaultTrackingState copy={copy} whatsappHref={whatsappHref} />
          )}
        </motion.div>
      </motion.div>
    </Section>
  );
}

function TrackingField({
  error,
  label,
  onChange,
  placeholder,
  value,
}: {
  error?: string;
  label: string;
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <input
        className={cn(
          "h-14 rounded-lg border bg-white px-4 py-3 text-base font-bold leading-relaxed text-brand-ink outline-none transition placeholder:text-brand-muted/70 focus:border-brand-red focus:ring-4 focus:ring-brand-red/10",
          error ? "border-brand-red" : "border-brand-line",
        )}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
      {error ? (
        <span className="text-sm font-bold leading-6 text-brand-red">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function DefaultTrackingState({
  copy,
  whatsappHref,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["trackOrderPage"];
  whatsappHref: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="p-5 md:p-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-yellow text-brand-ink shadow-soft">
          <ReceiptText className="h-7 w-7" />
        </div>
        <h2 className="mt-5 text-2xl font-black leading-[1.16] text-brand-ink md:text-3xl">
          {copy.defaultState.title}
        </h2>
        <p className="mt-3 text-sm leading-7 text-brand-muted md:text-base md:leading-8">
          {copy.defaultState.subtitle}
        </p>
        <div className="mt-5 grid gap-3">
          {copy.defaultState.steps.map((step, index) => (
            <div
              className="flex gap-3 rounded-lg border border-brand-line bg-brand-cream p-4"
              key={step.title}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-red text-sm font-black leading-none text-white">
                {index + 1}
              </span>
              <div>
                <h3 className="font-black leading-snug text-brand-ink">
                  {step.title}
                </h3>
                <p className="mt-1 text-sm leading-7 text-brand-muted">
                  {step.text}
                </p>
              </div>
            </div>
          ))}
        </div>
        <Button
          className="mt-5 w-full bg-brand-ink text-white hover:bg-brand-charcoal"
          href={whatsappHref}
          rel="noreferrer"
          target="_blank"
        >
          <MessageCircle className="h-5 w-5" />
          {copy.support.button}
        </Button>
      </div>
    </Card>
  );
}

function OrderResultCard({
  copy,
  locale,
  order,
  whatsappHref,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["trackOrderPage"];
  locale: ReturnType<typeof useI18n>["locale"];
  order: TrackedOrder;
  whatsappHref: string;
}) {
  const isManualPaymentSubmitted =
    (order.paymentMethod === "bkash" || order.paymentMethod === "nagad") &&
    order.paymentStatus === "payment_submitted";

  return (
    <motion.div variants={scaleIn}>
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-br from-brand-red to-brand-orange p-5 text-white md:p-6">
          <p className="text-sm font-black uppercase leading-relaxed text-white/75">
            {copy.result.title}
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-3xl font-black leading-tight md:text-4xl">
                {order.orderNumber}
              </h2>
              <p className="mt-2 text-sm font-bold leading-relaxed text-white/80">
                {copy.result.createdAt}:{" "}
                {formatDateTime(order.createdAt, locale, copy.result.none)}
              </p>
            </div>
            <StatusBadge
              label={copy.statuses[order.orderStatus]}
              status={order.orderStatus}
            />
          </div>
        </div>

        <div className="grid gap-5 p-5 md:p-6">
          <OrderStatusTimeline copy={copy} status={order.orderStatus} />

          {isManualPaymentSubmitted ? (
            <p className="flex items-start gap-2 rounded-lg border border-brand-yellow/60 bg-brand-yellow/20 p-3 text-sm font-bold leading-7 text-brand-ink">
              <WalletCards className="mt-0.5 h-4 w-4 shrink-0 text-brand-orange" />
              {copy.paymentSubmittedMessage}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <InfoTile
              icon={<ReceiptText className="h-4 w-4" />}
              label={copy.result.customerName}
              value={order.customerName}
            />
            <InfoTile
              icon={<PackageCheck className="h-4 w-4" />}
              label={copy.result.orderStatus}
              value={copy.statuses[order.orderStatus]}
            />
            <InfoTile
              icon={<WalletCards className="h-4 w-4" />}
              label={copy.result.paymentStatus}
              value={copy.paymentStatuses[order.paymentStatus]}
            />
            <InfoTile
              icon={<WalletCards className="h-4 w-4" />}
              label={copy.result.paymentMethod}
              value={copy.paymentMethods[order.paymentMethod]}
            />
            <InfoTile
              icon={<Phone className="h-4 w-4" />}
              label={copy.result.phone}
              value={order.customerPhone}
            />
            <InfoTile
              icon={<MapPin className="h-4 w-4" />}
              label={copy.result.deliveryZone}
              value={order.deliveryZoneName || copy.result.none}
            />
            <InfoTile
              icon={<Clock className="h-4 w-4" />}
              label={copy.result.estimatedDelivery}
              value={order.estimatedDeliveryTime || copy.result.none}
            />
            <div className="sm:col-span-2">
              <InfoTile
                icon={<MapPin className="h-4 w-4" />}
                label={copy.result.deliveryAddress}
                value={order.deliveryAddress}
              />
            </div>
          </div>

          <div>
            <h3 className="text-lg font-black leading-snug text-brand-ink">
              {copy.items.title}
            </h3>
            <div className="mt-4 grid gap-3">
              {order.items.map((item) => (
                <TrackedItemCard
                  copy={copy}
                  item={item}
                  key={`${item.foodId}-${item.foodSlug}-${item.name}`}
                  locale={locale}
                />
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-brand-line bg-brand-cream p-4">
            <SummaryRow
              label={copy.result.subtotal}
              value={formatPrice(order.subtotal, locale)}
            />
            <SummaryRow
              label={copy.result.deliveryCharge}
              value={formatPrice(order.deliveryCharge, locale)}
            />
            <SummaryRow
              label={copy.result.discount}
              value={`- ${formatPrice(order.discountAmount, locale)}`}
            />
            {order.couponCode ? (
              <SummaryRow label={copy.result.coupon} value={order.couponCode} />
            ) : null}
            <SummaryRow
              label={copy.result.total}
              strong
              value={formatPrice(order.total, locale)}
            />
          </div>

          <div className="rounded-lg bg-brand-ink p-5 text-white">
            <h3 className="text-xl font-black leading-snug">
              {copy.support.title}
            </h3>
            <p className="mt-2 text-sm leading-7 text-white/75">
              {copy.support.text}
            </p>
            <Button
              className="mt-4 w-full bg-brand-yellow text-brand-ink hover:bg-brand-orange hover:text-white"
              href={whatsappHref}
              rel="noreferrer"
              target="_blank"
            >
              <MessageCircle className="h-5 w-5" />
              {copy.support.button}
            </Button>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}

function OrderStatusTimeline({
  copy,
  status,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["trackOrderPage"];
  status: OrderStatus;
}) {
  if (status === "cancelled") {
    return (
      <div className="rounded-lg border border-brand-red/20 bg-brand-red/5 p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-red text-white">
            <XCircle className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-black leading-snug text-brand-red">
              {copy.statuses.cancelled}
            </h3>
            <p className="mt-1 text-sm leading-7 text-brand-muted">
              {copy.cancelledMessage}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const activeIndex = Math.max(0, orderStatusFlow.indexOf(status));

  return (
    <div>
      <h3 className="text-lg font-black leading-snug text-brand-ink">
        {copy.timeline.title}
      </h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-5">
        {orderStatusFlow.map((step, index) => {
          const StepIcon = statusIcons[step];
          const isDone = index <= activeIndex;

          return (
            <div
              className={cn(
                "rounded-lg border p-3 transition",
                isDone
                  ? "border-brand-red/25 bg-brand-red/5"
                  : "border-brand-line bg-white",
              )}
              key={step}
            >
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full",
                  isDone
                    ? "bg-brand-red text-white"
                    : "bg-brand-cream text-brand-muted",
                )}
              >
                <StepIcon className="h-4 w-4" />
              </span>
              <p
                className={cn(
                  "mt-3 text-sm font-black leading-snug",
                  isDone ? "text-brand-ink" : "text-brand-muted",
                )}
              >
                {copy.statuses[step]}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TrackedItemCard({
  copy,
  item,
  locale,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["trackOrderPage"];
  item: CreateOrderItemInput;
  locale: ReturnType<typeof useI18n>["locale"];
}) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-3 rounded-lg border border-brand-line bg-white p-3 sm:grid-cols-[6rem_1fr]">
      <SafeImage
        alt={item.name}
        className="h-20 rounded-lg sm:h-24"
        placeholderClassName="[&_span]:hidden"
        sizes="6rem"
        src={item.image}
      />
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="font-black leading-snug text-brand-ink">
              {item.name}
            </h4>
            <p className="mt-1 text-sm font-bold leading-relaxed text-brand-muted">
              {copy.items.quantity}: {item.quantity}
            </p>
          </div>
          <p className="shrink-0 text-sm font-black leading-relaxed text-brand-red">
            {formatPrice(item.itemTotal, locale)}
          </p>
        </div>
        <div className="mt-2 space-y-1 text-xs leading-5 text-brand-muted md:leading-6">
          {item.selectedSpiceLevel ? (
            <ItemLine
              label={copy.items.spice}
              value={item.selectedSpiceLevel.name}
            />
          ) : null}
          <OptionLine
            label={copy.items.addons}
            options={item.selectedAddons}
            placeholder={copy.items.none}
          />
          <OptionLine
            label={copy.items.toppings}
            options={item.selectedToppings}
            placeholder={copy.items.none}
          />
          {item.selectedComboOption ? (
            <ItemLine
              label={copy.items.combo}
              value={item.selectedComboOption.name}
            />
          ) : null}
          {item.includedItems?.length ? (
            <ItemLine
              label={copy.items.includedItems}
              value={item.includedItems.join(", ")}
            />
          ) : null}
          {item.customerNote ? (
            <ItemLine label={copy.items.note} value={item.customerNote} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function InfoTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg bg-brand-cream p-4">
      <p className="flex items-center gap-2 text-xs font-black uppercase leading-relaxed text-brand-muted">
        <span className="text-brand-orange">{icon}</span>
        {label}
      </p>
      <p className="mt-2 font-black leading-snug text-brand-ink">{value}</p>
    </div>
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
    <div className="flex items-center justify-between gap-4 border-b border-brand-line py-2 text-sm font-bold leading-6 last:border-b-0">
      <span className={strong ? "text-brand-ink" : "text-brand-muted"}>
        {label}
      </span>
      <span
        className={
          strong
            ? "text-xl font-black leading-tight text-brand-red"
            : "text-brand-ink"
        }
      >
        {value}
      </span>
    </div>
  );
}

function StatusBadge({
  label,
  status,
}: {
  label: string;
  status: OrderStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-black leading-relaxed",
        status === "cancelled"
          ? "bg-white text-brand-red"
          : "bg-brand-yellow text-brand-ink",
      )}
    >
      {label}
    </span>
  );
}

function ItemLine({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="font-black text-brand-ink">{label}: </span>
      {value}
    </p>
  );
}

function OptionLine({
  label,
  options,
  placeholder,
}: {
  label: string;
  options: CreateOrderItemInput["selectedAddons"];
  placeholder: string;
}) {
  return (
    <p>
      <span className="font-black text-brand-ink">{label}: </span>
      {options?.length
        ? options.map((option) => option.name).join(", ")
        : placeholder}
    </p>
  );
}

function validateTrackingForm(
  orderNumber: string,
  customerPhone: string,
  copy: ReturnType<typeof useI18n>["dictionary"]["trackOrderPage"],
) {
  const errors: TrackingErrors = {};

  if (!orderNumber.trim()) {
    errors.orderNumber = copy.validation.orderNumberRequired;
  }

  if (!customerPhone.trim()) {
    errors.customerPhone = copy.validation.phoneRequired;
  } else if (!isValidBangladeshPhone(customerPhone)) {
    errors.customerPhone = copy.validation.phoneInvalid;
  }

  return errors;
}

function getFriendlyLookupError(
  error: string,
  copy: ReturnType<typeof useI18n>["dictionary"]["trackOrderPage"],
) {
  if (error.includes("No order found")) {
    return copy.errors.notFound;
  }

  if (error.includes("Order number is required")) {
    return copy.validation.orderNumberRequired;
  }

  if (error.includes("Phone number is required")) {
    return copy.validation.phoneRequired;
  }

  if (error.includes("valid Bangladesh phone")) {
    return copy.validation.phoneInvalid;
  }

  return copy.errors.generic;
}

function formatDateTime(
  value: string | null,
  locale: ReturnType<typeof useI18n>["locale"],
  fallback: string,
) {
  if (!value) {
    return fallback;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return fallback;
  }

  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
