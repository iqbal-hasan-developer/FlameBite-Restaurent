import "server-only";

/**
 * Public menu loader.
 * Reads categories, foods, and combos from Firestore first, normalizes them to
 * the UI's stable local shape, and falls back to local sample data if needed.
 */
import { menuCategories, menuItems as localMenuItems } from "@/lib/data/menu";
import type {
  ComboOption,
  FoodItem,
  LocalizedText,
  MenuCategoryOption,
  MenuChoice,
  MenuData,
  SpiceLevel,
} from "@/types/menu";

type FirestoreDocument = Record<string, unknown> & {
  id?: string;
};

export async function getMenuData(): Promise<MenuData> {
  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    const [categoriesSnapshot, foodsSnapshot, combosSnapshot] =
      await Promise.all([
        adminDb.collection("categories").get(),
        adminDb.collection("foods").get(),
        adminDb.collection("combos").get(),
      ]);

    const categories = categoriesSnapshot.docs
      .map((document, index) =>
        normalizeCategoryDocument(document.id, document.data(), index),
      )
      .filter(
        (category): category is MenuCategoryOption =>
          Boolean(category && category.isActive),
      )
      .sort(sortByOrder)
    // Food filtering uses stable category IDs. Translated labels are display-only.
    const activeCategoryIds = new Set(categories.map((category) => category.id));

    const foods = foodsSnapshot.docs
      .map((document, index) =>
        normalizeFoodDocument(
          document.id,
          document.data(),
          index,
          activeCategoryIds,
        ),
      )
      .filter((item): item is FoodItem => Boolean(item));

    const combos = combosSnapshot.docs
      .map((document, index) =>
        normalizeComboDocument(document.id, document.data(), index),
      )
      .filter((item): item is FoodItem => Boolean(item));

    const items = [...foods, ...combos].sort(sortMenuItems);
    const menuCategoryOptions = ensureComboCategory(categories, combos.length);

    if (!items.length) {
      return getLocalFallback("Firestore menu collections are empty.");
    }

    return {
      categories: menuCategoryOptions.length ? menuCategoryOptions : menuCategories,
      items,
      source: "firestore",
    };
  } catch (error) {
    console.error("Firestore menu load failed", error);

    return getLocalFallback("Firestore menu could not be loaded.");
  }
}

function getLocalFallback(reason: string): MenuData {
  return {
    categories: menuCategories,
    items: localMenuItems,
    source: "local-fallback",
    fallbackReason: reason,
  };
}

function normalizeFoodDocument(
  documentId: string,
  data: FirestoreDocument,
  index: number,
  activeCategoryIds: Set<string>,
): FoodItem | null {
  if (data.isActive === false) {
    return null;
  }

  const category = getString(data.categoryId);

  // Inactive categories hide their foods from the public menu.
  if (!category || category === "combo" || !activeCategoryIds.has(category)) {
    return null;
  }

  return {
    id: getString(data.id) || documentId,
    name: toLocalizedText(data.name, getString(data.id) || documentId),
    slug: getString(data.slug) || documentId,
    description: toLocalizedText(data.description),
    image: getString(data.image),
    category,
    price: getNumber(data.price),
    compareAtPrice: getOptionalNumber(data.compareAtPrice),
    rating: getNumber(data.rating, 0),
    prepTime: toLocalizedText(data.prepTime, "15 min"),
    isFeatured: Boolean(data.isFeatured),
    isPopular: Boolean(data.isPopular),
    isAvailable: data.isAvailable !== false,
    badge: isLocalizedText(data.badge) ? data.badge : undefined,
    spiceLevels: toSpiceLevels(data.spiceLevels),
    addons: toMenuChoices(data.addons),
    toppings: toMenuChoices(data.toppings),
    comboOptions: toComboOptions(data.comboOptions),
    includedItems: toLocalizedTextArray(data.includedItems),
    sortOrder: getNumber(data.sortOrder, index),
  } as FoodItem & { sortOrder: number };
}

function normalizeCategoryDocument(
  documentId: string,
  data: FirestoreDocument,
  index: number,
): MenuCategoryOption | null {
  const id = getString(data.id) || documentId;

  if (!id) {
    return null;
  }

  return {
    id,
    name: toLocalizedText(data.name, id),
    slug: getString(data.slug) || id,
    icon: getString(data.icon) || undefined,
    sortOrder: getNumber(data.sortOrder, index),
    isActive: data.isActive !== false,
  };
}

function normalizeComboDocument(
  documentId: string,
  data: FirestoreDocument,
  index: number,
): FoodItem | null {
  if (data.isActive === false) {
    return null;
  }

  return {
    id: getString(data.id) || documentId,
    name: toLocalizedText(data.name, getString(data.id) || documentId),
    slug: getString(data.slug) || documentId,
    description: toLocalizedText(data.description),
    image: getString(data.image),
    includedItems: toLocalizedTextArray(data.includedItems),
    category: "combo",
    price: getNumber(data.price),
    compareAtPrice: getOptionalNumber(data.compareAtPrice),
    rating: getNumber(data.rating, 0),
    prepTime: toLocalizedText(data.prepTime, "20 min"),
    isFeatured: Boolean(data.isFeatured),
    isPopular: Boolean(data.isPopular),
    isAvailable: data.isAvailable !== false,
    badge: isLocalizedText(data.badge)
      ? data.badge
      : isLocalizedText(data.discountLabel)
        ? data.discountLabel
        : undefined,
    spiceLevels: toSpiceLevels(data.spiceLevels),
    addons: toMenuChoices(data.addons),
    toppings: toMenuChoices(data.toppings),
    comboOptions: toComboOptions(data.comboOptions),
    sortOrder: getNumber(data.sortOrder, index),
  } as FoodItem & { sortOrder: number };
}

function sortByOrder(a: { sortOrder?: unknown }, b: { sortOrder?: unknown }) {
  return getNumber(a.sortOrder) - getNumber(b.sortOrder);
}

function ensureComboCategory(
  categories: MenuCategoryOption[],
  comboCount: number,
) {
  if (!comboCount || categories.some((category) => category.id === "combo")) {
    return categories;
  }

  return [
    {
      id: "combo",
      name: { en: "Combos", bn: "কম্বো" },
      slug: "combo",
      sortOrder: 0,
      isActive: true,
    },
    ...categories,
  ].sort((a, b) => a.sortOrder - b.sortOrder);
}

function sortMenuItems(a: FoodItem, b: FoodItem) {
  return getSortOrder(a) - getSortOrder(b);
}

function getSortOrder(item: FoodItem) {
  return "sortOrder" in item && typeof item.sortOrder === "number"
    ? item.sortOrder
    : 0;
}

function getString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function getNumber(value: unknown, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function getOptionalNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function toLocalizedText(value: unknown, fallback = ""): LocalizedText {
  if (isLocalizedText(value)) {
    return value;
  }

  return {
    en: fallback,
    bn: fallback,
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

function toLocalizedTextArray(value: unknown): LocalizedText[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }

  const localizedItems = value
    .map((item) => {
      if (isLocalizedText(item)) {
        return item;
      }

      if (isObject(item) && isLocalizedText(item.name)) {
        const quantity = getNumber(item.quantity, 1);
        const name = item.name;

        return {
          en: quantity > 1 ? `${name.en} x ${quantity}` : name.en,
          bn: quantity > 1 ? `${name.bn} x ${quantity}` : name.bn,
        };
      }

      return toLocalizedText(item);
    })
    .filter((item) => item.en || item.bn);

  return localizedItems.length ? localizedItems : undefined;
}

function toSpiceLevels(value: unknown): SpiceLevel[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!isObject(item)) {
        return null;
      }

      return {
        id: getString(item.id),
        label: toLocalizedText(item.label),
      };
    })
    .filter(
      (item): item is SpiceLevel => Boolean(item?.id && item.label.en),
    );
}

function toMenuChoices(value: unknown): MenuChoice[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!isObject(item)) {
        return null;
      }

      return {
        id: getString(item.id),
        name: toLocalizedText(item.name),
        price: getNumber(item.price),
      };
    })
    .filter((item): item is MenuChoice => Boolean(item?.id && item.name.en));
}

function toComboOptions(value: unknown): ComboOption[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (!isObject(item)) {
        return null;
      }

      return {
        id: getString(item.id),
        name: toLocalizedText(item.name),
        description: toLocalizedText(item.description),
        price: getNumber(item.price),
      };
    })
    .filter((item): item is ComboOption =>
      Boolean(item?.id && item.name.en),
    );
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
