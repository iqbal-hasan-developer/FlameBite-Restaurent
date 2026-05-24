"use client";

/**
 * Food detail customization modal.
 * Selected spice/addon/topping/combo options are copied into the cart line so
 * future menu edits do not rewrite an in-progress order.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Clock, Minus, Plus, ShoppingCart, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/cart/cart-provider";
import { SafeImage } from "@/components/ui/safe-image";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatPrice } from "@/lib/utils/format-price";
import { cn } from "@/lib/utils/cn";
import type { FoodItem, MenuChoice } from "@/types/menu";

type FoodDetailModalProps = {
  copy: Dictionary["menuPage"];
  item: FoodItem;
  locale: Locale;
  onClose: () => void;
};

export function FoodDetailModal({
  copy,
  item,
  locale,
  onClose,
}: FoodDetailModalProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [spiceLevel, setSpiceLevel] = useState(
    item.spiceLevels[0]?.id ?? "",
  );
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [selectedCombo, setSelectedCombo] = useState(
    item.comboOptions[0]?.id ?? "",
  );
  const [note, setNote] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const total = useMemo(() => {
    // Preview total mirrors cart line pricing: base + selected paid options.
    const addonTotal = sumSelected(item.addons, selectedAddons);
    const toppingTotal = sumSelected(item.toppings, selectedToppings);
    const comboTotal =
      item.comboOptions.find((combo) => combo.id === selectedCombo)?.price ?? 0;

    return (item.price + addonTotal + toppingTotal + comboTotal) * quantity;
  }, [item, quantity, selectedAddons, selectedCombo, selectedToppings]);

  const selectedSpice = item.spiceLevels.find(
    (level) => level.id === spiceLevel,
  );
  const comboOption = item.comboOptions.find(
    (combo) => combo.id === selectedCombo,
  );

  const handleAddToCart = () => {
    if (!item.isAvailable) {
      return;
    }

    addItem({
      foodId: item.id,
      slug: item.slug,
      name: item.name[locale],
      image: item.image,
      includedItems: item.includedItems?.map((includedItem) => includedItem[locale]),
      basePrice: item.price,
      quantity,
      selectedSpiceLevel: selectedSpice
        ? {
            id: selectedSpice.id,
            name: selectedSpice.label[locale],
            price: 0,
          }
        : undefined,
      selectedAddons: item.addons
        .filter((addon) => selectedAddons.includes(addon.id))
        .map((addon) => ({
          id: addon.id,
          name: addon.name[locale],
          price: addon.price,
        })),
      selectedToppings: item.toppings
        .filter((topping) => selectedToppings.includes(topping.id))
        .map((topping) => ({
          id: topping.id,
          name: topping.name[locale],
          price: topping.price,
        })),
      selectedComboOption: comboOption
        ? {
            id: comboOption.id,
            name: comboOption.name[locale],
            price: comboOption.price,
          }
        : undefined,
      customerNote: note,
    });

    setAdded(true);
    window.setTimeout(onClose, 550);
  };

  return (
    <AnimatePresence>
      <motion.div
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-50 flex items-end justify-center bg-brand-ink/60 p-0 backdrop-blur-sm md:items-center md:p-6"
        exit={{ opacity: 0 }}
        initial={{ opacity: 0 }}
      >
        <button
          aria-label={copy.detail.close}
          className="absolute inset-0 h-full w-full"
          onClick={onClose}
          type="button"
        />
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          aria-modal="true"
          className="relative z-10 w-full max-h-[92vh] overflow-hidden rounded-t-lg bg-white shadow-glow md:grid md:max-h-[86vh] md:w-[min(62rem,calc(100vw-3rem))] md:grid-cols-[0.95fr_1.05fr] md:rounded-lg"
          exit={{ opacity: 0, y: 36 }}
          initial={{ opacity: 0, y: 36 }}
          role="dialog"
        >
          <div className="relative h-72 bg-brand-ink md:h-full md:min-h-[42rem]">
            <SafeImage
              alt={item.name[locale]}
              className="h-full w-full"
              imageClassName="object-cover"
              sizes="(min-width: 768px) 38vw, 100vw"
              src={item.image}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/85 via-transparent to-transparent" />
            {item.badge ? (
              <span className="absolute left-4 top-4 rounded-full bg-brand-yellow px-3 py-1 text-xs font-black text-brand-ink shadow-soft">
                {item.badge[locale]}
              </span>
            ) : null}
            <button
              aria-label={copy.detail.close}
              className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-ink shadow-soft"
              onClick={onClose}
              type="button"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="absolute bottom-4 left-4 right-4 text-white">
              <h2 className="text-3xl font-black leading-[1.15]">{item.name[locale]}</h2>
              <div className="mt-3 flex flex-wrap gap-3 text-sm font-bold leading-relaxed">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
                  <Star className="h-4 w-4 fill-brand-yellow text-brand-yellow" />
                  {item.rating.toFixed(1)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 backdrop-blur">
                  <Clock className="h-4 w-4 text-brand-yellow" />
                  {item.prepTime[locale]}
                </span>
              </div>
            </div>
          </div>

          <div className="max-h-[calc(92vh-18rem)] overflow-y-auto p-5 md:max-h-[86vh] md:p-6">
            <p className="text-sm leading-7 text-brand-muted md:leading-8">
              {item.description[locale]}
            </p>
            {item.includedItems?.length ? (
              <OptionGroup title={copy.detail.includedItems}>
                <div className="grid gap-2 rounded-lg border border-brand-yellow/30 bg-brand-cream p-3">
                  {item.includedItems.map((includedItem, index) => (
                    <p
                      className="flex items-start gap-2 text-sm font-bold leading-6 text-brand-ink"
                      key={`${item.id}-included-${index}`}
                    >
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-success" />
                      {includedItem[locale]}
                    </p>
                  ))}
                </div>
              </OptionGroup>
            ) : null}
            <div className="mt-5 flex items-end justify-between gap-4 rounded-lg bg-brand-cream p-4">
              <div>
                {item.compareAtPrice ? (
                  <p className="text-sm font-bold text-brand-muted line-through">
                    {formatPrice(item.compareAtPrice, locale)}
                  </p>
                ) : null}
                <p className="text-3xl font-black text-brand-red">
                  {formatPrice(item.price, locale)}
                </p>
              </div>
              <QuantitySelector
                copy={copy}
                quantity={quantity}
                setQuantity={setQuantity}
              />
            </div>

            <OptionGroup title={copy.detail.spiceLevel}>
              <div className="grid grid-cols-3 gap-2">
                {item.spiceLevels.map((level) => (
                  <button
                    className={cn(
                    "rounded-lg border px-3 py-3 text-sm font-black leading-relaxed transition",
                      spiceLevel === level.id
                        ? "border-brand-red bg-brand-red text-white"
                        : "border-brand-line bg-white text-brand-muted hover:text-brand-ink",
                    )}
                    key={level.id}
                    onClick={() => setSpiceLevel(level.id)}
                    type="button"
                  >
                    {level.label[locale]}
                  </button>
                ))}
              </div>
            </OptionGroup>

            <CheckboxGroup
              copy={copy}
              locale={locale}
              options={item.addons}
              selected={selectedAddons}
              setSelected={setSelectedAddons}
              title={copy.detail.addons}
            />

            {item.toppings.length ? (
              <CheckboxGroup
                copy={copy}
                locale={locale}
                options={item.toppings}
                selected={selectedToppings}
                setSelected={setSelectedToppings}
                title={copy.detail.toppings}
              />
            ) : null}

            {item.comboOptions.length ? (
              <OptionGroup title={copy.detail.combo}>
                <div className="grid gap-2">
                  {item.comboOptions.map((combo) => (
                    <button
                      className={cn(
                        "rounded-lg border p-3 text-left transition",
                        selectedCombo === combo.id
                          ? "border-brand-red bg-brand-cream"
                          : "border-brand-line bg-white hover:border-brand-orange",
                      )}
                      key={combo.id}
                      onClick={() => setSelectedCombo(combo.id)}
                      type="button"
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span className="font-black leading-relaxed text-brand-ink">
                          {combo.name[locale]}
                        </span>
                        <span className="text-sm font-black leading-relaxed text-brand-red">
                          {combo.price
                            ? `+ ${formatPrice(combo.price, locale)}`
                            : copy.detail.noExtraCharge}
                        </span>
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-brand-muted md:leading-7">
                        {combo.description[locale]}
                      </span>
                    </button>
                  ))}
                </div>
              </OptionGroup>
            ) : null}

            <OptionGroup title={copy.detail.note}>
              <textarea
                className="min-h-24 w-full resize-none rounded-lg border border-brand-line bg-white p-3 text-sm font-semibold text-brand-ink outline-none transition placeholder:text-brand-muted focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                onChange={(event) => setNote(event.target.value)}
                placeholder={copy.detail.notePlaceholder}
                value={note}
              />
            </OptionGroup>

            <div className="sticky bottom-0 -mx-5 mt-5 border-t border-brand-line bg-white p-5 md:-mx-6 md:px-6">
              <p className="mb-3 text-xs font-bold leading-relaxed text-brand-muted">
                {copy.detail.paymentHint}
              </p>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-bold leading-relaxed text-brand-muted">
                    {copy.detail.total}
                  </p>
                  <p className="text-2xl font-black leading-tight text-brand-ink">
                    {formatPrice(total, locale)}
                  </p>
                </div>
                <Button
                  disabled={!item.isAvailable || added}
                  onClick={handleAddToCart}
                  type="button"
                >
                  {added ? (
                    <Check className="h-5 w-5" />
                  ) : (
                    <ShoppingCart className="h-5 w-5" />
                  )}
                  {added
                    ? copy.detail.added
                    : item.isAvailable
                      ? copy.detail.addToCart
                      : copy.detail.unavailable}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function QuantitySelector({
  copy,
  quantity,
  setQuantity,
}: {
  copy: Dictionary["menuPage"];
  quantity: number;
  setQuantity: (quantity: number) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-right text-xs font-black uppercase leading-relaxed text-brand-muted">
        {copy.detail.quantity}
      </p>
      <div className="flex items-center rounded-full border border-brand-line bg-white p-1">
        <button
          className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-cream text-brand-ink disabled:opacity-50"
          disabled={quantity <= 1}
          onClick={() => setQuantity(Math.max(1, quantity - 1))}
          type="button"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-10 text-center text-sm font-black text-brand-ink">
          {quantity}
        </span>
        <button
          className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-red text-white"
          onClick={() => setQuantity(quantity + 1)}
          type="button"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function CheckboxGroup({
  copy,
  locale,
  options,
  selected,
  setSelected,
  title,
}: {
  copy: Dictionary["menuPage"];
  locale: Locale;
  options: MenuChoice[];
  selected: string[];
  setSelected: (selected: string[]) => void;
  title: string;
}) {
  return (
    <OptionGroup title={title}>
      <div className="grid gap-2">
        {options.map((option) => {
          const checked = selected.includes(option.id);

          return (
            <label
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 transition",
                checked
                  ? "border-brand-red bg-brand-cream"
                  : "border-brand-line bg-white hover:border-brand-orange",
              )}
              key={option.id}
            >
              <span className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded border",
                    checked
                      ? "border-brand-red bg-brand-red text-white"
                      : "border-brand-line bg-white",
                  )}
                >
                  {checked ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
                <input
                  checked={checked}
                  className="sr-only"
                  onChange={() => {
                    setSelected(
                      checked
                        ? selected.filter((id) => id !== option.id)
                        : [...selected, option.id],
                    );
                  }}
                  type="checkbox"
                />
                <span className="font-bold leading-relaxed text-brand-ink">
                  {option.name[locale]}
                </span>
              </span>
              <span className="text-sm font-black leading-relaxed text-brand-red">
                {option.price
                  ? `+ ${formatPrice(option.price, locale)}`
                  : copy.detail.noExtraCharge}
              </span>
            </label>
          );
        })}
      </div>
    </OptionGroup>
  );
}

function OptionGroup({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <div className="mt-5">
      <h3 className="mb-3 text-sm font-black uppercase leading-relaxed text-brand-ink">{title}</h3>
      {children}
    </div>
  );
}

function sumSelected(options: MenuChoice[], selectedIds: string[]) {
  return options
    .filter((option) => selectedIds.includes(option.id))
    .reduce((total, option) => total + option.price, 0);
}
