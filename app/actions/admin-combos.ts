"use server";

import "server-only";

/**
 * Admin combo management actions.
 * Uses real Firestore doc IDs for updates so seeded and newly created combos
 * can be edited even when their stable slug/id differs from the document id.
 */
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminCombo,
  AdminComboInput,
  AdminComboResult,
  AdminCombosResult,
  FirestoreComboOption,
  FirestoreIncludedItem,
  FirestoreMenuChoice,
  LocalizedText,
} from "@/types/menu";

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

type ComboPayload = Omit<AdminCombo, "docId" | "createdAt" | "updatedAt">;

export async function getAdminCombos(
  idToken: string,
): Promise<AdminCombosResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  try {
    const snapshot = await adminDb.collection("combos").get();
    const combos = snapshot.docs
      .map(toAdminCombo)
      .filter((combo) => combo.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      success: true,
      combos,
    };
  } catch (error) {
    console.error("admin combos load failed", error);

    return {
      success: false,
      error: "Combos could not be loaded. Please try again.",
    };
  }
}

export async function createCombo(
  idToken: string,
  input: AdminComboInput,
): Promise<AdminComboResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  const validationError = validateComboInput(input);

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  const slug = normalizeSlug(input.slug || input.name.en);

  try {
    const ref = adminDb.collection("combos").doc(slug);
    const snapshot = await ref.get();

    if (snapshot.exists) {
      return {
        success: false,
        error: "A combo with this slug already exists.",
      };
    }

    await ref.set({
      ...toComboPayload(slug, input),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const created = await ref.get();

    return {
      success: true,
      combo: toAdminCombo(created as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin combo create failed", error);

    return {
      success: false,
      error: "Combo could not be created. Please try again.",
    };
  }
}

export async function updateCombo(
  idToken: string,
  comboId: string,
  input: AdminComboInput,
): Promise<AdminComboResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!comboId.trim()) {
    return {
      success: false,
      error: "Combo ID is required.",
    };
  }

  const validationError = validateComboInput(input);

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  try {
    const ref = adminDb.collection("combos").doc(comboId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Combo not found.",
      };
    }

    const data = snapshot.data();
    const stableId = String(data?.id ?? snapshot.id);
    const isActive = data?.isActive !== false;

    await ref.update({
      ...toComboPayload(stableId, input, isActive),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      combo: toAdminCombo(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin combo update failed", error);

    return {
      success: false,
      error: "Combo could not be updated. Please try again.",
    };
  }
}

export async function toggleComboAvailability(
  idToken: string,
  comboId: string,
  isAvailable: boolean,
): Promise<AdminComboResult> {
  return updateComboFlag(idToken, comboId, "isAvailable", isAvailable);
}

export async function toggleComboFeatured(
  idToken: string,
  comboId: string,
  isFeatured: boolean,
): Promise<AdminComboResult> {
  return updateComboFlag(idToken, comboId, "isFeatured", isFeatured);
}

export async function toggleComboPopular(
  idToken: string,
  comboId: string,
  isPopular: boolean,
): Promise<AdminComboResult> {
  return updateComboFlag(idToken, comboId, "isPopular", isPopular);
}

export async function archiveCombo(
  idToken: string,
  comboId: string,
): Promise<AdminComboResult> {
  return updateComboFlag(idToken, comboId, "isActive", false);
}

async function updateComboFlag(
  idToken: string,
  comboId: string,
  field: "isAvailable" | "isFeatured" | "isPopular" | "isActive",
  value: boolean,
): Promise<AdminComboResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!comboId.trim()) {
    return {
      success: false,
      error: "Combo ID is required.",
    };
  }

  try {
    const ref = adminDb.collection("combos").doc(comboId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Combo not found.",
      };
    }

    await ref.update({
      [field]: value,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      combo: toAdminCombo(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin combo flag update failed", error);

    return {
      success: false,
      error: "Combo could not be updated. Please try again.",
    };
  }
}

async function authenticateAdmin(idToken: string): Promise<AdminAuthResult> {
  // Server actions require a fresh Firebase ID token and an allowlisted email
  // before any Admin SDK read/write is attempted.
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
    console.error("admin combo token verification failed", error);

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

function validateComboInput(input: AdminComboInput) {
  if (!input.name.en.trim()) {
    return "English combo name is required.";
  }

  if (!input.name.bn.trim()) {
    return "Bangla combo name is required.";
  }

  if (!normalizeSlug(input.slug || input.name.en)) {
    return "Combo slug is required.";
  }

  if (!input.description.en.trim()) {
    return "English description is required.";
  }

  if (!input.description.bn.trim()) {
    return "Bangla description is required.";
  }

  if (!Number.isFinite(input.price) || input.price <= 0) {
    return "Deal price must be greater than zero.";
  }

  return null;
}

function toComboPayload(
  id: string,
  input: AdminComboInput,
  isActive = true,
): ComboPayload {
  return stripUndefined({
    id,
    slug: normalizeSlug(input.slug || input.name.en),
    name: normalizeLocalizedText(input.name),
    description: normalizeLocalizedText(input.description),
    image: input.image.trim(),
    itemType: "combo",
    includedItems: normalizeIncludedItems(input.includedItems),
    price: Number(input.price),
    compareAtPrice:
      input.compareAtPrice && input.compareAtPrice > 0
        ? Number(input.compareAtPrice)
        : undefined,
    discountLabel:
      input.discountLabel?.en.trim() || input.discountLabel?.bn.trim()
        ? normalizeLocalizedText(input.discountLabel)
        : undefined,
    rating:
      typeof input.rating === "number" && input.rating > 0
        ? Number(input.rating)
        : undefined,
    prepTime: normalizeLocalizedText(input.prepTime),
    badge:
      input.badge?.en.trim() || input.badge?.bn.trim()
        ? normalizeLocalizedText(input.badge)
        : undefined,
    isFeatured: Boolean(input.isFeatured),
    isPopular: Boolean(input.isPopular),
    isAvailable: Boolean(input.isAvailable),
    isActive,
    addons: normalizeMenuChoices(input.addons),
    toppings: normalizeMenuChoices(input.toppings),
    comboOptions: normalizeComboOptions(input.comboOptions),
    sortOrder: Number(input.sortOrder) || 0,
  });
}

function normalizeIncludedItems(
  items: FirestoreIncludedItem[],
): FirestoreIncludedItem[] {
  return items
    .map((item) => {
      const includedItem: FirestoreIncludedItem = {
        id: normalizeSlug(item.id || item.name.en),
        name: normalizeLocalizedText(item.name),
        quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
      };
      const slug = item.slug ? normalizeSlug(item.slug) : "";

      if (slug) {
        includedItem.slug = slug;
      }

      if (item.note?.en.trim() || item.note?.bn.trim()) {
        includedItem.note = normalizeLocalizedText(item.note);
      }

      return includedItem;
    })
    .filter((item) => item.id && item.name.en && item.name.bn);
}

function normalizeMenuChoices(
  choices: FirestoreMenuChoice[],
): FirestoreMenuChoice[] {
  return choices
    .map((choice) => ({
      id: normalizeSlug(choice.id || choice.name.en),
      name: normalizeLocalizedText(choice.name),
      price: Number(choice.price) || 0,
    }))
    .filter((choice) => choice.id && choice.name.en && choice.name.bn);
}

function normalizeComboOptions(
  comboOptions: FirestoreComboOption[],
): FirestoreComboOption[] {
  return comboOptions
    .map((option) => ({
      id: normalizeSlug(option.id || option.name.en),
      name: normalizeLocalizedText(option.name),
      description: isLocalizedText(option.description)
        ? normalizeLocalizedText(option.description)
        : normalizeLocalizedText(option.name),
      price: Number(option.price) || 0,
    }))
    .filter((option) => option.id && option.name.en && option.name.bn);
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

function toAdminCombo(document: QueryDocumentSnapshot<DocumentData>): AdminCombo {
  const data = document.data();

  return {
    docId: document.id,
    id: String(data.id ?? document.id),
    slug: String(data.slug ?? document.id),
    name: toLocalizedText(data.name),
    description: toLocalizedText(data.description),
    image: String(data.image ?? ""),
    itemType: "combo",
    includedItems: toIncludedItems(data.includedItems),
    price: toNumber(data.price),
    compareAtPrice: toOptionalNumber(data.compareAtPrice),
    discountLabel: isLocalizedText(data.discountLabel)
      ? data.discountLabel
      : undefined,
    rating: toOptionalNumber(data.rating),
    prepTime: toLocalizedText(data.prepTime),
    badge: isLocalizedText(data.badge) ? data.badge : undefined,
    isFeatured: Boolean(data.isFeatured),
    isPopular: Boolean(data.isPopular),
    isAvailable: data.isAvailable !== false,
    isActive: data.isActive !== false,
    addons: toMenuChoices(data.addons),
    toppings: toMenuChoices(data.toppings),
    comboOptions: toComboOptions(data.comboOptions),
    sortOrder: toNumber(data.sortOrder),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

function toIncludedItems(value: unknown): FirestoreIncludedItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const includedItems: FirestoreIncludedItem[] = [];

  for (const item of value) {
    const includedItem = toIncludedItem(item);

    if (includedItem?.id && includedItem.name.en && includedItem.name.bn) {
      includedItems.push(includedItem);
    }
  }

  return includedItems;
}

function toIncludedItem(value: unknown): FirestoreIncludedItem | null {
  if (isLocalizedText(value)) {
    return {
      id: normalizeSlug(value.en),
      name: value,
      quantity: 1,
    };
  }

  if (!isObject(value)) {
    return null;
  }

  const includedItem: FirestoreIncludedItem = {
    id: String(value.id ?? normalizeSlug(toLocalizedText(value.name).en)),
    name: toLocalizedText(value.name),
    quantity: toNumber(value.quantity, 1),
  };

  if (typeof value.slug === "string" && value.slug.trim()) {
    includedItem.slug = value.slug;
  }

  if (isLocalizedText(value.note)) {
    includedItem.note = value.note;
  }

  return includedItem;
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

function toMenuChoices(value: unknown): FirestoreMenuChoice[] {
  return Array.isArray(value) ? (value as FirestoreMenuChoice[]) : [];
}

function toComboOptions(value: unknown): FirestoreComboOption[] {
  return Array.isArray(value) ? (value as FirestoreComboOption[]) : [];
}

function toNumber(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function toOptionalNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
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

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function stripUndefined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entryValue]) => entryValue !== undefined),
  ) as T;
}
