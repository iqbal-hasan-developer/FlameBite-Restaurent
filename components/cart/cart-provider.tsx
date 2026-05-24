"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem, CartItemInput } from "@/types/cart";

type CartContextValue = {
  addItem: (item: CartItemInput) => void;
  cartItems: CartItem[];
  clearCart: () => void;
  getItemCount: () => number;
  getSubtotal: () => number;
  removeItem: (lineId: string) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const addItem = useCallback((input: CartItemInput) => {
    const normalizedInput = {
      ...input,
      customerNote: input.customerNote.trim(),
    };
    const lineId = createLineId(normalizedInput);
    const unitTotal = getUnitTotal(normalizedInput);

    setCartItems((currentItems) => {
      const existingItem = currentItems.find((item) => item.lineId === lineId);

      if (existingItem) {
        return currentItems.map((item) => {
          if (item.lineId !== lineId) {
            return item;
          }

          const quantity = item.quantity + normalizedInput.quantity;

          return {
            ...item,
            quantity,
            itemTotal: unitTotal * quantity,
          };
        });
      }

      return [
        ...currentItems,
        {
          ...normalizedInput,
          lineId,
          itemTotal: unitTotal * normalizedInput.quantity,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((lineId: string) => {
    setCartItems((currentItems) =>
      currentItems.filter((item) => item.lineId !== lineId),
    );
  }, []);

  const updateQuantity = useCallback((lineId: string, quantity: number) => {
    if (quantity < 1) {
      setCartItems((currentItems) =>
        currentItems.filter((item) => item.lineId !== lineId),
      );
      return;
    }

    setCartItems((currentItems) =>
      currentItems.map((item) => {
        if (item.lineId !== lineId) {
          return item;
        }

        return {
          ...item,
          quantity,
          itemTotal: getUnitTotal(item) * quantity,
        };
      }),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const getSubtotal = useCallback(
    () => cartItems.reduce((total, item) => total + item.itemTotal, 0),
    [cartItems],
  );

  const getItemCount = useCallback(
    () => cartItems.reduce((total, item) => total + item.quantity, 0),
    [cartItems],
  );

  const value = useMemo(
    () => ({
      addItem,
      cartItems,
      clearCart,
      getItemCount,
      getSubtotal,
      removeItem,
      updateQuantity,
    }),
    [
      addItem,
      cartItems,
      clearCart,
      getItemCount,
      getSubtotal,
      removeItem,
      updateQuantity,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }

  return context;
}

function getUnitTotal(item: CartItemInput) {
  return (
    item.basePrice +
    sumOptions(item.selectedAddons) +
    sumOptions(item.selectedToppings) +
    (item.selectedComboOption?.price ?? 0)
  );
}

function sumOptions(options: CartItemInput["selectedAddons"]) {
  return options.reduce((total, option) => total + option.price, 0);
}

function createLineId(item: CartItemInput) {
  return [
    item.foodId,
    item.selectedSpiceLevel?.id ?? "none",
    item.selectedAddons.map((option) => option.id).sort().join(","),
    item.selectedToppings.map((option) => option.id).sort().join(","),
    item.selectedComboOption?.id ?? "none",
    item.customerNote.trim().toLowerCase(),
  ].join("|");
}
