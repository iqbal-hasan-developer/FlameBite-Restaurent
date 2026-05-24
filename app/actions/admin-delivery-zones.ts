"use server";

import "server-only";

/**
 * Admin delivery zone management actions.
 * Checkout uses active, non-archived zones from Firestore and falls back to
 * local zones only when Firestore config is unavailable.
 */
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminDeliveryZone,
  AdminDeliveryZoneInput,
  AdminDeliveryZoneResult,
  AdminDeliveryZonesResult,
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

export async function getAdminDeliveryZones(
  idToken: string,
): Promise<AdminDeliveryZonesResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  try {
    const snapshot = await adminDb.collection("deliveryZones").get();
    const zones = snapshot.docs
      .map(toAdminDeliveryZone)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return { success: true, zones };
  } catch (error) {
    console.error("admin delivery zones load failed", error);

    return {
      success: false,
      error: "Delivery zones could not be loaded. Please try again.",
    };
  }
}

export async function createDeliveryZone(
  idToken: string,
  input: AdminDeliveryZoneInput,
): Promise<AdminDeliveryZoneResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  const validationError = validateDeliveryZoneInput(input, "create");

  if (validationError) {
    return { success: false, error: validationError };
  }

  const stableId = normalizeSlug(input.id || input.slug || input.name.en);

  try {
    const ref = adminDb.collection("deliveryZones").doc(stableId);
    const snapshot = await ref.get();

    if (snapshot.exists) {
      return {
        success: false,
        error: "A delivery zone with this ID already exists.",
      };
    }

    await ref.set({
      ...toDeliveryZonePayload(stableId, input),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const created = await ref.get();

    return {
      success: true,
      zone: toAdminDeliveryZone(
        created as QueryDocumentSnapshot<DocumentData>,
      ),
    };
  } catch (error) {
    console.error("admin delivery zone create failed", error);

    return {
      success: false,
      error: "Delivery zone could not be created. Please try again.",
    };
  }
}

export async function updateDeliveryZone(
  idToken: string,
  zoneDocId: string,
  input: AdminDeliveryZoneInput,
): Promise<AdminDeliveryZoneResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  if (!zoneDocId.trim()) {
    return { success: false, error: "Delivery zone document ID is required." };
  }

  const validationError = validateDeliveryZoneInput(input, "update");

  if (validationError) {
    return { success: false, error: validationError };
  }

  try {
    const ref = adminDb.collection("deliveryZones").doc(zoneDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return { success: false, error: "Delivery zone not found." };
    }

    const data = snapshot.data();
    const stableId = String(data?.id ?? snapshot.id);

    await ref.update({
      ...toDeliveryZonePayload(stableId, input),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      zone: toAdminDeliveryZone(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin delivery zone update failed", error);

    return {
      success: false,
      error: "Delivery zone could not be updated. Please try again.",
    };
  }
}

export async function toggleDeliveryZoneActive(
  idToken: string,
  zoneDocId: string,
  isActive: boolean,
): Promise<AdminDeliveryZoneResult> {
  return updateDeliveryZoneFlags(idToken, zoneDocId, { isActive });
}

export async function archiveDeliveryZone(
  idToken: string,
  zoneDocId: string,
): Promise<AdminDeliveryZoneResult> {
  return updateDeliveryZoneFlags(idToken, zoneDocId, {
    isActive: false,
    isArchived: true,
  });
}

async function updateDeliveryZoneFlags(
  idToken: string,
  zoneDocId: string,
  flags: Partial<Pick<AdminDeliveryZone, "isActive" | "isArchived">>,
): Promise<AdminDeliveryZoneResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  if (!zoneDocId.trim()) {
    return { success: false, error: "Delivery zone document ID is required." };
  }

  try {
    const ref = adminDb.collection("deliveryZones").doc(zoneDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return { success: false, error: "Delivery zone not found." };
    }

    await ref.update({
      ...flags,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      zone: toAdminDeliveryZone(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin delivery zone flag update failed", error);

    return {
      success: false,
      error: "Delivery zone could not be updated. Please try again.",
    };
  }
}

async function authenticateAdmin(idToken: string): Promise<AdminAuthResult> {
  // Delivery zones affect checkout charges and must be managed only by
  // allowlisted admins.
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
    console.error("admin delivery zone token verification failed", error);

    return {
      success: false,
      error: "Admin session could not be verified. Please log in again.",
    };
  }
}

function validateDeliveryZoneInput(
  input: AdminDeliveryZoneInput,
  mode: "create" | "update",
) {
  if (!input.name.en.trim()) {
    return "English delivery zone name is required.";
  }

  if (!input.name.bn.trim()) {
    return "Bangla delivery zone name is required.";
  }

  if (mode === "create" && !normalizeSlug(input.id || input.slug || input.name.en)) {
    return "Stable delivery zone ID is required.";
  }

  if (!normalizeSlug(input.slug || input.name.en)) {
    return "Delivery zone slug is required.";
  }

  if (!Number.isFinite(input.deliveryCharge) || input.deliveryCharge < 0) {
    return "Delivery charge must not be negative.";
  }

  if (!Number.isFinite(input.minimumOrderAmount) || input.minimumOrderAmount < 0) {
    return "Minimum order amount must not be negative.";
  }

  if (!Number.isFinite(input.freeDeliveryAbove) || input.freeDeliveryAbove < 0) {
    return "Free delivery threshold must not be negative.";
  }

  if (!Number.isFinite(input.sortOrder)) {
    return "Sort order must be a valid number.";
  }

  return null;
}

function toDeliveryZonePayload(id: string, input: AdminDeliveryZoneInput) {
  return {
    id,
    slug: normalizeSlug(input.slug || input.name.en),
    name: normalizeLocalizedText(input.name),
    deliveryCharge: Number(input.deliveryCharge) || 0,
    estimatedDeliveryTime: normalizeLocalizedText(input.estimatedDeliveryTime),
    minimumOrderAmount: Number(input.minimumOrderAmount) || 0,
    freeDeliveryAbove: Number(input.freeDeliveryAbove) || 0,
    isActive: Boolean(input.isActive),
    isArchived: false,
    sortOrder: Number(input.sortOrder) || 0,
  };
}

function toAdminDeliveryZone(
  document: QueryDocumentSnapshot<DocumentData>,
): AdminDeliveryZone {
  const data = document.data();
  const id = String(data.id ?? document.id);

  return {
    docId: document.id,
    id,
    slug: String(data.slug ?? id),
    name: toLocalizedText(data.name),
    deliveryCharge: toNumber(data.deliveryCharge ?? data.charge),
    estimatedDeliveryTime: toLocalizedText(data.estimatedDeliveryTime),
    minimumOrderAmount: toNumber(data.minimumOrderAmount),
    freeDeliveryAbove: toNumber(data.freeDeliveryAbove),
    isActive: data.isActive !== false,
    isArchived: data.isArchived === true,
    sortOrder: toNumber(data.sortOrder),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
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

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function toNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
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

function getAdminEmailAllowlist() {
  return (process.env.ADMIN_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}
