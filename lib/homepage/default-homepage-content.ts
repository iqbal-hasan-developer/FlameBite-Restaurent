import type { HomepageContent } from "@/types/homepage";

/**
 * Local homepage fallback content.
 * Used for first install, missing settings/homepage, and partial document
 * recovery so the template never renders empty marketing sections.
 */
export const defaultHomepageContent: HomepageContent = {
  hero: {
    badge: { en: "FlameBite BD", bn: "FlameBite BD" },
    title: {
      en: "Fresh Burgers, Biryani & Pizza Delivered Fast",
      bn: "ফ্রেশ বার্গার, বিরিয়ানি ও পিজা দ্রুত ডেলিভারি",
    },
    subtitle: {
      en: "Order premium fast-food favorites, crispy fried chicken, chilled drinks, and desserts from one vibrant local restaurant.",
      bn: "একটি প্রাণবন্ত লোকাল রেস্টুরেন্ট থেকে প্রিমিয়াম ফাস্ট ফুড, ক্রিসপি চিকেন, ঠান্ডা ড্রিংকস ও ডেজার্ট অর্ডার করুন।",
    },
    primaryCta: { en: "Order Now", bn: "অর্ডার করুন" },
    secondaryCta: { en: "View Menu", bn: "মেনু দেখুন" },
    imageUrl: "",
    dealLabel: { en: "Today special", bn: "আজকের স্পেশাল" },
    dealPrice: 399,
    deliveryBadge: { en: "Fast zone delivery", bn: "দ্রুত জোন ডেলিভারি" },
    featuredProductTitle: {
      en: "Smash Burger Combo",
      bn: "স্ম্যাশ বার্গার কম্বো",
    },
    featuredProductSubtitle: {
      en: "Hot meals, fresh prep, COD available",
      bn: "গরম খাবার, ফ্রেশ প্রেপ, COD আছে",
    },
    isActive: true,
  },
  sections: {
    featuredFoods: {
      eyebrow: { en: "Featured Foods", bn: "ফিচার্ড ফুড" },
      title: {
        en: "Best-selling items ready for any menu",
        bn: "যেকোনো মেনুর জন্য বেস্ট-সেলার আইটেম",
      },
      subtitle: {
        en: "Customer favorites from our kitchen, ready for quick delivery across your zone.",
        bn: "আমাদের কিচেনের কাস্টমার ফেভারিট আইটেম, আপনার জোনে দ্রুত ডেলিভারির জন্য প্রস্তুত।",
      },
      isActive: true,
    },
    comboDeals: {
      eyebrow: { en: "Combo Offers", bn: "কম্বো অফার" },
      title: {
        en: "Premium deals that push quick decisions",
        bn: "দ্রুত সিদ্ধান্তের জন্য প্রিমিয়াম ডিল",
      },
      subtitle: {
        en: "Grab value-packed meals for lunch, late-night cravings, and family hangouts.",
        bn: "লাঞ্চ, লেট-নাইট ক্রেভিংস, আর ফ্যামিলি হ্যাংআউটের জন্য ভ্যালু-প্যাকড মিল।",
      },
      isActive: true,
    },
    categories: {
      eyebrow: { en: "Categories", bn: "ক্যাটাগরি" },
      title: { en: "Browse by craving", bn: "পছন্দ অনুযায়ী ব্রাউজ করুন" },
      subtitle: {
        en: "Jump straight to burgers, pizza, biryani, chicken, drinks, or dessert.",
        bn: "বার্গার, পিজা, বিরিয়ানি, চিকেন, ড্রিংকস বা ডেজার্টে দ্রুত যান।",
      },
      isActive: true,
    },
    whyChooseUs: {
      eyebrow: { en: "Why Choose Us", bn: "কেন বেছে নেবেন" },
      title: {
        en: "Built around the way Bangladesh orders food",
        bn: "বাংলাদেশে খাবার অর্ডারের অভ্যাস মাথায় রেখে তৈরি",
      },
      subtitle: {
        en: "Fast delivery, fresh prep, easy ordering, and familiar payment choices for local customers.",
        bn: "দ্রুত ডেলিভারি, ফ্রেশ প্রেপ, সহজ অর্ডারিং, আর লোকাল কাস্টমারের পরিচিত পেমেন্ট অপশন।",
      },
      isActive: true,
    },
    deliveryCta: {
      eyebrow: { en: "Delivery CTA", bn: "ডেলিভারি CTA" },
      title: {
        en: "Get your food delivered anywhere in your zone",
        bn: "আপনার জোনের যেকোনো জায়গায় খাবার ডেলিভারি নিন",
      },
      subtitle: {
        en: "Hungry now? Order FlameBite favorites and get fresh food delivered while it is still hot.",
        bn: "এখনই ক্ষুধা লাগলে FlameBite ফেভারিট অর্ডার করুন, গরম থাকতেই ডেলিভারি নিন।",
      },
      whatsappButton: { en: "WhatsApp Order", bn: "WhatsApp অর্ডার" },
      messengerButton: { en: "Messenger", bn: "Messenger" },
      isActive: true,
    },
    reviews: {
      eyebrow: { en: "Reviews", bn: "রিভিউ" },
      title: {
        en: "Customer trust, styled for conversion",
        bn: "কনভারশনের জন্য সাজানো কাস্টমার ট্রাস্ট",
      },
      subtitle: {
        en: "Realistic local reviews that help customers feel confident before ordering.",
        bn: "অর্ডারের আগে কাস্টমারের আস্থা বাড়ানোর জন্য লোকাল রিভিউ।",
      },
      isActive: true,
    },
    openingHours: {
      eyebrow: { en: "Opening Hours", bn: "ওপেনিং আওয়ার" },
      title: {
        en: "Open status that customers can read quickly",
        bn: "কাস্টমারের জন্য দ্রুত বোঝার মতো ওপেন স্ট্যাটাস",
      },
      subtitle: {
        en: "Plan lunch, dinner, or late-night cravings around our weekly opening hours.",
        bn: "লাঞ্চ, ডিনার, বা লেট-নাইট ক্রেভিংসের আগে আমাদের ওপেনিং আওয়ার দেখে নিন।",
      },
      isActive: true,
    },
  },
  featureCards: [
    {
      id: "fresh-ingredients",
      icon: "fresh",
      title: { en: "Fresh Ingredients", bn: "ফ্রেশ ইনগ্রেডিয়েন্ট" },
      description: {
        en: "Prepared daily with fresh buns, sauces, rice, chicken, and toppings.",
        bn: "ফ্রেশ বান, সস, চাল, চিকেন, আর টপিংস দিয়ে প্রতিদিন প্রস্তুত।",
      },
      isActive: true,
      sortOrder: 10,
    },
    {
      id: "fast-delivery",
      icon: "delivery",
      title: { en: "Fast Delivery", bn: "দ্রুত ডেলিভারি" },
      description: {
        en: "Zone-based delivery keeps hot meals moving quickly to your door.",
        bn: "জোন-বেসড ডেলিভারি গরম খাবার দ্রুত আপনার দরজায় পৌঁছে দেয়।",
      },
      isActive: true,
      sortOrder: 20,
    },
    {
      id: "easy-ordering",
      icon: "order",
      title: { en: "Easy Ordering", bn: "সহজ অর্ডারিং" },
      description: {
        en: "Browse, customize, and confirm your order in just a few taps.",
        bn: "কয়েক ট্যাপেই ব্রাউজ, কাস্টমাইজ, আর অর্ডার কনফার্ম করুন।",
      },
      isActive: true,
      sortOrder: 30,
    },
    {
      id: "flexible-payments",
      icon: "payment",
      title: { en: "Flexible Payments", bn: "ফ্লেক্সিবল পেমেন্ট" },
      description: {
        en: "Cash on delivery now, with bKash and Nagad manual options ready.",
        bn: "এখন ক্যাশ অন ডেলিভারি, সাথে bKash ও Nagad ম্যানুয়াল অপশন।",
      },
      isActive: true,
      sortOrder: 40,
    },
  ],
  deliveryHighlights: [
    {
      id: "zone-delivery",
      icon: "📍",
      title: { en: "Clear zones", bn: "পরিষ্কার জোন" },
      description: {
        en: "Serving Dhaka demo zones with clear delivery charge previews.",
        bn: "ঢাকা ডেমো জোনে পরিষ্কার ডেলিভারি চার্জ প্রিভিউ।",
      },
      isActive: true,
      sortOrder: 10,
    },
    {
      id: "rush-orders",
      icon: "⚡",
      title: { en: "Fast cravings", bn: "দ্রুত ক্রেভিংস" },
      description: {
        en: "Perfect for lunch rush, late-night cravings, and weekend family deals.",
        bn: "লাঞ্চ রাশ, লেট-নাইট ক্রেভিংস, আর উইকেন্ড ফ্যামিলি ডিলের জন্য পারফেক্ট।",
      },
      isActive: true,
      sortOrder: 20,
    },
    {
      id: "support",
      icon: "💬",
      title: { en: "Easy support", bn: "সহজ সাপোর্ট" },
      description: {
        en: "Order online or ask for help through WhatsApp and Messenger.",
        bn: "অনলাইনে অর্ডার করুন অথবা WhatsApp ও Messenger-এ সহায়তা নিন।",
      },
      isActive: true,
      sortOrder: 30,
    },
  ],
  reviews: [
    {
      id: "tanvir-ahmed",
      name: "Tanvir Ahmed",
      area: "Dhanmondi",
      rating: 5,
      review: {
        en: "The burger arrived hot, the fries stayed crispy, and ordering was super easy.",
        bn: "বার্গারটা গরম এসেছে, ফ্রাই ক্রিসপি ছিল, আর অর্ডার করা খুব সহজ।",
      },
      label: { en: "Verified customer", bn: "ভেরিফাইড কাস্টমার" },
      isActive: true,
      sortOrder: 10,
    },
    {
      id: "nusrat-jahan",
      name: "Nusrat Jahan",
      area: "Banani",
      rating: 4.9,
      review: {
        en: "Loved the biryani combo. Clear pricing, quick confirmation, and smooth checkout.",
        bn: "বিরিয়ানি কম্বো দারুণ ছিল। দাম পরিষ্কার, কনফার্মেশনও দ্রুত।",
      },
      label: { en: "Verified customer", bn: "ভেরিফাইড কাস্টমার" },
      isActive: true,
      sortOrder: 20,
    },
    {
      id: "sajid-rahman",
      name: "Sajid Rahman",
      area: "Mirpur",
      rating: 4.8,
      review: {
        en: "FlameBite feels premium on mobile. Pizza and chicken both tasted fresh.",
        bn: "মোবাইলে FlameBite খুব প্রিমিয়াম লাগে। পিজা আর চিকেন দুটোই ফ্রেশ।",
      },
      label: { en: "Verified customer", bn: "ভেরিফাইড কাস্টমার" },
      isActive: true,
      sortOrder: 30,
    },
  ],
};
