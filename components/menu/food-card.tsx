"use client";

/**
 * Menu food/combo card.
 * Opens customization when options exist; otherwise simple items can go to cart
 * directly from the card without changing the public menu data shape.
 */
import { useState } from "react";
import { Check, Clock, Flame, ShoppingCart, Star } from "lucide-react";
import { motion } from "framer-motion";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatPrice } from "@/lib/utils/format-price";
import { cn } from "@/lib/utils/cn";
import type { FoodItem } from "@/types/menu";

type FoodCardProps = {
  copy: Dictionary["menuPage"];
  item: FoodItem;
  locale: Locale;
  onSelect: (item: FoodItem) => void;
};

export function FoodCard({ copy, item, locale, onSelect }: FoodCardProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const isCombo = item.category === "combo";
  const isCustomizable =
    item.spiceLevels.length > 1 ||
    item.addons.length > 0 ||
    item.toppings.length > 0 ||
    item.comboOptions.length > 1;

  const handleAction = () => {
    if (!item.isAvailable) {
      return;
    }

    if (isCustomizable) {
      onSelect(item);
      return;
    }

    const selectedSpiceLevel = item.spiceLevels[0];
    const selectedComboOption = item.comboOptions[0];

    addItem({
      foodId: item.id,
      slug: item.slug,
      name: item.name[locale],
      image: item.image,
      includedItems: item.includedItems?.map(
        (includedItem) => includedItem[locale],
      ),
      basePrice: item.price,
      quantity: 1,
      selectedSpiceLevel: selectedSpiceLevel
        ? {
            id: selectedSpiceLevel.id,
            name: selectedSpiceLevel.label[locale],
            price: 0,
          }
        : undefined,
      selectedAddons: [],
      selectedToppings: [],
      selectedComboOption: selectedComboOption
        ? {
            id: selectedComboOption.id,
            name: selectedComboOption.name[locale],
            price: selectedComboOption.price,
          }
        : undefined,
      customerNote: "",
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 900);
  };

  return (
    <motion.div
      className="h-full"
      layout
      whileHover={item.isAvailable ? { y: -6 } : undefined}
    >
      <Card
        className={cn(
          "group flex h-full flex-col overflow-hidden transition",
          item.isAvailable
            ? isCombo
              ? "border-brand-red/20 bg-gradient-to-b from-white to-brand-cream/70 hover:border-brand-red/60 hover:shadow-glow"
              : "hover:border-brand-orange/60 hover:shadow-glow"
            : "border-brand-line bg-brand-cream/60 opacity-75 grayscale",
        )}
      >
        <div className="relative h-40 overflow-hidden bg-brand-cream md:h-56">
          <SafeImage
            alt={item.name[locale]}
            className="h-full w-full"
            imageClassName={cn(
              "object-cover transition duration-500",
              item.isAvailable ? "group-hover:scale-105" : "scale-105",
            )}
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            src={item.image}
          />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-brand-ink/70 to-transparent" />
          {item.badge ? (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-brand-red px-2.5 py-1 text-[11px] font-black leading-relaxed text-white shadow-soft md:left-3 md:top-3 md:px-3 md:text-xs">
              {item.badge[locale]}
            </span>
          ) : null}
          {!item.isAvailable ? (
            <>
              <div className="absolute inset-0 bg-brand-ink/48" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-brand-ink px-4 py-2 text-xs font-black leading-relaxed text-white shadow-soft">
                {copy.card.soldOutToday}
              </span>
            </>
          ) : null}
          <div className="absolute bottom-3 left-3 hidden flex-wrap gap-2 md:flex">
            {item.isFeatured ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-black text-brand-red shadow-soft">
                <Flame className="h-3.5 w-3.5" />
                {copy.card.featured}
              </span>
            ) : null}
            {item.isPopular ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-yellow px-3 py-1 text-xs font-black text-brand-ink shadow-soft">
                <Star className="h-3.5 w-3.5 fill-brand-ink" />
                {copy.card.popular}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-3.5 md:p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-black leading-[1.18] text-brand-ink md:text-xl">
                {item.name[locale]}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-brand-muted md:mt-2">
                {item.description[locale]}
              </p>
              {item.includedItems?.length ? (
                <div className="mt-2 grid gap-1">
                  {item.includedItems.slice(0, 2).map((includedItem, index) => (
                    <p
                      className="line-clamp-1 text-xs font-bold leading-5 text-brand-orange"
                      key={`${item.id}-card-included-${index}`}
                    >
                      + {includedItem[locale]}
                    </p>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="shrink-0 text-right">
              {item.compareAtPrice ? (
                <p className="text-xs font-bold text-brand-muted line-through">
                  {formatPrice(item.compareAtPrice, locale)}
                </p>
              ) : null}
              <p className="text-lg font-black leading-tight text-brand-red md:text-xl">
                {formatPrice(item.price, locale)}
              </p>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-xs font-bold leading-relaxed text-brand-muted md:mt-4 md:text-sm">
            <span className="inline-flex items-center gap-1">
              <Star className="h-4 w-4 fill-brand-yellow text-brand-yellow" />
              {item.rating.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4 text-brand-orange" />
              {item.prepTime[locale]}
            </span>
          </div>
          <Button
            className="mt-4 h-11 w-full text-sm md:mt-5"
            disabled={!item.isAvailable || added}
            onClick={handleAction}
            type="button"
            variant={item.isAvailable ? "primary" : "ghost"}
          >
            {added ? (
              <Check className="h-4 w-4" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
            {added
              ? copy.detail.added
              : item.isAvailable
              ? isCombo
                ? isCustomizable
                  ? copy.card.customizeCombo
                  : copy.card.addCombo
                : isCustomizable
                  ? copy.card.customize
                  : copy.card.add
              : copy.card.unavailable}
          </Button>
        </div>
      </Card>
    </motion.div>
  );
}
