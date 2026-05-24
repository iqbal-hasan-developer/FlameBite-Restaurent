"use server";

import "server-only";

/**
 * Coupon validation for checkout.
 * Customers only send a code and totals; rules stay server-side so inactive,
 * expired, usage-limited, and minimum-order coupons cannot be bypassed.
 */
import type {
  CouponDiscountType,
  LocalizedText,
  ValidateCouponInput,
  ValidateCouponResult,
} from "@/types/order";

type CouponRecord = {
  code: string;
  title: LocalizedText;
  discountType: CouponDiscountType;
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscountAmount: number;
  usageLimit: number;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  isArchived: boolean;
};

type FirestoreTimestampLike = {
  toDate: () => Date;
};

const fallbackCoupons: CouponRecord[] = [
  {
    code: "WELCOME10",
    title: { en: "10% off", bn: "১০% ছাড়" },
    discountType: "percentage",
    discountValue: 10,
    minimumOrderAmount: 0,
    maximumDiscountAmount: 0,
    usageLimit: 0,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    isActive: true,
    isArchived: false,
  },
  {
    code: "FREEDEL",
    title: { en: "Free delivery", bn: "ফ্রি ডেলিভারি" },
    discountType: "free_delivery",
    discountValue: 0,
    minimumOrderAmount: 0,
    maximumDiscountAmount: 0,
    usageLimit: 0,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    isActive: true,
    isArchived: false,
  },
  {
    code: "FLAT100",
    title: { en: "৳100 off", bn: "৳১০০ ছাড়" },
    discountType: "fixed",
    discountValue: 100,
    minimumOrderAmount: 500,
    maximumDiscountAmount: 0,
    usageLimit: 0,
    usedCount: 0,
    startsAt: null,
    expiresAt: null,
    isActive: true,
    isArchived: false,
  },
];

export async function validateCoupon(
  input: ValidateCouponInput,
): Promise<ValidateCouponResult> {
  const code = normalizeCouponCode(input.code);
  const subtotal = toValidAmount(input.subtotal);
  const deliveryCharge = toValidAmount(input.deliveryCharge);

  if (!code) {
    return {
      valid: false,
      error: "Enter a coupon code.",
    };
  }

  if (subtotal <= 0) {
    return {
      valid: false,
      error: "Add items before applying a coupon.",
    };
  }

  const coupon = await getCouponRecord(code);

  if (!coupon) {
    return {
      valid: false,
      error: "Invalid coupon code.",
    };
  }

  const validationError = validateCouponRecord(coupon, subtotal);

  if (validationError) {
    return {
      valid: false,
      error: validationError,
    };
  }

  const discountAmount = calculateDiscountAmount(
    coupon,
    subtotal,
    deliveryCharge,
  );

  if (discountAmount <= 0 && coupon.discountType !== "free_delivery") {
    return {
      valid: false,
      error: "This coupon does not change the order total.",
    };
  }

  return {
    valid: true,
    coupon: {
      code,
      discountType: coupon.discountType,
      discountAmount,
      title: coupon.title,
      message: {
        en: `${code} applied successfully.`,
        bn: `${code} সফলভাবে প্রয়োগ হয়েছে।`,
      },
    },
  };
}

async function getCouponRecord(code: string) {
  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    const directSnapshot = await adminDb.collection("coupons").doc(code).get();

    if (directSnapshot.exists) {
      return toCouponRecord(directSnapshot.id, directSnapshot.data());
    }

    const querySnapshot = await adminDb
      .collection("coupons")
      .where("code", "==", code)
      .limit(1)
      .get();

    if (!querySnapshot.empty) {
      const document = querySnapshot.docs[0];

      return toCouponRecord(document.id, document.data());
    }
  } catch (error) {
    console.error("coupon validation Firestore lookup failed", error);
  }

  return fallbackCoupons.find((coupon) => coupon.code === code) ?? null;
}

function validateCouponRecord(coupon: CouponRecord, subtotal: number) {
  if (!coupon.isActive || coupon.isArchived) {
    return "This coupon is not active.";
  }

  const now = Date.now();
  const startsAt = coupon.startsAt ? new Date(coupon.startsAt).getTime() : null;
  const expiresAt = coupon.expiresAt ? new Date(coupon.expiresAt).getTime() : null;

  if (startsAt && Number.isFinite(startsAt) && now < startsAt) {
    return "This coupon is not active yet.";
  }

  if (expiresAt && Number.isFinite(expiresAt) && now > expiresAt) {
    return "This coupon has expired.";
  }

  if (coupon.minimumOrderAmount > subtotal) {
    return `Minimum order amount is ৳${coupon.minimumOrderAmount}.`;
  }

  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return "This coupon has reached its usage limit.";
  }

  return null;
}

function calculateDiscountAmount(
  coupon: CouponRecord,
  subtotal: number,
  deliveryCharge: number,
) {
  if (coupon.discountType === "percentage") {
    const rawDiscount = Math.round((subtotal * coupon.discountValue) / 100);
    const cap = coupon.maximumDiscountAmount;

    return Math.min(rawDiscount, cap > 0 ? cap : rawDiscount, subtotal);
  }

  if (coupon.discountType === "fixed") {
    return Math.min(coupon.discountValue, subtotal);
  }

  return deliveryCharge;
}

function toCouponRecord(documentId: string, data: unknown): CouponRecord | null {
  if (!data || typeof data !== "object") {
    return null;
  }

  const record = data as Record<string, unknown>;

  return {
    code: normalizeCouponCode(String(record.code ?? documentId)),
    title: toLocalizedText(record.title),
    discountType: toDiscountType(record.discountType),
    discountValue: toNumber(record.discountValue),
    minimumOrderAmount: toNumber(record.minimumOrderAmount),
    maximumDiscountAmount: toNumber(record.maximumDiscountAmount),
    usageLimit: toNumber(record.usageLimit),
    usedCount: toNumber(record.usedCount),
    startsAt: serializeDateLike(record.startsAt),
    expiresAt: serializeDateLike(record.expiresAt),
    isActive: record.isActive !== false,
    isArchived: record.isArchived === true,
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

function toValidAmount(value: number) {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function serializeDateLike(value: unknown) {
  if (isFirestoreTimestamp(value)) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return typeof value === "string" && value.trim() ? value : null;
}

function isFirestoreTimestamp(value: unknown): value is FirestoreTimestampLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as FirestoreTimestampLike).toDate === "function"
  );
}
