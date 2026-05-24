"use server";

import "server-only";

/**
 * Admin food management actions.
 * All writes use Firebase Admin SDK after verifying the Firebase ID token and
 * ADMIN_EMAIL_ALLOWLIST membership; the client never writes foods directly.
 */
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminCategoriesResult,
  AdminFood,
  AdminFoodCategory,
  AdminFoodInput,
  AdminFoodResult,
  AdminFoodsResult,
  FirestoreComboOption,
  FirestoreMenuChoice,
  FirestoreSpiceLevel,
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

type FoodPayload = Omit<AdminFood, "createdAt" | "updatedAt">;

export async function getAdminFoods(
  idToken: string,
): Promise<AdminFoodsResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  try {
    const snapshot = await adminDb.collection("foods").get();
    const foods = snapshot.docs
      .map(toAdminFood)
      .filter((food) => food.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      success: true,
      foods,
    };
  } catch (error) {
    console.error("admin foods load failed", error);

    return {
      success: false,
      error: "Foods could not be loaded. Please try again.",
    };
  }
}

export async function getAdminCategories(
  idToken: string,
): Promise<AdminCategoriesResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  try {
    const snapshot = await adminDb.collection("categories").get();
    const categories = snapshot.docs
      .map((document) => toAdminCategory(document.data(), document.id))
      .filter(
        (category): category is AdminFoodCategory =>
          Boolean(category && category.id !== "combo"),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return {
      success: true,
      categories,
    };
  } catch (error) {
    console.error("admin categories load failed", error);

    return {
      success: false,
      error: "Categories could not be loaded. Please try again.",
    };
  }
}

export async function createFood(
  idToken: string,
  input: AdminFoodInput,
): Promise<AdminFoodResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  const validationError = validateFoodInput(input);

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  const slug = normalizeSlug(input.slug || input.name.en);

  try {
    const ref = adminDb.collection("foods").doc(slug);
    const snapshot = await ref.get();

    if (snapshot.exists) {
      return {
        success: false,
        error: "A food item with this slug already exists.",
      };
    }

    await ref.set({
      ...toFoodPayload(slug, input),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const created = await ref.get();

    return {
      success: true,
      food: toAdminFood(created as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin food create failed", error);

    return {
      success: false,
      error: "Food could not be created. Please try again.",
    };
  }
}

export async function updateFood(
  idToken: string,
  foodId: string,
  input: AdminFoodInput,
): Promise<AdminFoodResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!foodId.trim()) {
    return {
      success: false,
      error: "Food ID is required.",
    };
  }

  const validationError = validateFoodInput(input);

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  try {
    const ref = adminDb.collection("foods").doc(foodId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Food item not found.",
      };
    }

    await ref.update({
      ...toFoodPayload(foodId, input),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      food: toAdminFood(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin food update failed", error);

    return {
      success: false,
      error: "Food could not be updated. Please try again.",
    };
  }
}

export async function toggleFoodAvailability(
  idToken: string,
  foodId: string,
  isAvailable: boolean,
): Promise<AdminFoodResult> {
  return updateFoodFlag(idToken, foodId, "isAvailable", isAvailable);
}

export async function toggleFoodFeatured(
  idToken: string,
  foodId: string,
  isFeatured: boolean,
): Promise<AdminFoodResult> {
  return updateFoodFlag(idToken, foodId, "isFeatured", isFeatured);
}

export async function toggleFoodPopular(
  idToken: string,
  foodId: string,
  isPopular: boolean,
): Promise<AdminFoodResult> {
  return updateFoodFlag(idToken, foodId, "isPopular", isPopular);
}

export async function archiveFood(
  idToken: string,
  foodId: string,
): Promise<AdminFoodResult> {
  return updateFoodFlag(idToken, foodId, "isActive", false);
}

async function updateFoodFlag(
  idToken: string,
  foodId: string,
  field: "isAvailable" | "isFeatured" | "isPopular" | "isActive",
  value: boolean,
): Promise<AdminFoodResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!foodId.trim()) {
    return {
      success: false,
      error: "Food ID is required.",
    };
  }

  try {
    const ref = adminDb.collection("foods").doc(foodId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Food item not found.",
      };
    }

    await ref.update({
      [field]: value,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      food: toAdminFood(updated as QueryDocumentSnapshot<DocumentData>),
    };
  } catch (error) {
    console.error("admin food flag update failed", error);

    return {
      success: false,
      error: "Food could not be updated. Please try again.",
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
    console.error("admin food token verification failed", error);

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

function validateFoodInput(input: AdminFoodInput) {
  if (!input.name.en.trim()) {
    return "English food name is required.";
  }

  if (!input.name.bn.trim()) {
    return "Bangla food name is required.";
  }

  if (!normalizeSlug(input.slug || input.name.en)) {
    return "Food slug is required.";
  }

  if (!input.description.en.trim()) {
    return "English description is required.";
  }

  if (!input.description.bn.trim()) {
    return "Bangla description is required.";
  }

  if (!input.categoryId.trim() || input.categoryId === "combo") {
    return "Select a valid food category.";
  }

  if (!Number.isFinite(input.price) || input.price <= 0) {
    return "Price must be greater than zero.";
  }

  return null;
}

function toFoodPayload(id: string, input: AdminFoodInput): FoodPayload {
  return stripUndefined({
    id,
    slug: normalizeSlug(input.slug || input.name.en),
    name: normalizeLocalizedText(input.name),
    description: normalizeLocalizedText(input.description),
    image: input.image.trim(),
    categoryId: input.categoryId,
    itemType: "single",
    price: Number(input.price),
    compareAtPrice:
      input.compareAtPrice && input.compareAtPrice > 0
        ? Number(input.compareAtPrice)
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
    isActive: true,
    spiceLevels: normalizeSpiceLevels(input.spiceLevels),
    addons: normalizeMenuChoices(input.addons),
    toppings: normalizeMenuChoices(input.toppings),
    comboOptions: normalizeComboOptions(input.comboOptions),
    sortOrder: Number(input.sortOrder) || 0,
  });
}

function normalizeSpiceLevels(
  spiceLevels: FirestoreSpiceLevel[],
): FirestoreSpiceLevel[] {
  return spiceLevels
    .map((level) => ({
      id: normalizeOptionId(level.id || level.label.en),
      label: normalizeLocalizedText(level.label),
    }))
    .filter((level) => level.id && level.label.en && level.label.bn);
}

function normalizeMenuChoices(
  choices: FirestoreMenuChoice[],
): FirestoreMenuChoice[] {
  return choices
    .map((choice) => ({
      id: normalizeOptionId(choice.id || choice.name.en),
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
      id: normalizeOptionId(option.id || option.name.en),
      name: normalizeLocalizedText(option.name),
      description: isLocalizedText(option.description)
        ? normalizeLocalizedText(option.description)
        : normalizeLocalizedText(option.name),
      price: Number(option.price) || 0,
    }))
    .filter((option) => option.id && option.name.en && option.name.bn);
}

function normalizeOptionId(value: string) {
  return normalizeSlug(value);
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

function toAdminCategory(
  data: DocumentData,
  documentId: string,
): AdminFoodCategory | null {
  const id = String(data.id ?? documentId);

  if (!id || id === "combo") {
    return null;
  }

  return {
    id,
    name: toLocalizedText(data.name),
    slug: String(data.slug ?? id),
    icon: typeof data.icon === "string" ? data.icon : undefined,
    sortOrder: toNumber(data.sortOrder),
    isActive: data.isActive !== false,
  };
}

function toAdminFood(document: QueryDocumentSnapshot<DocumentData>): AdminFood {
  const data = document.data();

  return {
    id: String(data.id ?? document.id),
    slug: String(data.slug ?? document.id),
    name: toLocalizedText(data.name),
    description: toLocalizedText(data.description),
    image: String(data.image ?? ""),
    categoryId: toCategoryId(data.categoryId),
    itemType: "single",
    price: toNumber(data.price),
    compareAtPrice: toOptionalNumber(data.compareAtPrice),
    rating: toOptionalNumber(data.rating),
    prepTime: toLocalizedText(data.prepTime),
    badge: isLocalizedText(data.badge) ? data.badge : undefined,
    isFeatured: Boolean(data.isFeatured),
    isPopular: Boolean(data.isPopular),
    isAvailable: data.isAvailable !== false,
    isActive: data.isActive !== false,
    spiceLevels: toSpiceLevels(data.spiceLevels),
    addons: toMenuChoices(data.addons),
    toppings: toMenuChoices(data.toppings),
    comboOptions: toComboOptions(data.comboOptions),
    sortOrder: toNumber(data.sortOrder),
    createdAt: serializeTimestamp(data.createdAt),
    updatedAt: serializeTimestamp(data.updatedAt),
  };
}

function toCategoryId(value: unknown): AdminFoodCategory["id"] {
  return typeof value === "string" && value ? value : "burger";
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

function toSpiceLevels(value: unknown): FirestoreSpiceLevel[] {
  return Array.isArray(value) ? (value as FirestoreSpiceLevel[]) : [];
}

function toMenuChoices(value: unknown): FirestoreMenuChoice[] {
  return Array.isArray(value) ? (value as FirestoreMenuChoice[]) : [];
}

function toComboOptions(value: unknown): FirestoreComboOption[] {
  return Array.isArray(value) ? (value as FirestoreComboOption[]) : [];
}

function toNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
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

function stripUndefined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entryValue]) => entryValue !== undefined),
  ) as T;
}
