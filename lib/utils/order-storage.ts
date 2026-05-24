import type { LocalOrder, LocalOrderSuccess } from "@/types/order";

const orderStoragePrefix = "bd-restaurant-order:";
const latestOrderKey = "bd-restaurant-latest-order";

let cachedOrderKey: string | null = null;
let cachedOrderRaw: string | null = null;
let cachedOrder: LocalOrder | null = null;
let cachedSuccessKey: string | null = null;
let cachedSuccessRaw: string | null = null;
let cachedSuccessOrder: LocalOrderSuccess | null = null;

export function saveLocalOrder(order: LocalOrder) {
  window.localStorage.setItem(
    `${orderStoragePrefix}${order.orderId}`,
    JSON.stringify(order),
  );
  window.localStorage.setItem(latestOrderKey, order.orderId);
}

export function getLocalOrder(orderId: string | null) {
  if (!orderId) {
    return null;
  }

  const storedOrder = window.localStorage.getItem(`${orderStoragePrefix}${orderId}`);

  if (!storedOrder) {
    cachedOrderKey = orderId;
    cachedOrderRaw = null;
    cachedOrder = null;

    return null;
  }

  if (cachedOrderKey === orderId && cachedOrderRaw === storedOrder) {
    return cachedOrder;
  }

  try {
    cachedOrderKey = orderId;
    cachedOrderRaw = storedOrder;
    cachedOrder = JSON.parse(storedOrder) as LocalOrder;

    return cachedOrder;
  } catch {
    cachedOrderKey = orderId;
    cachedOrderRaw = storedOrder;
    cachedOrder = null;

    return null;
  }
}

export function getLatestLocalOrderId() {
  return window.localStorage.getItem(latestOrderKey);
}

export function saveLocalOrderSuccess(order: LocalOrderSuccess) {
  window.localStorage.setItem(
    `${orderStoragePrefix}${order.orderNumber}`,
    JSON.stringify(order),
  );
  window.localStorage.setItem(latestOrderKey, order.orderNumber);
}

export function getLocalOrderSuccess(orderNumber: string | null) {
  if (!orderNumber) {
    return null;
  }

  const storedOrderRaw = window.localStorage.getItem(
    `${orderStoragePrefix}${orderNumber}`,
  );

  if (!storedOrderRaw) {
    cachedSuccessKey = orderNumber;
    cachedSuccessRaw = null;
    cachedSuccessOrder = null;

    return null;
  }

  if (cachedSuccessKey === orderNumber && cachedSuccessRaw === storedOrderRaw) {
    return cachedSuccessOrder;
  }

  try {
    const storedOrder = JSON.parse(storedOrderRaw) as
      | LocalOrder
      | LocalOrderSuccess;

    cachedSuccessKey = orderNumber;
    cachedSuccessRaw = storedOrderRaw;
    cachedSuccessOrder =
      "customerName" in storedOrder
        ? storedOrder
        : {
            orderId: storedOrder.orderId,
            orderNumber: storedOrder.orderNumber ?? storedOrder.orderId,
            customerName: storedOrder.customer.fullName,
            customerPhone: storedOrder.customer.phone,
            deliveryAddress: storedOrder.customer.deliveryAddress,
            deliveryZoneName: storedOrder.deliveryZone.name,
            estimatedDeliveryTime: storedOrder.deliveryZone.estimatedDeliveryTime,
            paymentMethod: storedOrder.paymentMethod,
            total: storedOrder.total,
            orderStatus: storedOrder.status,
            cartItems: storedOrder.cartItems,
            createdAt: storedOrder.createdAt,
          };

    return cachedSuccessOrder;
  } catch {
    cachedSuccessKey = orderNumber;
    cachedSuccessRaw = storedOrderRaw;
    cachedSuccessOrder = null;

    return null;
  }
}
