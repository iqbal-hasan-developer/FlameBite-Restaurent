"use server";

import "server-only";

/**
 * Admin restaurant settings actions.
 * Writes the single settings/site document and keeps default fallback fields
 * available when Firestore data is missing or partial.
 */
import { FieldValue } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebase/admin";
import { defaultSiteSettings } from "@/lib/settings/default-site-settings";
import { mergeSiteSettings } from "@/lib/settings/get-site-settings";
import type {
  AdminSiteSettingsResult,
  AdminSiteSettingsUpdateResult,
  SiteSettings,
} from "@/types/settings";

type AdminAuthResult =
  | {
      success: true;
      email: string;
    }
  | {
      success: false;
      error: string;
    };

export async function getAdminSiteSettings(
  idToken: string,
): Promise<AdminSiteSettingsResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  try {
    const snapshot = await adminDb.collection("settings").doc("site").get();

    return {
      success: true,
      settings: snapshot.exists
        ? mergeSiteSettings(snapshot.data())
        : defaultSiteSettings,
    };
  } catch (error) {
    console.error("admin settings load failed", error);

    return {
      success: false,
      error: "Settings could not be loaded. Please try again.",
    };
  }
}

export async function updateAdminSiteSettings(
  idToken: string,
  input: SiteSettings,
): Promise<AdminSiteSettingsUpdateResult> {
  const admin = await authenticateAdmin(idToken);

  if (!admin.success) {
    return { success: false, error: admin.error };
  }

  const validationError = validateSettings(input);

  if (validationError) {
    return { success: false, error: validationError };
  }

  try {
    const ref = adminDb.collection("settings").doc("site");
    const snapshot = await ref.get();
    const payload = sanitizeSettings(input);

    await ref.set(
      {
        ...payload,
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
      settings: mergeSiteSettings(updated.data()),
    };
  } catch (error) {
    console.error("admin settings update failed", error);

    return {
      success: false,
      error: "Settings could not be saved. Please try again.",
    };
  }
}

async function authenticateAdmin(idToken: string): Promise<AdminAuthResult> {
  // Settings include payment/contact details, so writes require Firebase Auth
  // plus an email in ADMIN_EMAIL_ALLOWLIST.
  if (!idToken.trim()) {
    return { success: false, error: "Admin login is required." };
  }

  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const email = decodedToken.email?.toLowerCase() ?? "";

    if (!email) {
      return {
        success: false,
        error: "Authenticated user does not have an email address.",
      };
    }

    if (!getAdminEmailAllowlist().includes(email)) {
      return {
        success: false,
        error: "This email is not authorized for admin access.",
      };
    }

    return { success: true, email };
  } catch (error) {
    console.error("admin settings token verification failed", error);

    return {
      success: false,
      error: "Admin session could not be verified. Please log in again.",
    };
  }
}

function validateSettings(input: SiteSettings) {
  if (!input.restaurantName.trim()) {
    return "Restaurant name is required.";
  }

  if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return "Enter a valid email address.";
  }

  for (const [label, value] of Object.entries(input.socialLinks)) {
    if (value.trim() && !isValidUrl(value)) {
      return `${label} must be a valid URL.`;
    }
  }

  if (input.logoUrl.trim() && !isValidUrl(input.logoUrl)) {
    return "Logo URL must be a valid URL.";
  }

  if (input.iconUrl.trim() && !isValidUrl(input.iconUrl)) {
    return "Icon URL must be a valid URL.";
  }

  if (input.paymentSettings.bkashEnabled && !input.paymentSettings.bkashNumber.trim()) {
    return "bKash number is required when bKash is enabled.";
  }

  if (input.paymentSettings.nagadEnabled && !input.paymentSettings.nagadNumber.trim()) {
    return "Nagad number is required when Nagad is enabled.";
  }

  if (
    !input.paymentSettings.codEnabled &&
    !input.paymentSettings.bkashEnabled &&
    !input.paymentSettings.nagadEnabled
  ) {
    return "Enable at least one payment method.";
  }

  return null;
}

function sanitizeSettings(input: SiteSettings): SiteSettings {
  return {
    restaurantName: input.restaurantName.trim(),
    tagline: trimLocalized(input.tagline),
    description: trimLocalized(input.description),
    logoUrl: input.logoUrl.trim(),
    iconUrl: input.iconUrl.trim(),
    phone: input.phone.trim(),
    whatsapp: input.whatsapp.trim(),
    email: input.email.trim(),
    address: trimLocalized(input.address),
    businessHours: {
      openingTime: input.businessHours.openingTime.trim(),
      closingTime: input.businessHours.closingTime.trim(),
      closedDay: input.businessHours.closedDay.trim(),
      isOpen: Boolean(input.businessHours.isOpen),
      temporaryClosedMessage: trimLocalized(
        input.businessHours.temporaryClosedMessage,
      ),
    },
    socialLinks: {
      facebook: input.socialLinks.facebook.trim(),
      instagram: input.socialLinks.instagram.trim(),
      tiktok: input.socialLinks.tiktok.trim(),
      youtube: input.socialLinks.youtube.trim(),
    },
    paymentSettings: {
      codEnabled: Boolean(input.paymentSettings.codEnabled),
      bkashEnabled: Boolean(input.paymentSettings.bkashEnabled),
      nagadEnabled: Boolean(input.paymentSettings.nagadEnabled),
      bkashNumber: input.paymentSettings.bkashNumber.trim(),
      nagadNumber: input.paymentSettings.nagadNumber.trim(),
      manualPaymentInstruction: trimLocalized(
        input.paymentSettings.manualPaymentInstruction,
      ),
    },
    homepageContent: {
      heroTitle: trimLocalized(input.homepageContent.heroTitle),
      heroSubtitle: trimLocalized(input.homepageContent.heroSubtitle),
      primaryCta: trimLocalized(input.homepageContent.primaryCta),
      secondaryCta: trimLocalized(input.homepageContent.secondaryCta),
    },
    seo: {
      siteTitle: input.seo.siteTitle.trim(),
      siteDescription: input.seo.siteDescription.trim(),
      keywords: input.seo.keywords.trim(),
    },
  };
}

function trimLocalized(value: SiteSettings["tagline"]) {
  return {
    en: value.en.trim(),
    bn: value.bn.trim(),
  };
}

function isValidUrl(value: string) {
  try {
    const url = new URL(value);

    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function getAdminEmailAllowlist() {
  return (process.env.ADMIN_EMAIL_ALLOWLIST ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}
