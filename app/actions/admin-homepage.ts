"use server";

import "server-only";

/**
 * Admin homepage content actions.
 * Manages settings/homepage only; public rendering merges this document with
 * local fallback content so partial edits never break the homepage.
 */
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { defaultHomepageContent } from "@/lib/homepage/default-homepage-content";
import { mergeHomepageContent } from "@/lib/homepage/get-homepage-content";
import type {
  AdminHomepageContentResult,
  AdminHomepageContentUpdateResult,
  HomepageContent,
} from "@/types/homepage";
import type { LocalizedText } from "@/types/order";

type AdminAuthResult =
  | {
      success: true;
    }
  | {
      success: false;
      error: string;
    };

export async function getAdminHomepageContent(
  idToken: string,
): Promise<AdminHomepageContentResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  try {
    const snapshot = await adminDb.collection("settings").doc("homepage").get();

    return {
      success: true,
      content: snapshot.exists
        ? mergeHomepageContent(snapshot.data())
        : defaultHomepageContent,
    };
  } catch (error) {
    console.error("admin homepage load failed", error);

    return {
      success: false,
      error: "Homepage content could not be loaded. Please try again.",
    };
  }
}

export async function updateAdminHomepageContent(
  idToken: string,
  input: HomepageContent,
): Promise<AdminHomepageContentUpdateResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  const validationError = validateHomepageContent(input);

  if (validationError) {
    return { success: false, error: validationError };
  }

  try {
    const ref = adminDb.collection("settings").doc("homepage");
    const snapshot = await ref.get();

    await ref.set(
      {
        ...sanitizeHomepageContent(input),
        createdAt: snapshot.exists
          ? snapshot.data()?.createdAt ?? FieldValue.serverTimestamp()
          : FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );

    const updated = await ref.get();

    return {
      success: true,
      content: mergeHomepageContent(updated.data()),
    };
  } catch (error) {
    console.error("admin homepage update failed", error);

    return {
      success: false,
      error: "Homepage content could not be saved. Please try again.",
    };
  }
}

async function authenticateAdmin(idToken: string): Promise<AdminAuthResult> {
  // Homepage edits are server-authorized so public marketing content cannot be
  // changed by a browser client without admin credentials.
  if (!idToken.trim()) {
    return { success: false, error: "Admin login is required." };
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const email = decodedToken.email?.toLowerCase() ?? "";

    if (!email || !getAdminEmailAllowlist().includes(email)) {
      return {
        success: false,
        error: "This email is not authorized for admin access.",
      };
    }

    return { success: true };
  } catch (error) {
    console.error("admin homepage token verification failed", error);

    return {
      success: false,
      error: "Admin session could not be verified. Please log in again.",
    };
  }
}

function validateHomepageContent(input: HomepageContent) {
  if (!input.hero.title.en.trim() || !input.hero.title.bn.trim()) {
    return "Hero title in English and Bangla is required.";
  }

  if (input.hero.dealPrice < 0 || !Number.isFinite(input.hero.dealPrice)) {
    return "Hero deal price must be a valid number.";
  }

  for (const review of input.reviews) {
    if (!Number.isFinite(review.rating) || review.rating < 1 || review.rating > 5) {
      return "Review ratings must be between 1 and 5.";
    }
  }

  return null;
}

function sanitizeHomepageContent(input: HomepageContent): HomepageContent {
  return {
    hero: {
      ...input.hero,
      badge: trimLocalized(input.hero.badge),
      title: trimLocalized(input.hero.title),
      subtitle: trimLocalized(input.hero.subtitle),
      primaryCta: trimLocalized(input.hero.primaryCta),
      secondaryCta: trimLocalized(input.hero.secondaryCta),
      imageUrl: input.hero.imageUrl.trim(),
      dealLabel: trimLocalized(input.hero.dealLabel),
      dealPrice: Number(input.hero.dealPrice) || 0,
      deliveryBadge: trimLocalized(input.hero.deliveryBadge),
      featuredProductTitle: trimLocalized(input.hero.featuredProductTitle),
      featuredProductSubtitle: trimLocalized(input.hero.featuredProductSubtitle),
      isActive: Boolean(input.hero.isActive),
    },
    sections: {
      featuredFoods: sanitizeSection(input.sections.featuredFoods),
      comboDeals: sanitizeSection(input.sections.comboDeals),
      categories: sanitizeSection(input.sections.categories),
      whyChooseUs: sanitizeSection(input.sections.whyChooseUs),
      deliveryCta: {
        ...sanitizeSection(input.sections.deliveryCta),
        whatsappButton: trimLocalized(input.sections.deliveryCta.whatsappButton),
        messengerButton: trimLocalized(input.sections.deliveryCta.messengerButton),
      },
      reviews: sanitizeSection(input.sections.reviews),
      openingHours: sanitizeSection(input.sections.openingHours),
    },
    featureCards: input.featureCards.map((card) => ({
      ...card,
      id: card.id.trim() || slugify(card.title.en) || "feature-card",
      icon: card.icon.trim(),
      title: trimLocalized(card.title),
      description: trimLocalized(card.description),
      sortOrder: Number(card.sortOrder) || 0,
      isActive: Boolean(card.isActive),
    })),
    deliveryHighlights: input.deliveryHighlights.map((item) => ({
      ...item,
      id: item.id.trim() || slugify(item.title.en) || "delivery-highlight",
      icon: item.icon.trim(),
      title: trimLocalized(item.title),
      description: trimLocalized(item.description),
      sortOrder: Number(item.sortOrder) || 0,
      isActive: Boolean(item.isActive),
    })),
    reviews: input.reviews.map((review) => ({
      ...review,
      id: review.id.trim() || slugify(review.name) || "review",
      name: review.name.trim(),
      area: review.area.trim(),
      rating: Number(review.rating) || 5,
      review: trimLocalized(review.review),
      label: trimLocalized(review.label),
      sortOrder: Number(review.sortOrder) || 0,
      isActive: Boolean(review.isActive),
    })),
  };
}

function sanitizeSection<T extends { eyebrow: LocalizedText; title: LocalizedText; subtitle: LocalizedText; isActive: boolean }>(
  section: T,
) {
  return {
    ...section,
    eyebrow: trimLocalized(section.eyebrow),
    title: trimLocalized(section.title),
    subtitle: trimLocalized(section.subtitle),
    isActive: Boolean(section.isActive),
  };
}

function trimLocalized(value: LocalizedText): LocalizedText {
  return {
    en: value.en.trim(),
    bn: value.bn.trim(),
  };
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getAdminEmailAllowlist() {
  return (process.env.ADMIN_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}
