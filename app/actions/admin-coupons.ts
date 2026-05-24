"use server";

import "server-only";

/**
 * Admin coupon management actions.
 * Coupon rules are edited by admins but validated server-side during checkout
 * before any discount is trusted or usage is incremented.
 */
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminCoupon,
  AdminCouponInput,
  AdminCouponResult,
  AdminCouponsResult,
  CouponDiscountType,
  LocalizedText,
} from "@/types/order";

type AdminAuthResult =
  | {
      success: true;
      email: string;
    }
  | {
      success: false;
      error: string;
      email?: string;
    };

type FirebaseTimestampLike = {
  toDate: () => Date;
};

export async function getAdminCoupons(
  idToken: string,
): Promise<AdminCouponsResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  try {
    const snapshot = await adminDb.collection("coupons").get();
    const coupons = snapshot.docs
      .map(toAdminCoupon)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return { success: true, coupons };
  } catch (error) {
    console.error("admin coupons load failed", error);

    return {
      success: false,
      error: "Coupons could not be loaded. Please try again.",
    };
  }
}

export async function createCoupon(
  idToken: string,
  input: AdminCouponInput,
): Promise<AdminCouponResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  const validationError = validateCouponInput(input);

  if (validationError) {
    return { success: false, error: validationError };
  }

  const code = normalizeCouponCode(input.code);

  try {
    const ref = adminDb.collection("coupons").doc(code);
    const snapshot = await ref.get();

    if (snapshot.exists) {
      return {
        success: false,
        error: "A coupon with this code already exists.",
      };
    }

    await ref.set({
      ...toCouponPayload(code, input),
      usedCount: 0,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const created = await ref.get();

    return {
      success: true,
      coupon: toAdminCoupon(created as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin coupon create failed", error);

    return {
      success: false,
      error: "Coupon could not be created. Please try again.",
    };
  }
}

export async function updateCoupon(
  idToken: string,
  couponDocId: string,
  input: AdminCouponInput,
): Promise<AdminCouponResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  if (!couponDocId.trim()) {
    return { success: false, error: "Coupon document ID is required." };
  }

  const validationError = validateCouponInput(input);

  if (validationError) {
    return { success: false, error: validationError };
  }

  try {
    const ref = adminDb.collection("coupons").doc(couponDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return { success: false, error: "Coupon not found." };
    }

    const data = snapshot.data();
    const code = normalizeCouponCode(String(data?.code ?? snapshot.id));

    await ref.update({
      ...toCouponPayload(code, input),
      usedCount: toNumber(data?.usedCount),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      coupon: toAdminCoupon(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin coupon update failed", error);

    return {
      success: false,
      error: "Coupon could not be updated. Please try again.",
    };
  }
}

export async function toggleCouponActive(
  idToken: string,
  couponDocId: string,
  isActive: boolean,
): Promise<AdminCouponResult> {
  return updateCouponFlags(idToken, couponDocId, { isActive });
}

export async function archiveCoupon(
  idToken: string,
  couponDocId: string,
): Promise<AdminCouponResult> {
  return updateCouponFlags(idToken, couponDocId, {
    isActive: false,
    isArchived: true,
  });
}

async function updateCouponFlags(
  idToken: string,
  couponDocId: string,
  flags: Partial<Pick<AdminCoupon, "isActive" | "isArchived">>,
): Promise<AdminCouponResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  if (!couponDocId.trim()) {
    return { success: false, error: "Coupon document ID is required." };
  }

  try {
    const ref = adminDb.collection("coupons").doc(couponDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return { success: false, error: "Coupon not found." };
    }

    await ref.update({
      ...flags,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      coupon: toAdminCoupon(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin coupon flag update failed", error);

    return {
      success: false,
      error: "Coupon could not be updated. Please try again.",
    };
  }
}

async function authenticateAdmin(idToken: string): Promise<AdminAuthResult> {
  // Coupon rules affect order totals, so only allowlisted admins can read/write
  // them through the Admin SDK.
  if (!idToken.trim()) {
    return { success: false, error: "Admin login is required." };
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

    return { success: true, email };
  } catch (error) {
    console.error("admin coupon token verification failed", error);

    return {
      success: false,
      error: "Admin session could not be verified. Please log in again.",
    };
  }
}

function validateCouponInput(input: AdminCouponInput) {
  const code = normalizeCouponCode(input.code);

  if (!code) {
    return "Coupon code is required.";
  }

  if (!input.title.en.trim()) {
    return "English coupon title is required.";
  }

  if (!input.title.bn.trim()) {
    return "Bangla coupon title is required.";
  }

  if (!["percentage", "fixed", "free_delivery"].includes(input.discountType)) {
    return "Discount type is required.";
  }

  if (input.discountType === "percentage") {
    if (input.discountValue < 1 || input.discountValue > 100) {
      return "Percentage discount must be between 1 and 100.";
    }
  } else if (input.discountType === "fixed") {
    if (input.discountValue <= 0) {
      return "Fixed discount must be greater than 0.";
    }
  } else if (input.discountValue < 0) {
    return "Free delivery discount value cannot be negative.";
  }

  if (input.minimumOrderAmount < 0) {
    return "Minimum order amount must not be negative.";
  }

  if (input.maximumDiscountAmount < 0) {
    return "Maximum discount amount must not be negative.";
  }

  if (input.usageLimit && input.usageLimit < 1) {
    return "Usage limit must be positive.";
  }

  if (input.startsAt && input.expiresAt) {
    const startsAt = new Date(input.startsAt).getTime();
    const expiresAt = new Date(input.expiresAt).getTime();

    if (Number.isFinite(startsAt) && Number.isFinite(expiresAt) && expiresAt <= startsAt) {
      return "Expiry date must be after start date.";
    }
  }

  return null;
}

function toCouponPayload(code: string, input: AdminCouponInput) {
  return {
    id: code,
    code,
    title: normalizeLocalizedText(input.title),
    description: normalizeLocalizedText(input.description),
    discountType: input.discountType,
    discountValue: Number(input.discountValue) || 0,
    minimumOrderAmount: Number(input.minimumOrderAmount) || 0,
    maximumDiscountAmount: Number(input.maximumDiscountAmount) || 0,
    usageLimit: Number(input.usageLimit) || 0,
    startsAt: input.startsAt?.trim() || "",
    expiresAt: input.expiresAt?.trim() || "",
    isActive: Boolean(input.isActive),
    isArchived: false,
    sortOrder: Number(input.sortOrder) || 0,
  };
}

function toAdminCoupon(
  document: QueryDocumentSnapshot<DocumentData>,
): AdminCoupon {
  const data = document.data();
  const code = normalizeCouponCode(String(data.code ?? document.id));

  return {
    docId: document.id,
    id: String(data.id ?? code),
    code,
    title: toLocalizedText(data.title),
    description: toLocalizedText(data.description),
    discountType: toDiscountType(data.discountType),
    discountValue: toNumber(data.discountValue),
    minimumOrderAmount: toNumber(data.minimumOrderAmount),
    maximumDiscountAmount: toNumber(data.maximumDiscountAmount),
    usageLimit: toNumber(data.usageLimit),
    usedCount: toNumber(data.usedCount),
    startsAt: serializeDateLike(data.startsAt),
    expiresAt: serializeDateLike(data.expiresAt),
    isActive: data.isActive !== false,
    isArchived: data.isArchived === true,
    sortOrder: toNumber(data.sortOrder),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

function normalizeCouponCode(value: string) {
  return value.trim().toUpperCase().replace(/\s+/g, "");
}

function toDiscountType(value: unknown): CouponDiscountType {
  if (value === "fixed" || value === "free_delivery") {
    return value;
  }

  return "percentage";
}

function normalizeLocalizedText(value: LocalizedText): LocalizedText {
  return {
    en: value.en.trim(),
    bn: value.bn.trim(),
  };
}

function toLocalizedText(value: unknown): LocalizedText {
  if (
    typeof value === "object" &&
    value !== null &&
    "en" in value &&
    "bn" in value
  ) {
    return {
      en: String((value as LocalizedText).en ?? ""),
      bn: String((value as LocalizedText).bn ?? ""),
    };
  }

  return { en: "", bn: "" };
}

function toNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function serializeDateLike(value: unknown) {
  const serializedTimestamp = serializeTimestamp(value);

  if (serializedTimestamp) {
    return serializedTimestamp;
  }

  return typeof value === "string" && value.trim() ? value : null;
}

function serializeTimestamp(value: unknown) {
  if (isFirestoreTimestamp(value)) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return null;
}

function isFirestoreTimestamp(value: unknown): value is FirebaseTimestampLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as FirebaseTimestampLike).toDate === "function"
  );
}

function getAdminEmailAllowlist() {
  return (process.env.ADMIN_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}
