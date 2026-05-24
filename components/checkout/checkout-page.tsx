"use client";

/**
 * Checkout page.
 * Collects customer details and sends a full order snapshot to createOrder,
 * but the server action recalculates totals before anything is saved.
 */
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AlertCircle, ShoppingBag } from "lucide-react";
import { createOrder } from "@/app/actions/create-order";
import { validateCoupon } from "@/app/actions/validate-coupon";
import { CouponBox } from "@/components/checkout/coupon-box";
import { CustomerForm } from "@/components/checkout/customer-form";
import { OrderSummary } from "@/components/checkout/order-summary";
import { PaymentMethodSelector } from "@/components/checkout/payment-method-selector";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { useI18n } from "@/lib/i18n/provider";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { localizeCartItem } from "@/lib/utils/cart-display";
import { saveLocalOrderSuccess } from "@/lib/utils/order-storage";
import type {
  CreateOrderInput,
  CreateOrderItemInput,
  CustomerInfo,
  DeliveryZone,
  PaymentMethod,
  ValidatedCoupon,
} from "@/types/order";
import type { SiteSettings } from "@/types/settings";

const initialForm: CustomerInfo = {
  fullName: "",
  phone: "",
  email: "",
  deliveryAddress: "",
  areaId: "",
  orderNote: "",
};

type CheckoutPageProps = {
  deliveryZones: DeliveryZone[];
  settings: SiteSettings;
};

export function CheckoutPage({ deliveryZones, settings }: CheckoutPageProps) {
  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const router = useRouter();
  const { dictionary, locale } = useI18n();
  const copy = dictionary.checkoutPage;
  const { cartItems, clearCart, getSubtotal } = useCart();
  const [form, setForm] = useState<CustomerInfo>(initialForm);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | "">("");
  const [transactionId, setTransactionId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<ValidatedCoupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<
    Partial<Record<keyof CustomerInfo | "paymentMethod" | "transactionId", string>>
  >({});

  // ---------------------------------------------------------------------------
  // Derived totals
  // ---------------------------------------------------------------------------
  const selectedZone = deliveryZones.find((zone) => zone.id === form.areaId);
  const subtotal = getSubtotal();
  const deliveryCharge = selectedZone?.charge ?? 0;
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const grandTotal = Math.max(
    0,
    subtotal + deliveryCharge - discountAmount,
  );

  const updateForm = (field: keyof CustomerInfo, value: string) => {
    setForm((currentForm) => ({ ...currentForm, [field]: value }));
    setErrors((currentErrors) => ({ ...currentErrors, [field]: undefined }));
    setSubmissionError("");
  };

  const applyCoupon = async () => {
    const normalizedCoupon = couponCode.trim().toUpperCase();

    if (!normalizedCoupon) {
      setAppliedCoupon(null);
      setCouponError(copy.coupon.invalid);
      return;
    }

    setIsApplyingCoupon(true);
    setCouponError("");

    try {
      const result = await validateCoupon({
        code: normalizedCoupon,
        subtotal,
        deliveryCharge,
      });

      if (result.valid) {
        setAppliedCoupon(result.coupon);
        setCouponCode(result.coupon.code);
        setCouponError("");
        return;
      }

      setAppliedCoupon(null);
      setCouponError(result.error);
    } catch {
      setAppliedCoupon(null);
      setCouponError(copy.coupon.invalid);
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleCouponChange = (value: string) => {
    setCouponCode(value);
    setCouponError("");
    setAppliedCoupon(null);
  };

  const handleFormChange = (field: keyof CustomerInfo, value: string) => {
    updateForm(field, value);

    if (field === "areaId" && appliedCoupon?.discountType === "free_delivery") {
      setAppliedCoupon(null);
      setCouponError("");
    }
  };

  const placeOrder = async () => {
    if (isSubmitting) {
      return;
    }

    const validationErrors = validateCheckout(
      form,
      paymentMethod,
      transactionId,
      copy,
    );

    if (!cartItems.length) {
      validationErrors.paymentMethod = copy.validation.emptyCart;
    }

    if (!settings.businessHours.isOpen) {
      validationErrors.paymentMethod =
        settings.businessHours.temporaryClosedMessage[locale];
    }

    if (!isPaymentMethodEnabled(paymentMethod, settings)) {
      validationErrors.paymentMethod = copy.validation.paymentRequired;
    }

    setErrors(validationErrors);
    setSubmissionError("");

    if (Object.keys(validationErrors).length || !selectedZone || !paymentMethod) {
      setSubmissionError(copy.validation.fixErrors);
      scrollToCheckoutFeedback(feedbackRef.current);
      return;
    }

    setIsSubmitting(true);

    // Preserve the cart customization snapshot. The server still validates zone,
    // payment method, coupon, and totals before writing to Firestore.
    const orderPayload: CreateOrderInput = {
      customerName: form.fullName,
      customerPhone: form.phone,
      customerEmail: form.email,
      deliveryAddress: form.deliveryAddress,
      deliveryZoneId: selectedZone.id,
      deliveryZoneName: selectedZone.name[locale],
      deliveryCharge,
      estimatedDeliveryTime: selectedZone.estimatedDeliveryTime[locale],
      orderNote: form.orderNote,
      paymentMethod,
      transactionId:
        paymentMethod === "bkash" || paymentMethod === "nagad"
          ? transactionId.trim()
          : undefined,
      items: cartItems
        .map((item) => localizeCartItem(item, locale))
        .map(mapCartItemToOrderItem),
      subtotal,
      discountAmount,
      discountType: appliedCoupon?.discountType,
      total: grandTotal,
      couponCode: appliedCoupon?.code,
      source: "web",
    };

    let orderWasPlaced = false;

    try {
      const result = await createOrder(orderPayload);

      if (!result.success) {
        setSubmissionError(result.error || copy.orderSubmitFailed);
        scrollToCheckoutFeedback(feedbackRef.current);
        return;
      }

      orderWasPlaced = true;

      saveLocalOrderSuccess({
        orderId: result.orderId,
        orderNumber: result.orderNumber,
        customerName: form.fullName,
        customerPhone: form.phone,
        deliveryAddress: form.deliveryAddress,
        deliveryZoneName: selectedZone.name,
        estimatedDeliveryTime: selectedZone.estimatedDeliveryTime,
        paymentMethod,
        total: grandTotal,
        orderStatus: "Pending",
        cartItems,
        createdAt: new Date().toISOString(),
      });

      clearCart();
      router.push(
        `/order-success?orderNumber=${encodeURIComponent(result.orderNumber)}`,
      );
    } catch {
      setSubmissionError(copy.orderSubmitFailed);
      scrollToCheckoutFeedback(feedbackRef.current);
    } finally {
      if (!orderWasPlaced) {
        setIsSubmitting(false);
      }
    }
  };

  if (!cartItems.length) {
    return (
      <Section className="py-10 md:py-14">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-lg bg-brand-red text-white shadow-glow">
            <ShoppingBag className="h-8 w-8" />
          </span>
          <h1 className="mt-6 text-3xl font-black text-brand-ink">
            {copy.empty.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-brand-muted">
            {copy.empty.text}
          </p>
          <Button className="mt-6" href="/menu">
            {copy.empty.button}
          </Button>
        </Card>
      </Section>
    );
  }

  return (
    <Section className="py-8 md:py-12">
      <motion.div
        animate="visible"
        className="mb-8"
        initial="hidden"
        variants={staggerContainer}
      >
        <motion.p
          className="text-sm font-black uppercase leading-relaxed text-brand-orange"
          variants={fadeUp}
        >
          {copy.eyebrow}
        </motion.p>
        <motion.h1
          className="mt-2 text-4xl font-black leading-[1.12] text-brand-ink md:text-5xl md:leading-[1.1]"
          variants={fadeUp}
        >
          {copy.title}
        </motion.h1>
        <motion.p
          className="mt-3 max-w-3xl text-sm leading-7 text-brand-muted md:text-base md:leading-8"
          variants={fadeUp}
        >
          {copy.subtitle}
        </motion.p>
      </motion.div>

      <motion.div
        animate="visible"
        className="grid gap-6 lg:grid-cols-[1fr_25rem]"
        initial="hidden"
        variants={staggerContainer}
      >
        <motion.div className="grid gap-5" ref={feedbackRef} variants={fadeUp}>
          {errors.paymentMethod === copy.validation.emptyCart ? (
            <div className="flex items-start gap-3 rounded-lg border border-brand-red/20 bg-red-50 p-4 text-sm font-bold leading-6 text-brand-red">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              {errors.paymentMethod}
            </div>
          ) : null}
          {submissionError ? (
            <div className="flex items-start gap-3 rounded-lg border border-brand-red/20 bg-red-50 p-4 text-sm font-bold leading-6 text-brand-red">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{submissionError}</span>
            </div>
          ) : null}
          <CustomerForm
            copy={copy}
            errors={errors}
            form={form}
            locale={locale}
            onChange={handleFormChange}
            selectedZone={selectedZone}
            zones={deliveryZones}
          />
          <PaymentMethodSelector
            copy={copy}
            error={errors.paymentMethod ?? errors.transactionId}
            locale={locale}
            method={paymentMethod}
            onMethodChange={(method) => {
              setPaymentMethod(method);
              setSubmissionError("");
              setErrors((currentErrors) => ({
                ...currentErrors,
                paymentMethod: undefined,
                transactionId: undefined,
              }));
            }}
            settings={settings}
            onTransactionChange={(value) => {
              setTransactionId(value);
              setErrors((currentErrors) => ({
                ...currentErrors,
                transactionId: undefined,
              }));
            }}
            transactionId={transactionId}
          />
          <CouponBox
            appliedCoupon={appliedCoupon}
            couponCode={couponCode}
            copy={copy}
            error={couponError}
            isApplying={isApplyingCoupon}
            locale={locale}
            onApply={applyCoupon}
            onCouponChange={handleCouponChange}
          />
          <Button
            className="hidden md:inline-flex md:self-start"
            disabled={isSubmitting}
            onClick={placeOrder}
            size="lg"
            type="button"
          >
            {isSubmitting ? copy.placingOrder : copy.placeOrder}
          </Button>
        </motion.div>

        <motion.div variants={fadeUp}>
          <OrderSummary
            cartItems={cartItems}
            copy={copy}
            deliveryCharge={deliveryCharge}
            discountAmount={discountAmount}
            grandTotal={grandTotal}
            locale={locale}
            subtotal={subtotal}
          />
        </motion.div>
      </motion.div>

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-brand-line bg-white/95 p-3 shadow-soft backdrop-blur md:hidden">
        <Button
          className="w-full"
          disabled={isSubmitting}
          onClick={placeOrder}
          size="lg"
          type="button"
        >
          {isSubmitting ? copy.placingOrder : copy.placeOrder}
        </Button>
      </div>
    </Section>
  );
}

function isPaymentMethodEnabled(
  method: PaymentMethod | "",
  settings: SiteSettings,
) {
  if (method === "cod") {
    return settings.paymentSettings.codEnabled;
  }

  if (method === "bkash") {
    return settings.paymentSettings.bkashEnabled;
  }

  if (method === "nagad") {
    return settings.paymentSettings.nagadEnabled;
  }

  return true;
}

function mapCartItemToOrderItem(item: ReturnType<typeof useCart>["cartItems"][number]): CreateOrderItemInput {
  return {
    foodId: item.foodId,
    foodSlug: item.slug,
    itemType: item.includedItems?.length ? "combo" : "single",
    name: item.name,
    image: item.image,
    basePrice: item.basePrice,
    quantity: item.quantity,
    selectedSpiceLevel: item.selectedSpiceLevel,
    selectedAddons: item.selectedAddons,
    selectedToppings: item.selectedToppings,
    selectedComboOption: item.selectedComboOption,
    includedItems: item.includedItems,
    customerNote: item.customerNote,
    itemTotal: item.itemTotal,
  };
}

function scrollToCheckoutFeedback(element: HTMLDivElement | null) {
  window.setTimeout(() => {
    element?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, 0);
}

function validateCheckout(
  form: CustomerInfo,
  paymentMethod: PaymentMethod | "",
  transactionId: string,
  copy: ReturnType<typeof useI18n>["dictionary"]["checkoutPage"],
) {
  const errors: Partial<
    Record<keyof CustomerInfo | "paymentMethod" | "transactionId", string>
  > = {};

  if (!form.fullName.trim()) {
    errors.fullName = copy.validation.nameRequired;
  }

  if (!form.phone.trim()) {
    errors.phone = copy.validation.phoneRequired;
  } else if (!/^(\+?88)?01[3-9]\d{8}$/.test(form.phone.trim())) {
    errors.phone = copy.validation.phoneInvalid;
  }

  if (!form.deliveryAddress.trim()) {
    errors.deliveryAddress = copy.validation.addressRequired;
  }

  if (!form.areaId) {
    errors.areaId = copy.validation.zoneRequired;
  }

  if (!paymentMethod) {
    errors.paymentMethod = copy.validation.paymentRequired;
  }

  if (
    (paymentMethod === "bkash" || paymentMethod === "nagad") &&
    !transactionId.trim()
  ) {
    errors.transactionId = copy.validation.transactionRequired;
  }

  return errors;
}
