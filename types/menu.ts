import type { Locale } from "@/lib/i18n/config";

export type LocalizedText = Record<Locale, string>;

export type MenuCategory = string;

export type MenuCategoryOption = {
  id: MenuCategory;
  name: LocalizedText;
  slug: string;
  icon?: string;
  sortOrder: number;
  isActive: boolean;
};

export type MenuChoice = {
  id: string;
  name: LocalizedText;
  price: number;
};

export type SpiceLevel = {
  id: string;
  label: LocalizedText;
};

export type ComboOption = MenuChoice & {
  description: LocalizedText;
};

export type FoodItem = {
  id: string;
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  image: string;
  includedItems?: LocalizedText[];
  category: MenuCategory;
  price: number;
  compareAtPrice?: number;
  rating: number;
  prepTime: LocalizedText;
  isFeatured: boolean;
  isPopular: boolean;
  isAvailable: boolean;
  badge?: LocalizedText;
  spiceLevels: SpiceLevel[];
  addons: MenuChoice[];
  toppings: MenuChoice[];
  comboOptions: ComboOption[];
};

export type MenuDataSource = "firestore" | "local-fallback";

export type MenuData = {
  categories: MenuCategoryOption[];
  items: FoodItem[];
  source: MenuDataSource;
  fallbackReason?: string;
};

export type FirestoreCategoryId = string;

export type FirestoreMenuChoice = {
  id: string;
  name: LocalizedText;
  price: number;
};

export type FirestoreSpiceLevel = {
  id: string;
  label: LocalizedText;
};

export type FirestoreComboOption = FirestoreMenuChoice & {
  description: LocalizedText;
};

export type FirestoreIncludedItem = {
  id?: string;
  slug?: string;
  name: LocalizedText;
  quantity: number;
  note?: LocalizedText;
};

export type FirestoreCategory = {
  id: FirestoreCategoryId;
  name: LocalizedText;
  slug: string;
  description?: LocalizedText;
  icon?: string;
  image?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type FirestoreFood = {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  categoryId: Exclude<FirestoreCategoryId, "combo">;
  itemType: "single";
  price: number;
  compareAtPrice?: number;
  rating?: number;
  prepTime?: LocalizedText;
  badge?: LocalizedText;
  isFeatured: boolean;
  isPopular: boolean;
  isAvailable: boolean;
  isActive?: boolean;
  spiceLevels: FirestoreSpiceLevel[];
  addons: FirestoreMenuChoice[];
  toppings: FirestoreMenuChoice[];
  comboOptions: FirestoreComboOption[];
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type AdminFoodCategory = {
  id: Exclude<FirestoreCategoryId, "combo">;
  name: LocalizedText;
  slug: string;
  icon?: string;
  sortOrder: number;
  isActive: boolean;
};

export type AdminFood = Omit<FirestoreFood, "createdAt" | "updatedAt"> & {
  createdAt: string | null;
  updatedAt: string | null;
  isActive: boolean;
};

export type AdminFoodInput = {
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  image: string;
  categoryId: Exclude<FirestoreCategoryId, "combo">;
  price: number;
  compareAtPrice?: number;
  rating?: number;
  prepTime: LocalizedText;
  badge?: LocalizedText;
  isFeatured: boolean;
  isPopular: boolean;
  isAvailable: boolean;
  spiceLevels: FirestoreSpiceLevel[];
  addons: FirestoreMenuChoice[];
  toppings: FirestoreMenuChoice[];
  comboOptions: FirestoreComboOption[];
  sortOrder: number;
};

export type AdminFoodsResult =
  | {
      success: true;
      foods: AdminFood[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminCategoriesResult =
  | {
      success: true;
      categories: AdminFoodCategory[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminCategory = FirestoreCategory & {
  docId: string;
  createdAt: string | null;
  updatedAt: string | null;
  foodCount: number;
};

export type AdminCategoryInput = {
  id: string;
  name: LocalizedText;
  slug: string;
  icon?: string;
  sortOrder: number;
  isActive: boolean;
};

export type AdminMenuCategoriesResult =
  | {
      success: true;
      categories: AdminCategory[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminCategoryResult =
  | {
      success: true;
      category: AdminCategory;
    }
  | {
      success: false;
      error: string;
    };

export type AdminFoodResult =
  | {
      success: true;
      food: AdminFood;
    }
  | {
      success: false;
      error: string;
    };

export type FirestoreCombo = {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  image: string;
  itemType: "combo";
  includedItems: Array<LocalizedText | FirestoreIncludedItem>;
  price: number;
  compareAtPrice?: number;
  discountLabel?: LocalizedText;
  rating?: number;
  prepTime?: LocalizedText;
  badge?: LocalizedText;
  isFeatured: boolean;
  isPopular: boolean;
  isAvailable: boolean;
  isActive?: boolean;
  addons?: FirestoreMenuChoice[];
  toppings?: FirestoreMenuChoice[];
  comboOptions?: FirestoreComboOption[];
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type AdminCombo = Omit<FirestoreCombo, "createdAt" | "updatedAt"> & {
  docId: string;
  includedItems: FirestoreIncludedItem[];
  addons: FirestoreMenuChoice[];
  toppings: FirestoreMenuChoice[];
  comboOptions: FirestoreComboOption[];
  createdAt: string | null;
  updatedAt: string | null;
  isActive: boolean;
};

export type AdminComboInput = {
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  image: string;
  includedItems: FirestoreIncludedItem[];
  price: number;
  compareAtPrice?: number;
  discountLabel?: LocalizedText;
  rating?: number;
  prepTime: LocalizedText;
  badge?: LocalizedText;
  isFeatured: boolean;
  isPopular: boolean;
  isAvailable: boolean;
  addons: FirestoreMenuChoice[];
  toppings: FirestoreMenuChoice[];
  comboOptions: FirestoreComboOption[];
  sortOrder: number;
};

export type AdminCombosResult =
  | {
      success: true;
      combos: AdminCombo[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminComboResult =
  | {
      success: true;
      combo: AdminCombo;
    }
  | {
      success: false;
      error: string;
    };

export type FirestoreAddon = {
  id: string;
  slug?: string;
  name: LocalizedText;
  price: number;
  categoryIds?: FirestoreCategoryId[];
  isActive: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type FirestoreTopping = {
  id: string;
  slug?: string;
  name: LocalizedText;
  price: number;
  categoryIds?: FirestoreCategoryId[];
  isActive: boolean;
  sortOrder: number;
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type AdminGlobalOption = {
  docId: string;
  id: string;
  slug: string;
  name: LocalizedText;
  price: number;
  sortOrder: number;
  isActive: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminGlobalOptionInput = {
  id: string;
  slug: string;
  name: LocalizedText;
  price: number;
  sortOrder: number;
  isActive: boolean;
};

export type AdminGlobalOptionsResult =
  | {
      success: true;
      options: AdminGlobalOption[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminGlobalOptionResult =
  | {
      success: true;
      option: AdminGlobalOption;
    }
  | {
      success: false;
      error: string;
    };
