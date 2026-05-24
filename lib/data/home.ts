import {
  CakeSlice,
  CupSoda,
  Drumstick,
  Flame,
  Pizza,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export type HomeCategoryKey =
  | "burger"
  | "pizza"
  | "biryani"
  | "friedChicken"
  | "drinks"
  | "dessert";

export const foodImageUrls = {
  burger:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80",
  pizza:
    "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80",
  biryani:
    "https://images.unsplash.com/photo-1631515242808-497c3fbd3972?auto=format&fit=crop&w=900&q=80",
  chicken:
    "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=80",
  drinks:
    "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=80",
  dessert:
    "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=80",
};

export const offerImageUrls = {
  duo:
    "https://images.unsplash.com/photo-1610614819513-58e34989848b?auto=format&fit=crop&w=900&q=80",
  family:
    "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80",
  lunch:
    "https://images.unsplash.com/photo-1604909052743-94e838986d24?auto=format&fit=crop&w=900&q=80",
};

export const categoryImageUrls: Record<HomeCategoryKey, string> = {
  burger: foodImageUrls.burger,
  pizza: foodImageUrls.pizza,
  biryani: foodImageUrls.biryani,
  friedChicken: foodImageUrls.chicken,
  drinks: foodImageUrls.drinks,
  dessert: foodImageUrls.dessert,
};

export const categoryIcons: Record<HomeCategoryKey, LucideIcon> = {
  burger: Utensils,
  pizza: Pizza,
  biryani: Flame,
  friedChicken: Drumstick,
  drinks: CupSoda,
  dessert: CakeSlice,
};

export const categoryTones: Record<HomeCategoryKey, string> = {
  burger: "from-brand-red to-brand-orange",
  pizza: "from-brand-orange to-brand-yellow",
  biryani: "from-brand-crimson to-brand-red",
  friedChicken: "from-brand-yellow to-brand-orange",
  drinks: "from-brand-ink to-brand-charcoal",
  dessert: "from-brand-orange to-brand-red",
};
