import "server-only";

/**
 * Restaurant/site settings loader.
 * Reads settings/site from Firestore and merges it with FlameBite defaults so
 * brand, payment, SEO, and contact fields are always complete.
 */
import { defaultSiteSettings } from "@/lib/settings/default-site-settings";
import type { SiteSettings } from "@/types/settings";

type FirebaseTimestampLike = {
  toDate: () => Date;
};

export async function getSiteSettings(): Promise<SiteSettings> {
  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    const snapshot = await adminDb.collection("settings").doc("site").get();

    if (!snapshot.exists) {
      return defaultSiteSettings;
    }

    return mergeSiteSettings(snapshot.data());
  } catch (error) {
    console.error("site settings load failed", error);

    return defaultSiteSettings;
  }
}

export function mergeSiteSettings(data: unknown): SiteSettings {
  if (!data || typeof data !== "object") {
    return defaultSiteSettings;
  }

  const record = data as Record<string, unknown>;

  return {
    ...defaultSiteSettings,
    restaurantName: stringValue(record.restaurantName, defaultSiteSettings.restaurantName),
    tagline: localizedValue(record.tagline, defaultSiteSettings.tagline),
    description: localizedValue(record.description, defaultSiteSettings.description),
    logoUrl: stringValue(record.logoUrl, defaultSiteSettings.logoUrl),
    iconUrl: stringValue(record.iconUrl, defaultSiteSettings.iconUrl),
    phone: stringValue(record.phone, defaultSiteSettings.phone),
    whatsapp: stringValue(record.whatsapp, defaultSiteSettings.whatsapp),
    email: stringValue(record.email, defaultSiteSettings.email),
    address: localizedValue(record.address, defaultSiteSettings.address),
    businessHours: {
      ...defaultSiteSettings.businessHours,
      ...objectValue(record.businessHours),
      temporaryClosedMessage: localizedValue(
        objectValue(record.businessHours).temporaryClosedMessage,
        defaultSiteSettings.businessHours.temporaryClosedMessage,
      ),
      isOpen:
        typeof objectValue(record.businessHours).isOpen === "boolean"
          ? Boolean(objectValue(record.businessHours).isOpen)
          : defaultSiteSettings.businessHours.isOpen,
    },
    socialLinks: {
      ...defaultSiteSettings.socialLinks,
      ...objectValue(record.socialLinks),
    },
    paymentSettings: {
      ...defaultSiteSettings.paymentSettings,
      ...objectValue(record.paymentSettings),
      manualPaymentInstruction: localizedValue(
        objectValue(record.paymentSettings).manualPaymentInstruction,
        defaultSiteSettings.paymentSettings.manualPaymentInstruction,
      ),
      codEnabled: booleanValue(
        objectValue(record.paymentSettings).codEnabled,
        defaultSiteSettings.paymentSettings.codEnabled,
      ),
      bkashEnabled: booleanValue(
        objectValue(record.paymentSettings).bkashEnabled,
        defaultSiteSettings.paymentSettings.bkashEnabled,
      ),
      nagadEnabled: booleanValue(
        objectValue(record.paymentSettings).nagadEnabled,
        defaultSiteSettings.paymentSettings.nagadEnabled,
      ),
    },
    homepageContent: {
      ...defaultSiteSettings.homepageContent,
      ...objectValue(record.homepageContent),
      heroTitle: localizedValue(
        objectValue(record.homepageContent).heroTitle,
        defaultSiteSettings.homepageContent.heroTitle,
      ),
      heroSubtitle: localizedValue(
        objectValue(record.homepageContent).heroSubtitle,
        defaultSiteSettings.homepageContent.heroSubtitle,
      ),
      primaryCta: localizedValue(
        objectValue(record.homepageContent).primaryCta,
        defaultSiteSettings.homepageContent.primaryCta,
      ),
      secondaryCta: localizedValue(
        objectValue(record.homepageContent).secondaryCta,
        defaultSiteSettings.homepageContent.secondaryCta,
      ),
    },
    seo: {
      ...defaultSiteSettings.seo,
      ...objectValue(record.seo),
    },
    createdAt: serializeTimestamp(record.createdAt),
    updatedAt: serializeTimestamp(record.updatedAt),
  };
}

function objectValue(value: unknown) {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function localizedValue(value: unknown, fallback: SiteSettings["tagline"]) {
  const record = objectValue(value);

  return {
    en: stringValue(record.en, fallback.en),
    bn: stringValue(record.bn, fallback.bn),
  };
}

function stringValue(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function booleanValue(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function serializeTimestamp(value: unknown) {
  if (isFirestoreTimestamp(value)) {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return typeof value === "string" ? value : null;
}

function isFirestoreTimestamp(value: unknown): value is FirebaseTimestampLike {
  return (
    typeof value === "object" &&
    value !== null &&
    "toDate" in value &&
    typeof (value as FirebaseTimestampLike).toDate === "function"
  );
}
