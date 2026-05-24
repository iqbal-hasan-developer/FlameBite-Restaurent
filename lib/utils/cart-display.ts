import { menuItems } from "@/lib/data/menu";
import type { Locale } from "@/lib/i18n/config";
import type { CartItem, CartSelectedOption } from "@/types/cart";
import type { ComboOption, FoodItem, MenuChoice } from "@/types/menu";

export function localizeCartItem(item: CartItem, locale: Locale): CartItem {
  const food = menuItems.find((menuItem) => menuItem.id === item.foodId);

  if (!food) {
    return item;
  }

  return {
    ...item,
    name: food.name[locale],
    includedItems:
      food.includedItems?.map((includedItem) => includedItem[locale]) ??
      item.includedItems,
    selectedSpiceLevel: item.selectedSpiceLevel
      ? {
          ...item.selectedSpiceLevel,
          name:
            food.spiceLevels.find(
              (level) => level.id === item.selectedSpiceLevel?.id,
            )?.label[locale] ?? item.selectedSpiceLevel.name,
        }
      : undefined,
    selectedAddons: localizeChoices(
      item.selectedAddons,
      food.addons,
      locale,
    ),
    selectedToppings: localizeChoices(
      item.selectedToppings,
      food.toppings,
      locale,
    ),
    selectedComboOption: item.selectedComboOption
      ? localizeCombo(item.selectedComboOption, food, locale)
      : undefined,
  };
}

function localizeChoices(
  selectedOptions: CartSelectedOption[],
  sourceOptions: MenuChoice[],
  locale: Locale,
) {
  return selectedOptions.map((option) => ({
    ...option,
    name:
      sourceOptions.find((sourceOption) => sourceOption.id === option.id)?.name[
        locale
      ] ?? option.name,
  }));
}

function localizeCombo(
  selectedOption: CartSelectedOption,
  food: FoodItem,
  locale: Locale,
) {
  const combo = food.comboOptions.find(
    (option: ComboOption) => option.id === selectedOption.id,
  );

  return {
    ...selectedOption,
    name: combo?.name[locale] ?? selectedOption.name,
  };
}
