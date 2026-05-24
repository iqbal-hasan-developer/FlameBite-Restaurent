"use server";

import "server-only";

/**
 * Public order tracking lookup.
 * Requires both order number and customer phone so users cannot broadly read
 * Firestore orders from the browser.
 */
import {
  isValidBangladeshPhone,
  normalizeBangladeshPhone,
} from "@/lib/orders/phone";
import type {
  CreateOrderItemInput,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  TrackOrderInput,
  TrackOrderResult,
  TrackedOrder,
} from "@/types/order";

type FirestoreTimestampLike = {
  toDate: () => Date;
};

export async function getOrderByTracking(
  input: TrackOrderInput,
): Promise<TrackOrderResult> {
  const orderNumber = input.orderNumber.trim().toUpperCase();
  const customerPhone = normalizeBangladeshPhone(input.customerPhone);

  if (!orderNumber) {
    return {
      success: false,
      error: "Order number is required.",
    };
  }

  if (!input.customerPhone.trim()) {
    return {
      success: false,
      error: "Phone number is required.",
    };
  }

  if (!isValidBangladeshPhone(input.customerPhone)) {
    return {
      success: false,
      error: "Enter a valid Bangladesh phone number.",
    };
  }

  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    const snapshot = await adminDb
      .collection("orders")
      .where("orderNumber", "==", orderNumber)
      .where("customerPhone", "==", customerPhone)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return {
        success: false,
        error: "No order found with this order number and phone number.",
      };
    }

    const document = snapshot.docs[0];

    return {
      success: true,
      order: toTrackedOrder(document.id, document.data()),
    };
  } catch (error) {
    console.error("tracking lookup failed", error);

    return {
      success: false,
      error: getTrackingErrorMessage(error),
    };
  }
}

function toTrackedOrder(
  orderId: string,
  data: Record<string, unknown>,
): TrackedOrder {
  return {
    orderId,
    orderNumber: String(data.orderNumber ?? ""),
    customerName: String(data.customerName ?? ""),
    customerPhone: String(data.customerPhone ?? ""),
    deliveryAddress: String(data.deliveryAddress ?? ""),
    deliveryZoneName: String(data.deliveryZoneName ?? ""),
    estimatedDeliveryTime: String(data.estimatedDeliveryTime ?? ""),
    paymentMethod: toPaymentMethod(data.paymentMethod),
    paymentStatus: toPaymentStatus(data.paymentStatus),
    orderStatus: toOrderStatus(data.orderStatus),
    items: Array.isArray(data.items)
      ? (data.items as CreateOrderItemInput[])
      : [],
    subtotal: toNumber(data.subtotal),
    deliveryCharge: toNumber(data.deliveryCharge),
    discountAmount: toNumber(data.discountAmount),
    total: toNumber(data.total),
    couponCode: String(data.couponCode ?? ""),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

function serializeTimestamp(value: unknown) {
  if (isFirestoreTimestamp(value)) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return typeof value === "string" ? value : null;
}

function isFirestoreTimestamp(value: unknown): value is FirestoreTimestampLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as FirestoreTimestampLike).toDate === "function"
  );
}

function toNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toPaymentMethod(value: unknown): PaymentMethod {
  return value === "bkash" || value === "nagad" ? value : "cod";
}

function toPaymentStatus(value: unknown): PaymentStatus {
  const statuses: PaymentStatus[] = [
    "pending",
    "payment_submitted",
    "payment_verified",
    "failed",
    "refunded",
  ];

  return statuses.includes(value as PaymentStatus)
    ? (value as PaymentStatus)
    : "pending";
}

function toOrderStatus(value: unknown): OrderStatus {
  const statuses: OrderStatus[] = [
    "pending",
    "confirmed",
    "preparing",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ];

  return statuses.includes(value as OrderStatus)
    ? (value as OrderStatus)
    : "pending";
}

function getTrackingErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("Missing Firebase Admin environment variables")) {
    return "Firebase Admin environment variables are missing.";
  }

  if (message.includes("Failed to parse private key")) {
    return "Firebase Admin private key is invalid.";
  }

  return "Order lookup failed. Please try again.";
}
