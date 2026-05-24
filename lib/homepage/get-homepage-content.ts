import "server-only";

/**
 * Homepage content loader.
 * Firestore can store partial marketing edits; this module deep-merges those
 * edits with defaults so every public section always has safe EN/BN content.
 */
import { defaultHomepageContent } from "@/lib/homepage/default-homepage-content";
import type {
  HomepageContent,
  HomepageFeatureCard,
  HomepageHighlight,
  HomepageReview,
  HomepageSectionContent,
} from "@/types/homepage";
import type { LocalizedText } from "@/types/order";

type FirebaseTimestampLike = {
  toDate: () => Date;
};

export async function getHomepageContent(): Promise<HomepageContent> {
  try {
    const { adminDb } = await import("@/lib/firebase/admin");
    const snapshot = await adminDb.collection("settings").doc("homepage").get();

    if (!snapshot.exists) {
      return defaultHomepageContent;
    }

    return mergeHomepageContent(snapshot.data());
  } catch (error) {
    console.error("homepage content load failed", error);

    return defaultHomepageContent;
  }
}

export function mergeHomepageContent(data: unknown): HomepageContent {
  if (!data || typeof data !== "object") {
    return defaultHomepageContent;
  }

  const record = data as Record<string, unknown>;
  const hero = objectValue(record.hero);
  const sections = objectValue(record.sections);

  return {
    hero: {
      ...defaultHomepageContent.hero,
      ...hero,
      badge: localizedValue(hero.badge, defaultHomepageContent.hero.badge),
      title: localizedValue(hero.title, defaultHomepageContent.hero.title),
      subtitle: localizedValue(hero.subtitle, defaultHomepageContent.hero.subtitle),
      primaryCta: localizedValue(hero.primaryCta, defaultHomepageContent.hero.primaryCta),
      secondaryCta: localizedValue(hero.secondaryCta, defaultHomepageContent.hero.secondaryCta),
      dealLabel: localizedValue(hero.dealLabel, defaultHomepageContent.hero.dealLabel),
      deliveryBadge: localizedValue(hero.deliveryBadge, defaultHomepageContent.hero.deliveryBadge),
      featuredProductTitle: localizedValue(
        hero.featuredProductTitle,
        defaultHomepageContent.hero.featuredProductTitle,
      ),
      featuredProductSubtitle: localizedValue(
        hero.featuredProductSubtitle,
        defaultHomepageContent.hero.featuredProductSubtitle,
      ),
      imageUrl: stringValue(hero.imageUrl, defaultHomepageContent.hero.imageUrl),
      dealPrice: numberValue(hero.dealPrice, defaultHomepageContent.hero.dealPrice),
      isActive: booleanValue(hero.isActive, defaultHomepageContent.hero.isActive),
    },
    sections: {
      featuredFoods: mergeSection(
        sections.featuredFoods,
        defaultHomepageContent.sections.featuredFoods,
      ),
      comboDeals: mergeSection(
        sections.comboDeals,
        defaultHomepageContent.sections.comboDeals,
      ),
      categories: mergeSection(
        sections.categories,
        defaultHomepageContent.sections.categories,
      ),
      whyChooseUs: mergeSection(
        sections.whyChooseUs,
        defaultHomepageContent.sections.whyChooseUs,
      ),
      deliveryCta: {
        ...mergeSection(
          sections.deliveryCta,
          defaultHomepageContent.sections.deliveryCta,
        ),
        whatsappButton: localizedValue(
          objectValue(sections.deliveryCta).whatsappButton,
          defaultHomepageContent.sections.deliveryCta.whatsappButton,
        ),
        messengerButton: localizedValue(
          objectValue(sections.deliveryCta).messengerButton,
          defaultHomepageContent.sections.deliveryCta.messengerButton,
        ),
      },
      reviews: mergeSection(
        sections.reviews,
        defaultHomepageContent.sections.reviews,
      ),
      openingHours: mergeSection(
        sections.openingHours,
        defaultHomepageContent.sections.openingHours,
      ),
    },
    featureCards: arrayValue(record.featureCards, defaultHomepageContent.featureCards).map(
      (item, index) => mergeFeatureCard(item, defaultHomepageContent.featureCards[index]),
    ),
    deliveryHighlights: arrayValue(
      record.deliveryHighlights,
      defaultHomepageContent.deliveryHighlights,
    ).map((item, index) =>
      mergeFeatureCard(item, defaultHomepageContent.deliveryHighlights[index]),
    ),
    reviews: arrayValue(record.reviews, defaultHomepageContent.reviews).map(
      (item, index) => mergeReview(item, defaultHomepageContent.reviews[index]),
    ),
    createdAt: serializeTimestamp(record.createdAt),
    updatedAt: serializeTimestamp(record.updatedAt),
  };
}

function mergeSection(
  value: unknown,
  fallback: HomepageSectionContent,
): HomepageSectionContent {
  const record = objectValue(value);

  return {
    eyebrow: localizedValue(record.eyebrow, fallback.eyebrow),
    title: localizedValue(record.title, fallback.title),
    subtitle: localizedValue(record.subtitle, fallback.subtitle),
    isActive: booleanValue(record.isActive, fallback.isActive),
  };
}

function mergeFeatureCard(
  value: unknown,
  fallback?: HomepageFeatureCard | HomepageHighlight,
): HomepageFeatureCard {
  const safeFallback =
    fallback ??
    ({
      id: "feature-card",
      icon: "⭐",
      title: { en: "", bn: "" },
      description: { en: "", bn: "" },
      isActive: true,
      sortOrder: 100,
    } satisfies HomepageFeatureCard);
  const record = objectValue(value);

  return {
    id: stringValue(record.id, safeFallback.id),
    icon: stringValue(record.icon, safeFallback.icon),
    title: localizedValue(record.title, safeFallback.title),
    description: localizedValue(record.description, safeFallback.description),
    isActive: booleanValue(record.isActive, safeFallback.isActive),
    sortOrder: numberValue(record.sortOrder, safeFallback.sortOrder),
  };
}

function mergeReview(value: unknown, fallback?: HomepageReview): HomepageReview {
  const safeFallback =
    fallback ??
    ({
      id: "review",
      name: "",
      area: "",
      rating: 5,
      review: { en: "", bn: "" },
      label: { en: "Verified customer", bn: "ভেরিফাইড কাস্টমার" },
      isActive: true,
      sortOrder: 100,
    } satisfies HomepageReview);
  const record = objectValue(value);

  return {
    id: stringValue(record.id, safeFallback.id),
    name: stringValue(record.name, safeFallback.name),
    area: stringValue(record.area, safeFallback.area),
    rating: numberValue(record.rating, safeFallback.rating),
    review: localizedValue(record.review, safeFallback.review),
    label: localizedValue(record.label, safeFallback.label),
    isActive: booleanValue(record.isActive, safeFallback.isActive),
    sortOrder: numberValue(record.sortOrder, safeFallback.sortOrder),
  };
}

function arrayValue<T>(value: unknown, fallback: T[]): unknown[] {
  return Array.isArray(value) && value.length ? value : fallback;
}

function objectValue(value: unknown) {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function localizedValue(value: unknown, fallback: LocalizedText): LocalizedText {
  const record = objectValue(value);

  return {
    en: stringValue(record.en, fallback.en),
    bn: stringValue(record.bn, fallback.bn || fallback.en),
  };
}

function stringValue(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function numberValue(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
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
