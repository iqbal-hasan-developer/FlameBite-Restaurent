"use client";

/**
 * Public menu experience.
 * Interactive filters/search run on stable IDs from the server-normalized menu
 * data; translated labels are only used for display and search text.
 */
import { useMemo, useState } from "react";
import { MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import { motion } from "framer-motion";
import { FoodCard } from "@/components/menu/food-card";
import { FoodDetailModal } from "@/components/menu/food-detail-modal";
import { MenuFilter } from "@/components/menu/menu-filter";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { restaurantContactLinks } from "@/lib/data/contact";
import { useI18n } from "@/lib/i18n/provider";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import type { FoodItem, MenuCategory, MenuData } from "@/types/menu";

type MenuPageProps = {
  initialCategory?: MenuCategory | "all";
  initialComboId?: string;
  menuData: MenuData;
};

export function MenuPage({
  initialCategory = "all",
  initialComboId,
  menuData,
}: MenuPageProps) {
  const { dictionary, locale } = useI18n();
  const copy = dictionary.menuPage;
  const menuItems = menuData.items;
  const categories = menuData.categories;
  // Stable category IDs stay the filter keys across EN/BN language switches.
  const categoryLabels = useMemo(() => {
    return new Map(
      categories.map((category) => [
        category.id,
        category.name[locale] || getFallbackCategoryLabel(copy, category.id),
      ]),
    );
  }, [categories, copy, locale]);
  const [activeCategory, setActiveCategory] = useState<MenuCategory | "all">(
    initialCategory,
  );
  const [search, setSearch] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [popularOnly, setPopularOnly] = useState(false);
  const [selectedItem, setSelectedItem] = useState<FoodItem | null>(() =>
    initialComboId
      ? menuItems.find(
          (item) => item.category === "combo" && item.id === initialComboId,
        ) ?? null
      : null,
  );

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return menuItems.filter((item) => {
      const matchesCategory =
        activeCategory === "all" || item.category === activeCategory;
      const matchesFeatured = !featuredOnly || item.isFeatured;
      const matchesPopular = !popularOnly || item.isPopular;
      const searchableText = [
        item.name.en,
        item.name.bn,
        item.description.en,
        item.description.bn,
        categoryLabels.get(item.category) ?? getFallbackCategoryLabel(copy, item.category),
      ]
        .join(" ")
        .toLowerCase();
      const matchesSearch =
        !normalizedSearch || searchableText.includes(normalizedSearch);

      return (
        matchesCategory && matchesFeatured && matchesPopular && matchesSearch
      );
    });
  }, [
    activeCategory,
    categoryLabels,
    copy,
    featuredOnly,
    menuItems,
    popularOnly,
    search,
  ]);

  const activeFilterLabels = [
    activeCategory !== "all"
      ? {
          id: `category-${activeCategory}`,
          label:
            categoryLabels.get(activeCategory) ??
            getFallbackCategoryLabel(copy, activeCategory),
        }
      : null,
    featuredOnly ? { id: "featured", label: copy.featuredOnly } : null,
    popularOnly ? { id: "popular", label: copy.popularOnly } : null,
  ].filter((filter): filter is { id: string; label: string } => Boolean(filter));
  const resultContext = popularOnly
    ? copy.showingPopular
      : featuredOnly
      ? copy.showingFeatured
      : activeCategory !== "all"
        ? `${copy.showingCategory} ${
            categoryLabels.get(activeCategory) ??
            getFallbackCategoryLabel(copy, activeCategory)
          }`
        : copy.showingAll;

  return (
    <>
      <section className="relative overflow-hidden border-b border-brand-line bg-[linear-gradient(135deg,#191713_0%,#B81414_48%,#FF7A1A_100%)] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(255,201,40,0.32),transparent_22rem),radial-gradient(circle_at_88%_18%,rgba(255,255,255,0.14),transparent_18rem)]" />
        <Section className="relative py-6 md:py-14">
          <motion.div
            animate="visible"
            className="grid gap-5 lg:grid-cols-[1fr_0.7fr] lg:items-end"
            initial="hidden"
            variants={staggerContainer}
          >
            <div>
              <motion.p
                className="inline-flex items-center rounded-full bg-brand-yellow px-3 py-1.5 text-xs font-black leading-relaxed text-brand-ink shadow-soft md:px-4 md:py-2 md:text-sm"
                variants={fadeUp}
              >
                {copy.hero.eyebrow}
              </motion.p>
              <motion.h1
                className="mt-4 max-w-4xl text-3xl font-black leading-[1.12] md:mt-5 md:text-6xl md:leading-[1.06]"
                variants={fadeUp}
              >
                {copy.hero.title}
              </motion.h1>
              <motion.p
                className="mt-3 max-w-2xl text-sm leading-7 text-white/82 md:mt-4 md:text-lg md:leading-8"
                variants={fadeUp}
              >
                {copy.hero.subtitle}
              </motion.p>
            </div>
            <motion.div
              className="grid gap-2 rounded-lg border border-white/15 bg-white/12 p-3 backdrop-blur md:gap-3 md:p-4"
              variants={fadeUp}
            >
              <div className="flex items-start gap-2 rounded-lg bg-white p-3 text-brand-ink md:gap-3 md:p-4">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-success md:h-5 md:w-5" />
                <p className="text-xs font-bold leading-5 md:text-sm md:leading-6">
                  {copy.hero.note}
                </p>
              </div>
              <Button
                className="h-11 bg-white text-sm text-brand-ink hover:bg-brand-cream md:h-14 md:text-base"
                href={restaurantContactLinks.whatsapp}
                rel="noreferrer"
                size="lg"
                target="_blank"
              >
                <MessageCircle className="h-5 w-5" />
                {copy.hero.whatsapp}
              </Button>
            </motion.div>
          </motion.div>
        </Section>
      </section>

      <Section className="pb-16 pt-0 md:py-8">
        <motion.div
          animate="visible"
          initial="hidden"
          variants={staggerContainer}
        >
          <motion.div
            className="sticky top-32 z-30 -mx-4 border-y border-brand-line bg-white/95 px-4 py-3 shadow-soft backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none"
            variants={fadeUp}
          >
            <MenuFilter
              activeCategory={activeCategory}
              categories={categories}
              copy={copy}
              featuredOnly={featuredOnly}
              locale={locale}
              onCategoryChange={setActiveCategory}
              onFeaturedOnlyChange={setFeaturedOnly}
              onPopularOnlyChange={setPopularOnly}
              onSearchChange={setSearch}
              popularOnly={popularOnly}
              search={search}
            />
          </motion.div>
          <motion.div
            className="mt-4 flex flex-col gap-2 rounded-lg border border-brand-line bg-white p-3 shadow-soft sm:flex-row sm:items-center sm:justify-between md:mt-5 md:p-4"
            variants={fadeUp}
          >
            <div>
              <p className="text-sm font-black leading-relaxed text-brand-ink">
                {filteredItems.length} {copy.availableLabel}
              </p>
              <p className="mt-1 text-xs font-bold leading-relaxed text-brand-orange">
                {resultContext}
              </p>
              {activeFilterLabels.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeFilterLabels.map((filter) => (
                    <span
                      className="rounded-full bg-brand-cream px-2.5 py-1 text-[11px] font-black leading-relaxed text-brand-crimson"
                      key={filter.id}
                    >
                      {filter.label}
                    </span>
                  ))}
                </div>
              ) : null}
              {menuData.source === "local-fallback" ? (
                <p className="mt-2 rounded-lg bg-brand-yellow/20 px-3 py-2 text-xs font-bold leading-6 text-brand-ink">
                  {copy.fallbackNotice}
                </p>
              ) : null}
            </div>
            <p className="inline-flex items-center gap-2 text-xs font-bold text-brand-muted sm:text-sm">
              <Smartphone className="h-4 w-4 text-brand-orange" />
              {copy.hero.note}
            </p>
          </motion.div>

          {filteredItems.length ? (
            <motion.div
              className="mt-5 grid gap-4 sm:grid-cols-2 md:mt-6 lg:grid-cols-3 lg:gap-5 xl:grid-cols-4"
              variants={staggerContainer}
            >
              {filteredItems.map((item) => (
                <FoodCard
                  copy={copy}
                  item={item}
                  key={item.id}
                  locale={locale}
                  onSelect={setSelectedItem}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              className="mt-6 rounded-lg border border-brand-line bg-white p-8 text-center shadow-soft"
              variants={fadeUp}
            >
              <h2 className="text-2xl font-black text-brand-ink">
                {copy.noResultsTitle}
              </h2>
              <p className="mt-2 text-sm text-brand-muted">
                {copy.noResultsText}
              </p>
            </motion.div>
          )}
        </motion.div>
      </Section>

      {selectedItem ? (
        <FoodDetailModal
          copy={copy}
          item={selectedItem}
          key={selectedItem.id}
          locale={locale}
          onClose={() => setSelectedItem(null)}
        />
      ) : null}
    </>
  );
}

function getFallbackCategoryLabel(
  copy: ReturnType<typeof useI18n>["dictionary"]["menuPage"],
  category: MenuCategory,
) {
  return (
    copy.categoryLabels[category as keyof typeof copy.categoryLabels] ??
    category
  );
}
