import type { Locale } from "@/lib/i18n/config";
import type { CartItem } from "@/types/cart";

export type LocalizedText = Record<Locale, string>;

export type DeliveryZone = {
  id: string;
  slug?: string;
  name: LocalizedText;
  charge: number;
  estimatedDeliveryTime: LocalizedText;
  minimumOrderAmount?: number;
  freeDeliveryAbove?: number;
};

export type PaymentMethod = "cod" | "bkash" | "nagad";

export type PaymentStatus =
  | "pending"
  | "payment_submitted"
  | "payment_verified"
  | "failed"
  | "refunded";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type CustomerInfo = {
  fullName: string;
  phone: string;
  email?: string;
  deliveryAddress: string;
  areaId: string;
  orderNote?: string;
};

export type CouponDiscountType = "percentage" | "fixed" | "free_delivery";

export type CouponCode = string;

export type OrderDiscount = {
  code: CouponCode;
  label: string;
  amount: number;
  discountType?: CouponDiscountType;
};

export type LocalOrder = {
  orderId: string;
  orderNumber?: string;
  customer: CustomerInfo;
  deliveryZone: DeliveryZone;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  cartItems: CartItem[];
  subtotal: number;
  deliveryCharge: number;
  discount: OrderDiscount | null;
  total: number;
  status: "Pending";
  createdAt: string;
};

export type LocalOrderSuccess = {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  deliveryZoneName?: LocalizedText;
  estimatedDeliveryTime: LocalizedText | string;
  paymentMethod: PaymentMethod;
  total: number;
  orderStatus: "Pending";
  cartItems?: CartItem[];
  createdAt: string;
};

export type CreateOrderSelectedOptionInput = {
  id: string;
  name: string;
  price: number;
};

export type CreateOrderItemInput = {
  foodId: string;
  foodSlug: string;
  itemType: "single" | "combo";
  name: string;
  image: string;
  basePrice: number;
  quantity: number;
  selectedSpiceLevel?: CreateOrderSelectedOptionInput;
  selectedAddons: CreateOrderSelectedOptionInput[];
  selectedToppings: CreateOrderSelectedOptionInput[];
  selectedComboOption?: CreateOrderSelectedOptionInput;
  includedItems?: string[];
  customerNote?: string;
  itemTotal: number;
};

export type CreateOrderInput = {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  deliveryAddress: string;
  deliveryZoneId?: string;
  deliveryZoneName?: string;
  deliveryCharge: number;
  estimatedDeliveryTime: string;
  orderNote?: string;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  items: CreateOrderItemInput[];
  subtotal: number;
  discountAmount: number;
  discountType?: CouponDiscountType;
  total: number;
  couponCode?: string;
  source?: string;
};

export type SavedOrder = CreateOrderInput & {
  orderNumber: string;
  deliveryZoneId: string;
  deliveryZoneName: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  source: string;
  createdAt: string;
  updatedAt: string;
};

export type CreateOrderResult =
  | {
      success: true;
      orderId: string;
      orderNumber: string;
    }
  | {
      success: false;
      error: string;
    };

export type TrackOrderInput = {
  orderNumber: string;
  customerPhone: string;
};

export type TrackedOrder = {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryZoneName: string;
  estimatedDeliveryTime: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  items: CreateOrderItemInput[];
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  total: number;
  couponCode: string;
  discountType?: CouponDiscountType;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminCoupon = {
  docId: string;
  id: string;
  code: string;
  title: LocalizedText;
  description: LocalizedText;
  discountType: CouponDiscountType;
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscountAmount: number;
  usageLimit: number;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  isArchived: boolean;
  sortOrder: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminCouponInput = {
  code: string;
  title: LocalizedText;
  description: LocalizedText;
  discountType: CouponDiscountType;
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscountAmount: number;
  usageLimit: number;
  startsAt?: string;
  expiresAt?: string;
  isActive: boolean;
  sortOrder: number;
};

export type AdminCouponsResult =
  | {
      success: true;
      coupons: AdminCoupon[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminCouponResult =
  | {
      success: true;
      coupon: AdminCoupon;
    }
  | {
      success: false;
      error: string;
    };

export type AdminDeliveryZone = {
  docId: string;
  id: string;
  slug: string;
  name: LocalizedText;
  deliveryCharge: number;
  estimatedDeliveryTime: LocalizedText;
  minimumOrderAmount: number;
  freeDeliveryAbove: number;
  isActive: boolean;
  isArchived: boolean;
  sortOrder: number;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminDeliveryZoneInput = {
  id: string;
  slug: string;
  name: LocalizedText;
  deliveryCharge: number;
  estimatedDeliveryTime: LocalizedText;
  minimumOrderAmount: number;
  freeDeliveryAbove: number;
  isActive: boolean;
  sortOrder: number;
};

export type AdminDeliveryZonesResult =
  | {
      success: true;
      zones: AdminDeliveryZone[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminDeliveryZoneResult =
  | {
      success: true;
      zone: AdminDeliveryZone;
    }
  | {
      success: false;
      error: string;
    };

export type ValidateCouponInput = {
  code: string;
  subtotal: number;
  deliveryCharge: number;
};

export type ValidatedCoupon = {
  code: string;
  discountType: CouponDiscountType;
  discountAmount: number;
  title: LocalizedText;
  message: LocalizedText;
};

export type ValidateCouponResult =
  | {
      valid: true;
      coupon: ValidatedCoupon;
    }
  | {
      valid: false;
      error: string;
    };

export type TrackOrderResult =
  | {
      success: true;
      order: TrackedOrder;
    }
  | {
      success: false;
      error: string;
    };

export type StatusHistoryEntry = {
  type: "order" | "payment";
  from: OrderStatus | PaymentStatus;
  to: OrderStatus | PaymentStatus;
  updatedAt: string;
  updatedBy: string;
};

export type AdminOrder = TrackedOrder & {
  customerEmail: string;
  deliveryZoneId: string;
  orderNote: string;
  transactionId: string;
  source: string;
  statusHistory: StatusHistoryEntry[];
};

export type AdminAccessResult =
  | {
      success: true;
      email: string;
    }
  | {
      success: false;
      error: string;
      email?: string;
    };

export type AdminOrdersResult =
  | {
      success: true;
      orders: AdminOrder[];
    }
  | {
      success: false;
      error: string;
    };

export type AdminOrderResult =
  | {
      success: true;
      order: AdminOrder;
    }
  | {
      success: false;
      error: string;
    };

export type AdminStatusUpdateResult =
  | {
      success: true;
      order: AdminOrder;
    }
  | {
      success: false;
      error: string;
    };
