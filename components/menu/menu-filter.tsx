"use client";

import type { ReactNode } from "react";
import { Search, SlidersHorizontal, Sparkles, Star } from "lucide-react";
import { motion } from "framer-motion";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/config";
import type { MenuCategory, MenuCategoryOption } from "@/types/menu";
import { cn } from "@/lib/utils/cn";

type MenuFilterProps = {
  activeCategory: MenuCategory | "all";
  categories: MenuCategoryOption[];
  copy: Dictionary["menuPage"];
  featuredOnly: boolean;
  locale: Locale;
  onCategoryChange: (category: MenuCategory | "all") => void;
  onFeaturedOnlyChange: (value: boolean) => void;
  onPopularOnlyChange: (value: boolean) => void;
  onSearchChange: (value: string) => void;
  popularOnly: boolean;
  search: string;
};

export function MenuFilter({
  activeCategory,
  categories,
  copy,
  featuredOnly,
  locale,
  onCategoryChange,
  onFeaturedOnlyChange,
  onPopularOnlyChange,
  onSearchChange,
  popularOnly,
  search,
}: MenuFilterProps) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-2.5 shadow-soft md:p-4">
      <div className="grid gap-2.5 lg:grid-cols-[1fr_auto] lg:items-center">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted md:left-4 md:h-5 md:w-5" />
          <input
            className="h-11 w-full rounded-lg border border-brand-line bg-brand-cream py-3 pl-10 pr-4 text-sm font-semibold text-brand-ink outline-none transition placeholder:text-brand-muted focus:border-brand-orange focus:bg-white focus:ring-2 focus:ring-brand-orange/20 md:h-12 md:pl-12"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={copy.searchPlaceholder}
            type="search"
            value={search}
          />
        </label>
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <TogglePill
            active={featuredOnly}
            icon={<Sparkles className="h-4 w-4" />}
            label={copy.featuredOnly}
            onClick={() => onFeaturedOnlyChange(!featuredOnly)}
          />
          <TogglePill
            active={popularOnly}
            icon={<Star className="h-4 w-4" />}
            label={copy.popularOnly}
            onClick={() => onPopularOnlyChange(!popularOnly)}
          />
        </div>
      </div>
      <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] md:mt-3 [&::-webkit-scrollbar]:hidden">
        <CategoryButton
          active={activeCategory === "all"}
          label={copy.allCategories}
          onClick={() => onCategoryChange("all")}
        />
        {categories.map((category) => (
          <CategoryButton
            active={activeCategory === category.id}
            key={category.id}
            label={category.name[locale] || getFallbackCategoryLabel(copy, category.id)}
            onClick={() => onCategoryChange(category.id)}
          />
        ))}
      </div>
    </div>
  );
}

function getFallbackCategoryLabel(
  copy: Dictionary["menuPage"],
  category: MenuCategory,
) {
  return (
    copy.categoryLabels[category as keyof typeof copy.categoryLabels] ??
    category
  );
}

function CategoryButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      className={cn(
        "relative h-9 shrink-0 rounded-full border px-3.5 text-xs font-black leading-relaxed transition md:h-11 md:px-4 md:text-sm",
        active
          ? "border-brand-red bg-brand-red text-white shadow-glow"
          : "border-brand-line bg-white text-brand-muted hover:border-brand-orange hover:text-brand-ink",
      )}
      onClick={onClick}
      type="button"
      whileTap={{ scale: 0.96 }}
    >
      {label}
    </motion.button>
  );
}

function TogglePill({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-black leading-relaxed transition md:h-11 md:gap-2 md:px-4 md:text-sm",
        active
          ? "border-brand-ink bg-brand-ink text-white"
          : "border-brand-line bg-white text-brand-muted hover:text-brand-ink",
      )}
      onClick={onClick}
      type="button"
    >
      {icon}
      {label}
      <SlidersHorizontal className="hidden h-4 w-4 opacity-60 sm:block" />
    </button>
  );
}
