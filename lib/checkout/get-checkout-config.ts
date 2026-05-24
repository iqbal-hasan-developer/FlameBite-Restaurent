import "server-only";

/**
 * Checkout configuration loader.
 * Active delivery zones come from Firestore; local zones keep checkout usable
 * for demos, first installs, and temporary Firebase outages.
 */
import { deliveryZones as fallbackDeliveryZones } from "@/lib/data/delivery-zones";
import type { DeliveryZone } from "@/types/order";

export type CheckoutConfig = {
  deliveryZones: DeliveryZone[];
  source: "firestore" | "local-fallback";
  fallbackReason?: string;
};

type FirestoreTimestampLike = {
  toDate: () => Date;
};

export async function getCheckoutConfig(): Promise<CheckoutConfig> {
  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    const snapshot = await adminDb.collection("deliveryZones").get();
    const zones = snapshot.docs
      .map((document) => {
        const data = document.data();

        return {
          id: String(data.id ?? document.id),
          slug: typeof data.slug === "string" ? data.slug : document.id,
          name: toLocalizedText(data.name),
          charge: toNumber(data.deliveryCharge ?? data.charge),
          estimatedDeliveryTime: toLocalizedText(data.estimatedDeliveryTime),
          minimumOrderAmount: toNumber(data.minimumOrderAmount),
          freeDeliveryAbove: toNumber(data.freeDeliveryAbove),
          isActive: data.isActive !== false,
          isArchived: data.isArchived === true,
          sortOrder: toNumber(data.sortOrder),
          updatedAt: serializeTimestamp(data.updatedAt),
        };
      })
      .filter((zone) => zone.isActive && !zone.isArchived)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((zone) => ({
        id: zone.id,
        slug: zone.slug,
        name: zone.name,
        charge: zone.charge,
        estimatedDeliveryTime: zone.estimatedDeliveryTime,
        minimumOrderAmount: zone.minimumOrderAmount,
        freeDeliveryAbove: zone.freeDeliveryAbove,
      }));

    if (!zones.length) {
      return {
        deliveryZones: fallbackDeliveryZones,
        source: "local-fallback",
        fallbackReason: "No active Firestore delivery zones were found.",
      };
    }

    return {
      deliveryZones: zones,
      source: "firestore",
    };
  } catch (error) {
    console.error("checkout config Firestore load failed", error);

    return {
      deliveryZones: fallbackDeliveryZones,
      source: "local-fallback",
      fallbackReason: "Firebase checkout config is unavailable.",
    };
  }
}

function toLocalizedText(value: unknown) {
  if (
    typeof value === "object" &&
    value !== null &&
    "en" in value &&
    "bn" in value
  ) {
    return {
      en: String((value as { en?: unknown }).en ?? ""),
      bn: String((value as { bn?: unknown }).bn ?? ""),
    };
  }

  return { en: "", bn: "" };
}

function toNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function serializeTimestamp(value: unknown) {
  if (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as FirestoreTimestampLike).toDate === "function"
  ) {
    return (value as FirestoreTimestampLike).toDate().toISOString();
  }

  return typeof value === "string" ? value : null;
}
