import type { LocalizedText } from "@/types/order";

export type HomepageSectionContent = {
  eyebrow: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  isActive: boolean;
};

export type HomepageContent = {
  hero: {
    badge: LocalizedText;
    title: LocalizedText;
    subtitle: LocalizedText;
    primaryCta: LocalizedText;
    secondaryCta: LocalizedText;
    imageUrl: string;
    dealLabel: LocalizedText;
    dealPrice: number;
    deliveryBadge: LocalizedText;
    featuredProductTitle: LocalizedText;
    featuredProductSubtitle: LocalizedText;
    isActive: boolean;
  };
  sections: {
    featuredFoods: HomepageSectionContent;
    comboDeals: HomepageSectionContent;
    categories: HomepageSectionContent;
    whyChooseUs: HomepageSectionContent;
    deliveryCta: HomepageSectionContent & {
      whatsappButton: LocalizedText;
      messengerButton: LocalizedText;
    };
    reviews: HomepageSectionContent;
    openingHours: HomepageSectionContent;
  };
  featureCards: HomepageFeatureCard[];
  deliveryHighlights: HomepageHighlight[];
  reviews: HomepageReview[];
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type HomepageFeatureCard = {
  id: string;
  icon: string;
  title: LocalizedText;
  description: LocalizedText;
  isActive: boolean;
  sortOrder: number;
};

export type HomepageHighlight = HomepageFeatureCard;

export type HomepageReview = {
  id: string;
  name: string;
  area: string;
  rating: number;
  review: LocalizedText;
  label: LocalizedText;
  isActive: boolean;
  sortOrder: number;
};

export type AdminHomepageContentResult =
  | {
      success: true;
      content: HomepageContent;
    }
  | {
      success: false;
      error: string;
    };

export type AdminHomepageContentUpdateResult = AdminHomepageContentResult;
