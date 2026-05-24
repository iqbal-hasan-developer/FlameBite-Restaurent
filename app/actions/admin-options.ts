"use server";

import "server-only";

/**
 * Admin global addon/topping actions.
 * Global options are copied into foods/combos when selected, while the global
 * collection remains the reusable source for future assignments.
 */
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminGlobalOption,
  AdminGlobalOptionInput,
  AdminGlobalOptionResult,
  AdminGlobalOptionsResult,
  LocalizedText,
} from "@/types/menu";

type OptionCollection = "addons" | "toppings";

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

type OptionPayload = Omit<
  AdminGlobalOption,
  "docId" | "createdAt" | "updatedAt"
>;

export async function getAdminAddons(
  idToken: string,
): Promise<AdminGlobalOptionsResult> {
  return getAdminOptions(idToken, "addons");
}

export async function getAdminToppings(
  idToken: string,
): Promise<AdminGlobalOptionsResult> {
  return getAdminOptions(idToken, "toppings");
}

export async function createAddon(
  idToken: string,
  input: AdminGlobalOptionInput,
): Promise<AdminGlobalOptionResult> {
  return createOption(idToken, "addons", input);
}

export async function updateAddon(
  idToken: string,
  optionDocId: string,
  input: AdminGlobalOptionInput,
): Promise<AdminGlobalOptionResult> {
  return updateOption(idToken, "addons", optionDocId, input);
}

export async function toggleAddonActive(
  idToken: string,
  optionDocId: string,
  isActive: boolean,
): Promise<AdminGlobalOptionResult> {
  return updateOptionFlag(idToken, "addons", optionDocId, isActive);
}

export async function archiveAddon(
  idToken: string,
  optionDocId: string,
): Promise<AdminGlobalOptionResult> {
  return updateOptionFlag(idToken, "addons", optionDocId, false);
}

export async function createTopping(
  idToken: string,
  input: AdminGlobalOptionInput,
): Promise<AdminGlobalOptionResult> {
  return createOption(idToken, "toppings", input);
}

export async function updateTopping(
  idToken: string,
  optionDocId: string,
  input: AdminGlobalOptionInput,
): Promise<AdminGlobalOptionResult> {
  return updateOption(idToken, "toppings", optionDocId, input);
}

export async function toggleToppingActive(
  idToken: string,
  optionDocId: string,
  isActive: boolean,
): Promise<AdminGlobalOptionResult> {
  return updateOptionFlag(idToken, "toppings", optionDocId, isActive);
}

export async function archiveTopping(
  idToken: string,
  optionDocId: string,
): Promise<AdminGlobalOptionResult> {
  return updateOptionFlag(idToken, "toppings", optionDocId, false);
}

async function getAdminOptions(
  idToken: string,
  collection: OptionCollection,
): Promise<AdminGlobalOptionsResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  try {
    const snapshot = await adminDb.collection(collection).get();
    const options = snapshot.docs
      .map(toAdminOption)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      success: true,
      options,
    };
  } catch (error) {
    console.error(`admin ${collection} load failed`, error);

    return {
      success: false,
      error: `${getOptionLabel(collection)} could not be loaded. Please try again.`,
    };
  }
}

async function createOption(
  idToken: string,
  collection: OptionCollection,
  input: AdminGlobalOptionInput,
): Promise<AdminGlobalOptionResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  const validationError = validateOptionInput(input, "create");

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  const stableId = normalizeSlug(input.id || input.slug || input.name.en);

  try {
    const ref = adminDb.collection(collection).doc(stableId);
    const snapshot = await ref.get();

    if (snapshot.exists) {
      return {
        success: false,
        error: `A ${getOptionLabel(collection).toLowerCase()} with this ID already exists.`,
      };
    }

    await ref.set({
      ...toOptionPayload(stableId, input),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const created = await ref.get();

    return {
      success: true,
      option: toAdminOption(created as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error(`admin ${collection} create failed`, error);

    return {
      success: false,
      error: `${getOptionLabel(collection)} could not be created. Please try again.`,
    };
  }
}

async function updateOption(
  idToken: string,
  collection: OptionCollection,
  optionDocId: string,
  input: AdminGlobalOptionInput,
): Promise<AdminGlobalOptionResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!optionDocId.trim()) {
    return {
      success: false,
      error: `${getOptionLabel(collection)} document ID is required.`,
    };
  }

  const validationError = validateOptionInput(input, "update");

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  try {
    const ref = adminDb.collection(collection).doc(optionDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: `${getOptionLabel(collection)} not found.`,
      };
    }

    const data = snapshot.data();
    const stableId = String(data?.id ?? snapshot.id);

    await ref.update({
      ...toOptionPayload(stableId, input),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      option: toAdminOption(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error(`admin ${collection} update failed`, error);

    return {
      success: false,
      error: `${getOptionLabel(collection)} could not be updated. Please try again.`,
    };
  }
}

async function updateOptionFlag(
  idToken: string,
  collection: OptionCollection,
  optionDocId: string,
  isActive: boolean,
): Promise<AdminGlobalOptionResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!optionDocId.trim()) {
    return {
      success: false,
      error: `${getOptionLabel(collection)} document ID is required.`,
    };
  }

  try {
    const ref = adminDb.collection(collection).doc(optionDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: `${getOptionLabel(collection)} not found.`,
      };
    }

    await ref.update({
      isActive,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      option: toAdminOption(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error(`admin ${collection} active update failed`, error);

    return {
      success: false,
      error: `${getOptionLabel(collection)} could not be updated. Please try again.`,
    };
  }
}

async function authenticateAdmin(idToken: string): Promise<AdminAuthResult> {
  // Addon/topping writes stay behind server auth because public foods copy these
  // records into customer-facing customization options.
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
    console.error("admin option token verification failed", error);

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

function validateOptionInput(
  input: AdminGlobalOptionInput,
  mode: "create" | "update",
) {
  if (!input.name.en.trim()) {
    return "English name is required.";
  }

  if (!input.name.bn.trim()) {
    return "Bangla name is required.";
  }

  if (mode === "create" && !normalizeSlug(input.id || input.slug || input.name.en)) {
    return "Stable option ID is required.";
  }

  if (!normalizeSlug(input.slug || input.name.en)) {
    return "Option slug is required.";
  }

  if (!Number.isFinite(input.price) || input.price < 0) {
    return "Price must be a valid number.";
  }

  if (!Number.isFinite(input.sortOrder)) {
    return "Sort order must be a valid number.";
  }

  return null;
}

function toOptionPayload(
  id: string,
  input: AdminGlobalOptionInput,
): OptionPayload {
  return {
    id,
    slug: normalizeSlug(input.slug || input.name.en),
    name: normalizeLocalizedText(input.name),
    price: Number(input.price) || 0,
    sortOrder: Number(input.sortOrder) || 0,
    isActive: Boolean(input.isActive),
  };
}

function toAdminOption(
  document: QueryDocumentSnapshot<DocumentData>,
): AdminGlobalOption {
  const data = document.data();
  const id = String(data.id ?? document.id);

  return {
    docId: document.id,
    id,
    slug: String(data.slug ?? id),
    name: toLocalizedText(data.name),
    price: toNumber(data.price),
    sortOrder: toNumber(data.sortOrder),
    isActive: data.isActive !== false,
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

function getOptionLabel(collection: OptionCollection) {
  return collection === "addons" ? "Addon" : "Topping";
}

function normalizeLocalizedText(value: LocalizedText): LocalizedText {
  return {
    en: value.en.trim(),
    bn: value.bn.trim(),
  };
}

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function toLocalizedText(value: unknown): LocalizedText {
  if (isLocalizedText(value)) {
    return value;
  }

  return {
    en: "",
    bn: "",
  };
}

function isLocalizedText(value: unknown): value is LocalizedText {
  return (
    typeof value === "object" &&
    value !== null &&
    "en" in value &&
    "bn" in value &&
    typeof (value as LocalizedText).en === "string" &&
    typeof (value as LocalizedText).bn === "string"
  );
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
