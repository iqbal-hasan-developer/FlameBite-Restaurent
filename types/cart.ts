export type CartSelectedOption = {
  id: string;
  name: string;
  price: number;
};

export type CartItemInput = {
  foodId: string;
  slug: string;
  name: string;
  image: string;
  includedItems?: string[];
  basePrice: number;
  quantity: number;
  selectedSpiceLevel?: CartSelectedOption;
  selectedAddons: CartSelectedOption[];
  selectedToppings: CartSelectedOption[];
  selectedComboOption?: CartSelectedOption;
  customerNote: string;
};

export type CartItem = CartItemInput & {
  lineId: string;
  itemTotal: number;
};
