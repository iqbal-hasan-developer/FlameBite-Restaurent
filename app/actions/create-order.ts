"use server";

import "server-only";

/**
 * Customer checkout order creation.
 * This action treats the browser payload as untrusted and recalculates all
 * money values against current server-side settings, coupons, and zones.
 */
import { validateCoupon } from "@/app/actions/validate-coupon";
import { getCheckoutConfig } from "@/lib/checkout/get-checkout-config";
import { generateOrderNumber } from "@/lib/orders/generate-order-number";
import { normalizeBangladeshPhone } from "@/lib/orders/phone";
import { validateOrderInput } from "@/lib/orders/validate-order";
import { getSiteSettings } from "@/lib/settings/get-site-settings";
import type {
  CreateOrderInput,
  CreateOrderItemInput,
  CreateOrderResult,
  CreateOrderSelectedOptionInput,
  OrderStatus,
  PaymentStatus,
  ValidatedCoupon,
} from "@/types/order";

export async function createOrder(
  input: CreateOrderInput,
): Promise<CreateOrderResult> {
  const validationError = validateOrderInput(input);

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  const [checkoutConfig, settings] = await Promise.all([
    getCheckoutConfig(),
    getSiteSettings(),
  ]);
  // Delivery charges must come from the active server config, not the client.
  const deliveryZone = checkoutConfig.deliveryZones.find(
    (zone) => zone.id === input.deliveryZoneId?.trim(),
  );

  if (!deliveryZone) {
    return {
      success: false,
      error: "Selected delivery zone is not available. Please choose another area.",
    };
  }

  if (!isPaymentMethodEnabled(input.paymentMethod, settings)) {
    return {
      success: false,
      error: "This payment method is currently unavailable.",
    };
  }

  const itemResult = buildServerOrderItems(input.items);

  if (!itemResult.success) {
    return {
      success: false,
      error: itemResult.error,
    };
  }

  const orderNumber = generateOrderNumber();
  const paymentStatus: PaymentStatus =
    input.paymentMethod === "cod" ? "pending" : "payment_submitted";
  const orderStatus: OrderStatus = "pending";
  const normalizedCustomerPhone = normalizeBangladeshPhone(input.customerPhone);
  // Recalculate line totals from the item snapshot: base price + customizations.
  const serverItems = itemResult.items;
  const serverSubtotal = roundMoney(
    serverItems.reduce((total, item) => total + item.itemTotal, 0),
  );
  const deliveryCharge = roundMoney(deliveryZone.charge);
  const zoneMinimumOrderAmount = deliveryZone.minimumOrderAmount ?? 0;

  if (zoneMinimumOrderAmount > 0 && serverSubtotal < zoneMinimumOrderAmount) {
    return {
      success: false,
      error: `Minimum order amount for this delivery zone is ৳${zoneMinimumOrderAmount}.`,
    };
  }

  const couponResult = await getServerCouponDiscount(
    input.couponCode,
    serverSubtotal,
    deliveryCharge,
  );

  if (!couponResult.success) {
    return {
      success: false,
      error: couponResult.error,
    };
  }

  const serverDiscountAmount = couponResult.coupon?.discountAmount ?? 0;
  const serverTotal = roundMoney(
    Math.max(0, serverSubtotal + deliveryCharge - serverDiscountAmount),
  );
  // Reject stale/tampered checkout summaries instead of silently saving a
  // different amount than the customer saw.
  const totalMismatch = getTotalMismatchError(input, {
    deliveryCharge,
    discountAmount: serverDiscountAmount,
    subtotal: serverSubtotal,
    total: serverTotal,
  });

  if (totalMismatch) {
    return {
      success: false,
      error: totalMismatch,
    };
  }

  try {
    const [{ FieldValue }, { adminDb }] = await Promise.all([
      import("firebase-admin/firestore"),
      import("@/lib/firebase/admin"),
    ]);
    const orderDocument = {
      orderNumber,
      customerName: input.customerName.trim(),
      customerPhone: normalizedCustomerPhone,
      normalizedPhone: normalizedCustomerPhone,
      customerEmail: input.customerEmail?.trim() ?? "",
      customerAddress: input.deliveryAddress.trim(),
      deliveryAddress: input.deliveryAddress.trim(),
      deliveryZoneId: deliveryZone.id,
      deliveryZoneName: deliveryZone.name.en || input.deliveryZoneName?.trim() || "",
      deliveryCharge,
      estimatedDeliveryTime:
        deliveryZone.estimatedDeliveryTime.en ||
        input.estimatedDeliveryTime.trim(),
      orderNote: input.orderNote?.trim() ?? "",
      paymentMethod: input.paymentMethod,
      transactionId:
        input.paymentMethod === "cod" ? "" : input.transactionId?.trim() ?? "",
      paymentStatus,
      orderStatus,
      statusHistory: [],
      items: serverItems.map(toFirestoreOrderItem),
      subtotal: serverSubtotal,
      discountAmount: serverDiscountAmount,
      discountType: couponResult.coupon?.discountType ?? "",
      total: serverTotal,
      couponCode: couponResult.coupon?.code ?? "",
      source: input.source?.trim() || "web",
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };
    const orderRef = await adminDb.collection("orders").add(orderDocument);
    const couponCode = couponResult.coupon?.code;

    if (couponCode) {
      // Usage increments only after the order document is successfully written.
      await incrementCouponUsage(couponCode, FieldValue, adminDb);
    }

    return {
      success: true,
      orderId: orderRef.id,
      orderNumber,
    };
  } catch (error) {
    console.error("Firestore order save failed", error);

    return {
      success: false,
      error: getOrderSaveErrorMessage(error),
    };
  }
}

async function incrementCouponUsage(
  couponCode: string,
  fieldValue: typeof import("firebase-admin/firestore").FieldValue,
  db: Awaited<typeof import("@/lib/firebase/admin")>["adminDb"],
) {
  try {
    const directRef = db.collection("coupons").doc(couponCode);
    const directSnapshot = await directRef.get();
    const couponRef = directSnapshot.exists
      ? directRef
      : (
          await db
            .collection("coupons")
            .where("code", "==", couponCode)
            .limit(1)
            .get()
        ).docs[0]?.ref;

    if (!couponRef) {
      return;
    }

    await couponRef.update({
      usedCount: fieldValue.increment(1),
      updatedAt: fieldValue.serverTimestamp(),
    });
  } catch (error) {
    console.warn("coupon usage increment skipped", error);
  }
}

function getOrderSaveErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("Failed to parse private key")) {
    return "Firebase Admin private key is invalid. Replace FIREBASE_PRIVATE_KEY with a fresh service account private_key value.";
  }

  if (message.includes("Missing Firebase Admin environment variables")) {
    return "Firebase Admin environment variables are missing.";
  }

  if (message.includes("Cannot find module '@opentelemetry/api'")) {
    return "Firebase Firestore runtime dependency is not loaded. Restart the dev server after installing @opentelemetry/api.";
  }

  return "Firestore save failed.";
}

function toFirestoreOrderItem(item: CreateOrderItemInput) {
  return {
    id: item.foodId,
    foodId: item.foodId,
    foodSlug: item.foodSlug,
    itemType: item.itemType,
    name: item.name,
    image: item.image,
    basePrice: item.basePrice,
    quantity: item.quantity,
    selectedSpiceLevel: item.selectedSpiceLevel ?? null,
    selectedAddons: item.selectedAddons,
    selectedToppings: item.selectedToppings,
    selectedComboOption: item.selectedComboOption ?? null,
    includedItems: item.includedItems ?? [],
    customerNote: item.customerNote?.trim() ?? "",
    lineTotal: item.itemTotal,
    itemTotal: item.itemTotal,
  };
}

function buildServerOrderItems(items: CreateOrderItemInput[]):
  | {
      success: true;
      items: CreateOrderItemInput[];
    }
  | {
      success: false;
      error: string;
    } {
  const serverItems: CreateOrderItemInput[] = [];

  for (const item of items) {
    const quantity = Number(item.quantity);
    const basePrice = toMoney(item.basePrice);

    if (!item.foodId.trim() || !item.foodSlug.trim() || !item.name.trim()) {
      return { success: false, error: "Invalid order item." };
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return { success: false, error: "Invalid item quantity." };
    }

    if (basePrice === null) {
      return { success: false, error: "Invalid item price." };
    }

    const selectedAddons = sanitizeOptions(item.selectedAddons);
    const selectedToppings = sanitizeOptions(item.selectedToppings);
    const selectedSpiceLevel = item.selectedSpiceLevel
      ? sanitizeOption(item.selectedSpiceLevel)
      : undefined;
    const selectedComboOption = item.selectedComboOption
      ? sanitizeOption(item.selectedComboOption)
      : undefined;

    if (
      selectedAddons === null ||
      selectedToppings === null ||
      selectedSpiceLevel === null ||
      selectedComboOption === null
    ) {
      return { success: false, error: "Invalid customization option." };
    }

    const unitTotal =
      basePrice +
      sumOptionPrices(selectedAddons) +
      sumOptionPrices(selectedToppings) +
      (selectedComboOption?.price ?? 0);
    const itemTotal = roundMoney(unitTotal * quantity);

    // Store a clean snapshot so future menu price edits do not rewrite history.
    serverItems.push({
      foodId: item.foodId.trim(),
      foodSlug: item.foodSlug.trim(),
      itemType: item.itemType === "combo" ? "combo" : "single",
      name: item.name.trim(),
      image: item.image.trim(),
      basePrice,
      quantity,
      selectedSpiceLevel,
      selectedAddons,
      selectedToppings,
      selectedComboOption,
      includedItems: item.includedItems?.map((includedItem) => includedItem.trim()).filter(Boolean) ?? [],
      customerNote: item.customerNote?.trim() ?? "",
      itemTotal,
    });
  }

  return { success: true, items: serverItems };
}

function sanitizeOptions(options: CreateOrderItemInput["selectedAddons"]) {
  const safeOptions = Array.isArray(options) ? options : [];
  const sanitized: CreateOrderSelectedOptionInput[] = [];

  for (const option of safeOptions) {
    const sanitizedOption = sanitizeOption(option);

    if (!sanitizedOption) {
      return null;
    }

    sanitized.push(sanitizedOption);
  }

  return sanitized;
}

function sanitizeOption(option: unknown) {
  if (!option || typeof option !== "object") {
    return null;
  }

  const record = option as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id.trim() : "";
  const name = typeof record.name === "string" ? record.name.trim() : "";
  const price = toMoney(Number(record.price));

  if (!id || !name || price === null) {
    return null;
  }

  return {
    id,
    name,
    price,
  };
}

async function getServerCouponDiscount(
  couponCode: string | undefined,
  subtotal: number,
  deliveryCharge: number,
):
  Promise<
    | {
        success: true;
        coupon: ValidatedCoupon | null;
      }
    | {
        success: false;
        error: string;
      }
  > {
  const normalizedCode = couponCode?.trim().toUpperCase();

  if (!normalizedCode) {
    return { success: true, coupon: null };
  }

  const result = await validateCoupon({
    code: normalizedCode,
    subtotal,
    deliveryCharge,
  });

  if (!result.valid) {
    return { success: false, error: result.error };
  }

  return { success: true, coupon: result.coupon };
}

function getTotalMismatchError(
  input: CreateOrderInput,
  serverTotals: {
    deliveryCharge: number;
    discountAmount: number;
    subtotal: number;
    total: number;
  },
) {
  if (
    !moneyEquals(input.subtotal, serverTotals.subtotal) ||
    !moneyEquals(input.deliveryCharge, serverTotals.deliveryCharge) ||
    !moneyEquals(input.discountAmount, serverTotals.discountAmount) ||
    !moneyEquals(input.total, serverTotals.total)
  ) {
    return "Order total changed. Please refresh checkout and try again.";
  }

  return null;
}

function isPaymentMethodEnabled(
  paymentMethod: CreateOrderInput["paymentMethod"],
  settings: Awaited<ReturnType<typeof getSiteSettings>>,
) {
  if (paymentMethod === "cod") {
    return settings.paymentSettings.codEnabled;
  }

  if (paymentMethod === "bkash") {
    return settings.paymentSettings.bkashEnabled;
  }

  if (paymentMethod === "nagad") {
    return settings.paymentSettings.nagadEnabled;
  }

  return false;
}

function toMoney(value: number) {
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }

  return roundMoney(value);
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function sumOptionPrices(options: CreateOrderSelectedOptionInput[]) {
  return roundMoney(options.reduce((total, option) => total + option.price, 0));
}

function moneyEquals(first: number, second: number) {
  return Math.abs(roundMoney(first) - roundMoney(second)) < 0.01;
}
