"use server";

import "server-only";

/**
 * Admin order management actions.
 * Every read/write verifies the Firebase ID token against ADMIN_EMAIL_ALLOWLIST
 * before using Firebase Admin SDK to access private order documents.
 */
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminAccessResult,
  AdminOrder,
  AdminOrderResult,
  AdminOrdersResult,
  AdminStatusUpdateResult,
  CreateOrderItemInput,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StatusHistoryEntry,
} from "@/types/order";

type FirebaseTimestampLike = {
  toDate: () => Date;
};

const validOrderStatuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const validPaymentStatuses: PaymentStatus[] = [
  "pending",
  "payment_submitted",
  "payment_verified",
  "failed",
  "refunded",
];

export async function verifyAdminAccess(
  idToken: string,
): Promise<AdminAccessResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return admin;
  }

  return {
    success: true,
    email: admin.email,
  };
}

export async function getAdminOrders(
  idToken: string,
): Promise<AdminOrdersResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  try {
    const snapshot = await adminDb
      .collection("orders")
      .orderBy("createdAt", "desc")
      .limit(100)
      .get();

    return {
      success: true,
      orders: snapshot.docs.map(toAdminOrder),
    };
  } catch (error) {
    console.error("admin orders load failed", error);

    return {
      success: false,
      error: "Orders could not be loaded. Please try again.",
    };
  }
}

export async function getAdminOrderById(
  idToken: string,
  orderId: string,
): Promise<AdminOrderResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!orderId.trim()) {
    return {
      success: false,
      error: "Order ID is required.",
    };
  }

  try {
    const document = await adminDb.collection("orders").doc(orderId).get();

    if (!document.exists) {
      return {
        success: false,
        error: "Order not found.",
      };
    }

    return {
      success: true,
      order: toAdminOrder(document as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin order detail load failed", error);

    return {
      success: false,
      error: "Order details could not be loaded. Please try again.",
    };
  }
}

export async function updateOrderStatus(
  idToken: string,
  orderId: string,
  orderStatus: OrderStatus,
): Promise<AdminStatusUpdateResult> {
  if (!validOrderStatuses.includes(orderStatus)) {
    return {
      success: false,
      error: "Invalid order status.",
    };
  }

  return updateStatus(idToken, orderId, "order", orderStatus);
}

export async function updatePaymentStatus(
  idToken: string,
  orderId: string,
  paymentStatus: PaymentStatus,
): Promise<AdminStatusUpdateResult> {
  if (!validPaymentStatuses.includes(paymentStatus)) {
    return {
      success: false,
      error: "Invalid payment status.",
    };
  }

  return updateStatus(idToken, orderId, "payment", paymentStatus);
}

export async function updateOrderAndPaymentStatus(
  idToken: string,
  orderId: string,
  statuses: {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
  },
): Promise<AdminStatusUpdateResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (statuses.orderStatus && !validOrderStatuses.includes(statuses.orderStatus)) {
    return {
      success: false,
      error: "Invalid order status.",
    };
  }

  if (
    statuses.paymentStatus &&
    !validPaymentStatuses.includes(statuses.paymentStatus)
  ) {
    return {
      success: false,
      error: "Invalid payment status.",
    };
  }

  try {
    const orderRef = adminDb.collection("orders").doc(orderId);
    const snapshot = await orderRef.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Order not found.",
      };
    }

    const currentOrder = toAdminOrder(
      snapshot as QueryDocumentSnapshot<DocumentData>,
    );
    const historyEntries: StatusHistoryEntry[] = [];
    const updatePayload: Record<string, unknown> = {
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (statuses.orderStatus && statuses.orderStatus !== currentOrder.orderStatus) {
      updatePayload.orderStatus = statuses.orderStatus;
      historyEntries.push(
        createHistoryEntry(
          "order",
          currentOrder.orderStatus,
          statuses.orderStatus,
          admin.email,
        ),
      );
    }

    if (
      statuses.paymentStatus &&
      statuses.paymentStatus !== currentOrder.paymentStatus
    ) {
      updatePayload.paymentStatus = statuses.paymentStatus;
      historyEntries.push(
        createHistoryEntry(
          "payment",
          currentOrder.paymentStatus,
          statuses.paymentStatus,
          admin.email,
        ),
      );
    }

    if (historyEntries.length) {
      updatePayload.statusHistory = FieldValue.arrayUnion(...historyEntries);
    }

    await orderRef.update(updatePayload);

    const updatedSnapshot = await orderRef.get();

    return {
      success: true,
      order: toAdminOrder(updatedSnapshot as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin combined status update failed", error);

    return {
      success: false,
      error: "Order status could not be updated. Please try again.",
    };
  }
}

async function updateStatus(
  idToken: string,
  orderId: string,
  type: "order" | "payment",
  nextStatus: OrderStatus | PaymentStatus,
): Promise<AdminStatusUpdateResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!orderId.trim()) {
    return {
      success: false,
      error: "Order ID is required.",
    };
  }

  try {
    const orderRef = adminDb.collection("orders").doc(orderId);
    const snapshot = await orderRef.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Order not found.",
      };
    }

    const currentOrder = toAdminOrder(
      snapshot as QueryDocumentSnapshot<DocumentData>,
    );
    const currentStatus =
      type === "order" ? currentOrder.orderStatus : currentOrder.paymentStatus;
    const statusField = type === "order" ? "orderStatus" : "paymentStatus";
    const updatePayload: Record<string, unknown> = {
      [statusField]: nextStatus,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (currentStatus !== nextStatus) {
      updatePayload.statusHistory = FieldValue.arrayUnion(
        createHistoryEntry(type, currentStatus, nextStatus, admin.email),
      );
    }

    await orderRef.update(updatePayload);

    const updatedSnapshot = await orderRef.get();

    return {
      success: true,
      order: toAdminOrder(updatedSnapshot as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin status update failed", error);

    return {
      success: false,
      error: "Order status could not be updated. Please try again.",
    };
  }
}

async function authenticateAdmin(
  idToken: string,
): Promise<AdminAccessResult> {
  // Firebase Auth proves identity; the allowlist decides whether that identity
  // can operate this restaurant admin dashboard.
  if (!idToken.trim()) {
    return {
      success: false,
      error: "Admin login is required.",
    };
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const email = decodedToken.email?.toLowerCase() ?? "";

    if (!email) {
      return {
        success: false,
        error: "Authenticated user does not have an email address.",
      };
    }

    if (!getAdminEmailAllowlist().includes(email)) {
      return {
        success: false,
        error: "This email is not authorized for admin access.",
        email,
      };
    }

    return {
      success: true,
      email,
    };
  } catch (error) {
    console.error("admin token verification failed", error);

    return {
      success: false,
      error: "Admin session could not be verified. Please log in again.",
    };
  }
}

function getAdminEmailAllowlist() {
  return (process.env.ADMIN_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function toAdminOrder(
  document: QueryDocumentSnapshot<DocumentData>,
): AdminOrder {
  const data = document.data();

  return {
    orderId: document.id,
    orderNumber: String(data.orderNumber ?? ""),
    customerName: String(data.customerName ?? ""),
    customerPhone: String(data.customerPhone ?? ""),
    customerEmail: String(data.customerEmail ?? ""),
    deliveryAddress: String(data.deliveryAddress ?? ""),
    deliveryZoneId: String(data.deliveryZoneId ?? ""),
    deliveryZoneName: String(data.deliveryZoneName ?? ""),
    estimatedDeliveryTime: String(data.estimatedDeliveryTime ?? ""),
    orderNote: String(data.orderNote ?? ""),
    paymentMethod: toPaymentMethod(data.paymentMethod),
    transactionId: String(data.transactionId ?? ""),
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
    source: String(data.source ?? ""),
    statusHistory: toStatusHistory(data.statusHistory),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

function createHistoryEntry(
  type: "order" | "payment",
  from: OrderStatus | PaymentStatus,
  to: OrderStatus | PaymentStatus,
  updatedBy: string,
): StatusHistoryEntry {
  return {
    type,
    from,
    to,
    updatedAt: new Date().toISOString(),
    updatedBy,
  };
}

function toStatusHistory(value: unknown): StatusHistoryEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isStatusHistoryEntry);
}

function isStatusHistoryEntry(value: unknown): value is StatusHistoryEntry {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    "from" in value &&
    "to" in value &&
    "updatedAt" in value &&
    "updatedBy" in value
  );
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

function isFirestoreTimestamp(value: unknown): value is FirebaseTimestampLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as FirebaseTimestampLike).toDate === "function"
  );
}

function toNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function toPaymentMethod(value: unknown): PaymentMethod {
  return value === "bkash" || value === "nagad" ? value : "cod";
}

function toPaymentStatus(value: unknown): PaymentStatus {
  return validPaymentStatuses.includes(value as PaymentStatus)
    ? (value as PaymentStatus)
    : "pending";
}

function toOrderStatus(value: unknown): OrderStatus {
  return validOrderStatuses.includes(value as OrderStatus)
    ? (value as OrderStatus)
    : "pending";
}
