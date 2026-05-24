import type { LocalizedText } from "@/types/order";

export type SiteSettings = {
  restaurantName: string;
  tagline: LocalizedText;
  description: LocalizedText;
  logoUrl: string;
  iconUrl: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: LocalizedText;
  businessHours: {
    openingTime: string;
    closingTime: string;
    closedDay: string;
    isOpen: boolean;
    temporaryClosedMessage: LocalizedText;
  };
  socialLinks: {
    facebook: string;
    instagram: string;
    tiktok: string;
    youtube: string;
  };
  paymentSettings: {
    codEnabled: boolean;
    bkashEnabled: boolean;
    nagadEnabled: boolean;
    bkashNumber: string;
    nagadNumber: string;
    manualPaymentInstruction: LocalizedText;
  };
  homepageContent: {
    heroTitle: LocalizedText;
    heroSubtitle: LocalizedText;
    primaryCta: LocalizedText;
    secondaryCta: LocalizedText;
  };
  seo: {
    siteTitle: string;
    siteDescription: string;
    keywords: string;
  };
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type AdminSiteSettingsResult =
  | {
      success: true;
      settings: SiteSettings;
    }
  | {
      success: false;
      error: string;
    };

export type AdminSiteSettingsUpdateResult =
  | {
      success: true;
      settings: SiteSettings;
    }
  | {
      success: false;
      error: string;
    };
