import type { SiteSettings } from "@/types/settings";

/**
 * Default restaurant settings for first install and Firestore fallback.
 * Admin Settings can override these values without requiring code changes.
 */
export const defaultSiteSettings: SiteSettings = {
  restaurantName: "FlameBite BD",
  tagline: {
    en: "Fresh burgers, biryani, pizza, fried chicken, drinks & desserts.",
    bn: "ফ্রেশ বার্গার, বিরিয়ানি, পিজা, ফ্রাইড চিকেন, ড্রিংকস ও ডেজার্ট।",
  },
  description: {
    en: "Fresh burgers, biryani, pizza, fried chicken, drinks and desserts delivered hot across your zone.",
    bn: "ফ্রেশ বার্গার, বিরিয়ানি, পিজা, ফ্রাইড চিকেন, ড্রিংকস ও ডেজার্ট আপনার জোনে গরম গরম ডেলিভারি।",
  },
  logoUrl: "",
  iconUrl: "",
  phone: "01XXXXXXXXX",
  whatsapp: "8801700000000",
  email: "hello@flamebitebd.com",
  address: {
    en: "Dhaka, Bangladesh",
    bn: "ঢাকা, বাংলাদেশ",
  },
  businessHours: {
    openingTime: "10:00 AM",
    closingTime: "11:30 PM",
    closedDay: "Custom schedule",
    isOpen: true,
    temporaryClosedMessage: {
      en: "We are temporarily closed. Please check back soon.",
      bn: "আমরা সাময়িকভাবে বন্ধ আছি। কিছুক্ষণ পর আবার চেষ্টা করুন।",
    },
  },
  socialLinks: {
    facebook: "https://facebook.com/flamebitebd",
    instagram: "https://instagram.com/flamebitebd",
    tiktok: "https://www.tiktok.com/@flamebitebd",
    youtube: "",
  },
  paymentSettings: {
    codEnabled: true,
    bkashEnabled: true,
    nagadEnabled: true,
    bkashNumber: "01XXXXXXXXX",
    nagadNumber: "01XXXXXXXXX",
    manualPaymentInstruction: {
      en: "Send money to this number and enter your transaction ID. This is demo content and can be customized per restaurant.",
      bn: "এই নম্বরে টাকা পাঠিয়ে ট্রানজ্যাকশন আইডি লিখুন। এটি ডেমো কন্টেন্ট, রেস্টুরেন্ট অনুযায়ী বদলানো যাবে।",
    },
  },
  homepageContent: {
    heroTitle: {
      en: "Fresh Burgers, Biryani & Pizza Delivered Fast",
      bn: "ফ্রেশ বার্গার, বিরিয়ানি ও পিজা দ্রুত ডেলিভারি",
    },
    heroSubtitle: {
      en: "Order premium fast-food favorites, crispy fried chicken, chilled drinks, and desserts from one vibrant local restaurant.",
      bn: "একটি প্রাণবন্ত লোকাল রেস্টুরেন্ট থেকে প্রিমিয়াম ফাস্ট ফুড, ক্রিসপি চিকেন, ঠান্ডা ড্রিংকস ও ডেজার্ট অর্ডার করুন।",
    },
    primaryCta: {
      en: "Order Now",
      bn: "অর্ডার করুন",
    },
    secondaryCta: {
      en: "View Menu",
      bn: "মেনু দেখুন",
    },
  },
  seo: {
    siteTitle: "FlameBite BD",
    siteDescription:
      "FlameBite BD serves burgers, pizza, biryani, fried chicken, drinks, and desserts with fast delivery in Bangladesh.",
    keywords:
      "restaurant ordering Bangladesh, burgers, pizza, biryani, fried chicken, FlameBite BD",
  },
};
