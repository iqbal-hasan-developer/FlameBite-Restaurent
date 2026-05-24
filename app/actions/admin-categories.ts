"use server";

import "server-only";

/**
 * Admin category management actions.
 * Categories use stable IDs for menu filtering; admin writes preserve those IDs
 * and soft-deactivate categories instead of deleting referenced data.
 */
import {
  FieldValue,
  type DocumentData,
  type QueryDocumentSnapshot,
} from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import type {
  AdminCategory,
  AdminCategoryInput,
  AdminCategoryResult,
  AdminMenuCategoriesResult,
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

type CategoryPayload = Omit<
  AdminCategory,
  "docId" | "createdAt" | "updatedAt" | "foodCount"
>;

export async function getAdminCategories(
  idToken: string,
): Promise<AdminMenuCategoriesResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  try {
    const [categoriesSnapshot, foodsSnapshot] = await Promise.all([
      adminDb.collection("categories").get(),
      adminDb.collection("foods").get(),
    ]);
    const foodCounts = new Map<string, number>();

    foodsSnapshot.docs.forEach((document) => {
      const data = document.data();

      if (data.isActive === false) {
        return;
      }

      const categoryId =
        typeof data.categoryId === "string" ? data.categoryId : "";

      if (categoryId) {
        foodCounts.set(categoryId, (foodCounts.get(categoryId) ?? 0) + 1);
      }
    });

    const categories = categoriesSnapshot.docs
      .map((document) => toAdminCategory(document, foodCounts))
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

export async function createCategory(
  idToken: string,
  input: AdminCategoryInput,
): Promise<AdminCategoryResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  const validationError = validateCategoryInput(input, "create");

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  const stableId = normalizeSlug(input.id || input.slug || input.name.en);

  try {
    const ref = adminDb.collection("categories").doc(stableId);
    const snapshot = await ref.get();

    if (snapshot.exists) {
      return {
        success: false,
        error: "A category with this ID already exists.",
      };
    }

    await ref.set({
      ...toCategoryPayload(stableId, input),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const created = await ref.get();

    return {
      success: true,
      category: toAdminCategory(
        created as QueryDocumentSnapshot<DocumentData>,
        new Map(),
      ),
    };
  } catch (error) {
    console.error("admin category create failed", error);

    return {
      success: false,
      error: "Category could not be created. Please try again.",
    };
  }
}

export async function updateCategory(
  idToken: string,
  categoryDocId: string,
  input: AdminCategoryInput,
): Promise<AdminCategoryResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!categoryDocId.trim()) {
    return {
      success: false,
      error: "Category document ID is required.",
    };
  }

  const validationError = validateCategoryInput(input, "update");

  if (validationError) {
    return {
      success: false,
      error: validationError,
    };
  }

  try {
    const ref = adminDb.collection("categories").doc(categoryDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Category not found.",
      };
    }

    const data = snapshot.data();
    const stableId = String(data?.id ?? snapshot.id);

    await ref.update({
      ...toCategoryPayload(stableId, input),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      category: toAdminCategory(
        updated as QueryDocumentSnapshot<DocumentData>,
        await getFoodCounts(),
      ),
    };
  } catch (error) {
    console.error("admin category update failed", error);

    return {
      success: false,
      error: "Category could not be updated. Please try again.",
    };
  }
}

export async function toggleCategoryActive(
  idToken: string,
  categoryDocId: string,
  isActive: boolean,
): Promise<AdminCategoryResult> {
  return updateCategoryFlag(idToken, categoryDocId, isActive);
}

export async function archiveCategory(
  idToken: string,
  categoryDocId: string,
): Promise<AdminCategoryResult> {
  return updateCategoryFlag(idToken, categoryDocId, false);
}

export async function updateCategorySortOrder(
  idToken: string,
  categoryDocId: string,
  sortOrder: number,
): Promise<AdminCategoryResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!categoryDocId.trim()) {
    return {
      success: false,
      error: "Category document ID is required.",
    };
  }

  if (!Number.isFinite(sortOrder)) {
    return {
      success: false,
      error: "Sort order must be a valid number.",
    };
  }

  try {
    const ref = adminDb.collection("categories").doc(categoryDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Category not found.",
      };
    }

    await ref.update({
      sortOrder: Number(sortOrder),
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      category: toAdminCategory(
        updated as QueryDocumentSnapshot<DocumentData>,
        await getFoodCounts(),
      ),
    };
  } catch (error) {
    console.error("admin category sort update failed", error);

    return {
      success: false,
      error: "Category sort order could not be updated. Please try again.",
    };
  }
}

async function updateCategoryFlag(
  idToken: string,
  categoryDocId: string,
  isActive: boolean,
): Promise<AdminCategoryResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return {
      success: false,
      error: admin.error,
    };
  }

  if (!categoryDocId.trim()) {
    return {
      success: false,
      error: "Category document ID is required.",
    };
  }

  try {
    const ref = adminDb.collection("categories").doc(categoryDocId);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        success: false,
        error: "Category not found.",
      };
    }

    await ref.update({
      isActive,
      updatedAt: FieldValue.serverTimestamp(),
    });

    const updated = await ref.get();

    return {
      success: true,
      category: toAdminCategory(
        updated as QueryDocumentSnapshot<DocumentData>,
        await getFoodCounts(),
      ),
    };
  } catch (error) {
    console.error("admin category active update failed", error);

    return {
      success: false,
      error: "Category could not be updated. Please try again.",
    };
  }
}

async function authenticateAdmin(idToken: string): Promise<AdminAuthResult> {
  // Category writes are server-authorized because category IDs drive public menu
  // filtering and food visibility.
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
    console.error("admin category token verification failed", error);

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

async function getFoodCounts() {
  const foodsSnapshot = await adminDb.collection("foods").get();
  const foodCounts = new Map<string, number>();

  foodsSnapshot.docs.forEach((document) => {
    const data = document.data();

    if (data.isActive === false) {
      return;
    }

    const categoryId = typeof data.categoryId === "string" ? data.categoryId : "";

    if (categoryId) {
      foodCounts.set(categoryId, (foodCounts.get(categoryId) ?? 0) + 1);
    }
  });

  return foodCounts;
}

function validateCategoryInput(
  input: AdminCategoryInput,
  mode: "create" | "update",
) {
  if (!input.name.en.trim()) {
    return "English category name is required.";
  }

  if (!input.name.bn.trim()) {
    return "Bangla category name is required.";
  }

  if (mode === "create" && !normalizeSlug(input.id || input.slug || input.name.en)) {
    return "Stable category ID is required.";
  }

  if (!normalizeSlug(input.slug || input.name.en)) {
    return "Category slug is required.";
  }

  if (!Number.isFinite(input.sortOrder)) {
    return "Sort order must be a valid number.";
  }

  return null;
}

function toCategoryPayload(
  id: string,
  input: AdminCategoryInput,
): CategoryPayload {
  return stripUndefined({
    id,
    slug: normalizeSlug(input.slug || input.name.en),
    name: normalizeLocalizedText(input.name),
    icon: input.icon?.trim() || undefined,
    sortOrder: Number(input.sortOrder) || 0,
    isActive: Boolean(input.isActive),
  });
}

function toAdminCategory(
  document: QueryDocumentSnapshot<DocumentData>,
  foodCounts: Map<string, number>,
): AdminCategory {
  const data = document.data();
  const id = String(data.id ?? document.id);

  return {
    docId: document.id,
    id,
    slug: String(data.slug ?? id),
    name: toLocalizedText(data.name),
    icon: typeof data.icon === "string" ? data.icon : undefined,
    sortOrder: toNumber(data.sortOrder),
    isActive: data.isActive !== false,
    foodCount: foodCounts.get(id) ?? 0,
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

function stripUndefined<T extends Record<string, unknown>>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entryValue]) => entryValue !== undefined),
  ) as T;
}
