import type { CreateOrderInput, PaymentMethod } from "@/types/order";
import { isValidBangladeshPhone } from "@/lib/orders/phone";

/**
 * First-pass structural validation for checkout payloads.
 * createOrder performs deeper server-side recalculation after this shape check.
 */
const manualPaymentMethods: PaymentMethod[] = ["bkash", "nagad"];
const validPaymentMethods: PaymentMethod[] = ["cod", "bkash", "nagad"];

export function validateOrderInput(input: CreateOrderInput) {
  if (!input.customerName.trim()) {
    return "Missing customer name.";
  }

  if (!input.customerPhone.trim()) {
    return "Missing phone number.";
  }

  if (!isValidBangladeshPhone(input.customerPhone)) {
    return "Enter a valid Bangladesh phone number.";
  }

  if (!input.deliveryAddress.trim()) {
    return "Missing delivery address.";
  }

  if (!input.deliveryZoneId?.trim() && !input.deliveryZoneName?.trim()) {
    return "Missing delivery zone.";
  }

  if (!input.paymentMethod) {
    return "Missing payment method.";
  }

  if (!validPaymentMethods.includes(input.paymentMethod)) {
    return "Invalid payment method.";
  }

  if (!input.items.length) {
    return "Empty cart.";
  }

  if (!isValidMoney(input.subtotal) || !isValidMoney(input.total)) {
    return "Invalid order total.";
  }

  if (!isValidMoney(input.deliveryCharge) || !isValidMoney(input.discountAmount)) {
    return "Invalid order charge or discount.";
  }

  if (
    manualPaymentMethods.includes(input.paymentMethod) &&
    !input.transactionId?.trim()
  ) {
    return "Missing transaction ID for bKash/Nagad.";
  }

  for (const item of input.items) {
    if (!item.foodId.trim() || !item.name.trim()) {
      return "Invalid order item.";
    }

    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return "Invalid item quantity.";
    }

    if (!isValidMoney(item.basePrice) || !isValidMoney(item.itemTotal)) {
      return "Invalid item total.";
    }
  }

  return null;
}

function isValidMoney(value: number) {
  return Number.isFinite(value) && value >= 0;
}
