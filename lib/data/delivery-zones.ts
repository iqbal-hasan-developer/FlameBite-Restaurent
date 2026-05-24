import type { DeliveryZone } from "@/types/order";

export const deliveryZones: DeliveryZone[] = [
  {
    id: "dhaka",
    name: { en: "Dhaka City", bn: "ঢাকা সিটি" },
    charge: 60,
    estimatedDeliveryTime: { en: "35-50 min", bn: "৩৫-৫০ মিনিট" },
  },
  {
    id: "chattogram",
    name: { en: "Chattogram City", bn: "চট্টগ্রাম সিটি" },
    charge: 70,
    estimatedDeliveryTime: { en: "40-55 min", bn: "৪০-৫৫ মিনিট" },
  },
  {
    id: "sylhet",
    name: { en: "Sylhet City", bn: "সিলেট সিটি" },
    charge: 80,
    estimatedDeliveryTime: { en: "45-60 min", bn: "৪৫-৬০ মিনিট" },
  },
  {
    id: "gazipur",
    name: { en: "Gazipur", bn: "গাজীপুর" },
    charge: 90,
    estimatedDeliveryTime: { en: "50-70 min", bn: "৫০-৭০ মিনিট" },
  },
  {
    id: "narayanganj",
    name: { en: "Narayanganj", bn: "নারায়ণগঞ্জ" },
    charge: 90,
    estimatedDeliveryTime: { en: "50-70 min", bn: "৫০-৭০ মিনিট" },
  },
  {
    id: "custom",
    name: { en: "Outside City / Custom Zone", bn: "সিটির বাইরে / কাস্টম জোন" },
    charge: 120,
    estimatedDeliveryTime: { en: "70-100 min", bn: "৭০-১০০ মিনিট" },
  },
];
