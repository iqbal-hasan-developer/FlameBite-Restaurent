import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cert, getApp, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

loadEnvFile(path.join(projectRoot, ".env.local"));

const projectId = process.env.FIREBASE_PROJECT_ID;
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim()
  .replace(/^['"]|['"]$/g, "")
  .replace(/\\n/g, "\n");

if (!projectId || !clientEmail || !privateKey) {
  throw new Error(
    "Missing Firebase Admin env. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.",
  );
}

const app = getApps().length
  ? getApp()
  : initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    });

const db = getFirestore(app);

const categories = [
  {
    id: "burger",
    name: { en: "Burger", bn: "বার্গার" },
    slug: "burger",
    description: {
      en: "Juicy burgers, crispy chicken burgers, and meal upgrades.",
      bn: "জুসি বার্গার, ক্রিসপি চিকেন বার্গার ও মিল আপগ্রেড।",
    },
    icon: "🍔",
    sortOrder: 10,
    isActive: true,
  },
  {
    id: "pizza",
    name: { en: "Pizza", bn: "পিজা" },
    slug: "pizza",
    description: {
      en: "Cheesy pizzas with premium toppings and dips.",
      bn: "চিজি পিজা, প্রিমিয়াম টপিংস ও ডিপ।",
    },
    icon: "🍕",
    sortOrder: 20,
    isActive: true,
  },
  {
    id: "biryani",
    name: { en: "Biryani", bn: "বিরিয়ানি" },
    slug: "biryani",
    description: {
      en: "Bangladesh-style biryani meals with classic spices.",
      bn: "ক্লাসিক মশলায় বাংলাদেশি স্টাইল বিরিয়ানি মিল।",
    },
    icon: "🍛",
    sortOrder: 30,
    isActive: true,
  },
  {
    id: "fried-chicken",
    name: { en: "Fried Chicken", bn: "ফ্রাইড চিকেন" },
    slug: "fried-chicken",
    description: {
      en: "Crispy fried chicken, strips, dips, and sharing boxes.",
      bn: "ক্রিসপি ফ্রাইড চিকেন, স্ট্রিপস, ডিপ ও শেয়ারিং বক্স।",
    },
    icon: "🍗",
    sortOrder: 40,
    isActive: true,
  },
  {
    id: "drinks",
    name: { en: "Drinks", bn: "ড্রিংকস" },
    slug: "drinks",
    description: {
      en: "Cold drinks, lemonade, coffee, and refreshing add-ons.",
      bn: "ঠান্ডা ড্রিংকস, লেমোনেড, কফি ও রিফ্রেশিং অ্যাডঅন।",
    },
    icon: "🥤",
    sortOrder: 50,
    isActive: true,
  },
  {
    id: "dessert",
    name: { en: "Dessert", bn: "ডেজার্ট" },
    slug: "dessert",
    description: {
      en: "Brownies, donuts, and sweet finishers.",
      bn: "ব্রাউনি, ডোনাট ও সুইট ফিনিশার।",
    },
    icon: "🍩",
    sortOrder: 60,
    isActive: true,
  },
  {
    id: "combo",
    name: { en: "Combos", bn: "কম্বো" },
    slug: "combo",
    description: {
      en: "Value-packed deals for lunch, families, and parties.",
      bn: "লাঞ্চ, ফ্যামিলি ও পার্টির জন্য ভ্যালু-প্যাকড ডিল।",
    },
    icon: "🔥",
    sortOrder: 5,
    isActive: true,
  },
];

const spiceLevels = [
  { id: "mild", label: { en: "Mild", bn: "মাইল্ড" } },
  { id: "medium", label: { en: "Medium", bn: "মিডিয়াম" } },
  { id: "hot", label: { en: "Hot", bn: "ঝাল" } },
];

const noSpice = [{ id: "regular", label: { en: "Regular", bn: "রেগুলার" } }];

const addons = [
  choice("extra-cheese", "Extra cheese", "এক্সট্রা চিজ", 40, ["burger"]),
  choice("beef-patty", "Extra patty", "এক্সট্রা প্যাটি", 120, ["burger"]),
  choice("fries", "Crispy fries", "ক্রিসপি ফ্রাই", 90, ["burger"]),
  choice("extra-mozzarella", "Extra mozzarella", "এক্সট্রা মোজারেলা", 80, ["pizza"]),
  choice("garlic-dip", "Garlic dip", "গার্লিক ডিপ", 35, ["pizza"]),
  choice("chili-flakes", "Chili flakes", "চিলি ফ্লেকস", 20, ["pizza"]),
  choice("egg", "Boiled egg", "সেদ্ধ ডিম", 30, ["biryani"]),
  choice("borhani", "Borhani", "বোরহানি", 80, ["biryani"]),
  choice("extra-rice", "Extra rice", "এক্সট্রা ভাত", 60, ["biryani"]),
  choice("bbq-dip", "BBQ dip", "BBQ ডিপ", 35, ["fried-chicken"]),
  choice("coleslaw", "Coleslaw", "কোলস্লো", 70, ["fried-chicken"]),
  choice("wedges", "Potato wedges", "পটেটো ওয়েজেস", 95, ["fried-chicken"]),
  choice("ice", "Extra ice", "এক্সট্রা আইস", 0, ["drinks"]),
  choice("lemon", "Lemon slice", "লেবু স্লাইস", 10, ["drinks"]),
  choice("chocolate-sauce", "Chocolate sauce", "চকলেট সস", 35, ["dessert"]),
  choice("ice-cream", "Ice cream scoop", "আইসক্রিম স্কুপ", 80, ["dessert"]),
].map((addon, index) => ({
  ...addon,
  isActive: true,
  sortOrder: (index + 1) * 10,
}));

const toppings = [
  choice("onion", "Crispy onion", "ক্রিসপি পেঁয়াজ", 20, [
    "burger",
    "fried-chicken",
    "pizza",
  ]),
  choice("jalapeno", "Jalapeno", "জালাপেনো", 30, [
    "burger",
    "fried-chicken",
    "pizza",
  ]),
  choice("mushroom", "Mushroom", "মাশরুম", 45, [
    "burger",
    "fried-chicken",
    "pizza",
  ]),
].map((topping, index) => ({
  ...topping,
  isActive: true,
  sortOrder: (index + 1) * 10,
}));

const comboOptions = [
  {
    id: "solo",
    name: { en: "Solo item", bn: "সোলো আইটেম" },
    description: { en: "Only the selected item.", bn: "শুধু নির্বাচিত আইটেম।" },
    price: 0,
  },
  {
    id: "meal",
    name: { en: "Meal combo", bn: "মিল কম্বো" },
    description: { en: "Add fries and a soft drink.", bn: "ফ্রাই ও সফট ড্রিংক যোগ করুন।" },
    price: 140,
  },
  {
    id: "family",
    name: { en: "Family upgrade", bn: "ফ্যামিলি আপগ্রেড" },
    description: { en: "Add two sides and two drinks.", bn: "দুইটি সাইড ও দুইটি ড্রিংক যোগ করুন।" },
    price: 260,
  },
];

const comboSeed = [
  combo("burger-duo", "Burger Duo", "বার্গার ডুয়ো", "Two signature burgers with crispy fries and two chilled soft drinks.", "দুইটি সিগনেচার বার্গার, ক্রিসপি ফ্রাই এবং দুইটি ঠান্ডা সফট ড্রিংক।", "https://images.unsplash.com/photo-1610614819513-58e34989848b?auto=format&fit=crop&w=900&q=80", ["2 signature burgers", "1 large crispy fries", "2 soft drinks"], ["২টি সিগনেচার বার্গার", "১টি লার্জ ক্রিসপি ফ্রাই", "২টি সফট ড্রিংক"], 699, 849, "Save 18%", "১৮% সেভ", 4.9, "22 min", "২২ মিনিট", true, true, true, 10),
  combo("family-feast", "Family Feast", "ফ্যামিলি ফিস্ট", "A shareable feast with pizza, fried chicken, rice meal, dessert, and drinks.", "পিজা, ফ্রাইড চিকেন, রাইস মিল, ডেজার্ট ও ড্রিংকসসহ শেয়ার করার মতো ফিস্ট।", "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=900&q=80", ["1 medium pizza", "4 pcs fried chicken", "1 rice meal", "2 desserts and 4 drinks"], ["১টি মিডিয়াম পিজা", "৪ পিস ফ্রাইড চিকেন", "১টি রাইস মিল", "২টি ডেজার্ট ও ৪টি ড্রিংক"], 1499, 1850, "Best Value", "বেস্ট ভ্যালু", 4.9, "32 min", "৩২ মিনিট", true, true, true, 20),
  combo("lunch-rush", "Lunch Rush", "লাঞ্চ রাশ", "A fast lunch combo with rice bowl, chicken side, and chilled drink.", "রাইস বোল, চিকেন সাইড এবং ঠান্ডা ড্রিংকসহ দ্রুত লাঞ্চ কম্বো।", "https://images.unsplash.com/photo-1604909052743-94e838986d24?auto=format&fit=crop&w=900&q=80", ["1 rice bowl", "1 chicken side", "1 chilled drink"], ["১টি রাইস বোল", "১টি চিকেন সাইড", "১টি ঠান্ডা ড্রিংক"], 399, 490, "New Deal", "নতুন ডিল", 4.7, "18 min", "১৮ মিনিট", true, true, true, 30),
  combo("fried-chicken-party-box", "Fried Chicken Party Box", "ফ্রাইড চিকেন পার্টি বক্স", "Crispy chicken pieces, wedges, dips, coleslaw, and drinks for a group.", "গ্রুপের জন্য ক্রিসপি চিকেন, ওয়েজেস, ডিপ, কোলস্লো এবং ড্রিংকস।", "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=80", ["8 pcs fried chicken", "Potato wedges and coleslaw", "3 dips and 4 drinks"], ["৮ পিস ফ্রাইড চিকেন", "পটেটো ওয়েজেস ও কোলস্লো", "৩টি ডিপ ও ৪টি ড্রিংক"], 1299, 1580, "Party Box", "পার্টি বক্স", 4.8, "28 min", "২৮ মিনিট", false, true, true, 40),
  combo("biryani-meal-combo", "Biryani Meal Combo", "বিরিয়ানি মিল কম্বো", "Chicken biryani with borhani, salad, and a sweet dessert finish.", "চিকেন বিরিয়ানি, বোরহানি, সালাদ এবং মিষ্টি ডেজার্টসহ মিল।", "https://images.unsplash.com/photo-1631515242808-497c3fbd3972?auto=format&fit=crop&w=900&q=80", ["1 chicken biryani", "1 borhani", "Salad and dessert"], ["১টি চিকেন বিরিয়ানি", "১টি বোরহানি", "সালাদ ও ডেজার্ট"], 449, 560, "Lunch Hit", "লাঞ্চ হিট", 4.8, "20 min", "২০ মিনিট", true, true, true, 50),
];

const foods = [
  food("burger-smash", "smash-burger", "Smash Burger", "স্ম্যাশ বার্গার", "Double smashed beef, melted cheese, pickles, and house sauce.", "ডাবল স্ম্যাশড বিফ, মেল্টেড চিজ, পিকলস, আর হাউস সস।", "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80", "burger", 399, 480, "Best Seller", "বেস্ট সেলার", 4.9, "18 min", "১৮ মিনিট", true, true, true, spiceLevels, addonsByIds(["extra-cheese", "beef-patty", "fries"]), toppings, comboOptions, 10),
  food("burger-chicken", "crispy-chicken-burger", "Crispy Chicken Burger", "ক্রিসপি চিকেন বার্গার", "Crunchy chicken fillet, creamy mayo, lettuce, and soft bun.", "ক্রাঞ্চি চিকেন ফিলে, ক্রিমি মায়ো, লেটুস, আর সফট বান।", "https://images.unsplash.com/photo-1606755962773-d324e7a7a7f8?auto=format&fit=crop&w=900&q=80", "burger", 329, 390, "Hot", "হট", 4.8, "16 min", "১৬ মিনিট", true, true, true, spiceLevels, addonsByIds(["extra-cheese", "beef-patty", "fries"]), toppings, comboOptions, 20),
  food("pizza-supreme", "supreme-cheese-pizza", "Supreme Cheese Pizza", "সুপ্রিম চিজ পিজা", "Mozzarella, chicken, capsicum, olives, and rich tomato base.", "মোজারেলা, চিকেন, ক্যাপসিকাম, অলিভ, আর রিচ টমেটো বেস।", "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80", "pizza", 649, 760, "Popular", "জনপ্রিয়", 4.8, "24 min", "২৪ মিনিট", true, true, true, spiceLevels, addonsByIds(["extra-mozzarella", "garlic-dip", "chili-flakes"]), toppings, comboOptions, 30),
  food("pizza-bbq", "bbq-chicken-pizza", "BBQ Chicken Pizza", "BBQ চিকেন পিজা", "Smoky BBQ chicken, cheese pull, onion, and sweet-spicy sauce.", "স্মোকি BBQ চিকেন, চিজ পুল, পেঁয়াজ, আর সুইট-স্পাইসি সস।", "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?auto=format&fit=crop&w=900&q=80", "pizza", 699, undefined, "Smoky", "স্মোকি", 4.7, "26 min", "২৬ মিনিট", false, true, true, spiceLevels, addonsByIds(["extra-mozzarella", "garlic-dip", "chili-flakes"]), toppings, comboOptions, 40),
  food("biryani-chicken", "chicken-biryani", "Chicken Biryani", "চিকেন বিরিয়ানি", "Aromatic rice, tender chicken, potato, and classic Bangladeshi spices.", "সুগন্ধি চাল, নরম চিকেন, আলু, আর ক্লাসিক বাংলাদেশি মশলা।", "https://images.unsplash.com/photo-1631515242808-497c3fbd3972?auto=format&fit=crop&w=900&q=80", "biryani", 269, 320, "Local Favorite", "লোকাল ফেভারিট", 4.7, "20 min", "২০ মিনিট", true, true, true, spiceLevels, addonsByIds(["egg", "borhani", "extra-rice"]), [], comboOptions, 50),
  food("biryani-kacchi", "kacchi-biryani", "Kacchi Biryani", "কাচ্চি বিরিয়ানি", "Premium kacchi with tender mutton, basmati rice, and rich aroma.", "নরম মাটন, বাসমতি চাল, আর রিচ অ্যারোমাসহ প্রিমিয়াম কাচ্চি।", "https://images.unsplash.com/photo-1701579231305-d84d8af9a3fd?auto=format&fit=crop&w=900&q=80", "biryani", 449, 520, "Sold Out", "স্টক নেই", 4.9, "28 min", "২৮ মিনিট", true, true, false, spiceLevels, addonsByIds(["egg", "borhani", "extra-rice"]), [], comboOptions, 60),
  food("fried-chicken-4pc", "fried-chicken-4pc", "Fried Chicken 4 pcs", "ফ্রাইড চিকেন ৪ পিস", "Golden crispy chicken with signature spice coating.", "সিগনেচার স্পাইস কোটিংসহ গোল্ডেন ক্রিসপি চিকেন।", "https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=900&q=80", "fried-chicken", 579, 690, "Family Deal", "ফ্যামিলি ডিল", 4.8, "18 min", "১৮ মিনিট", true, true, true, spiceLevels, addonsByIds(["bbq-dip", "coleslaw", "wedges"]), toppings, comboOptions, 70),
  food("fried-chicken-strips", "chicken-strips", "Chicken Strips", "চিকেন স্ট্রিপস", "Boneless strips with spicy dip and crunchy coating.", "স্পাইসি ডিপ আর ক্রাঞ্চি কোটিংসহ বোনলেস স্ট্রিপস।", "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?auto=format&fit=crop&w=900&q=80", "fried-chicken", 349, undefined, "Crispy", "ক্রিসপি", 4.6, "15 min", "১৫ মিনিট", false, false, true, spiceLevels, addonsByIds(["bbq-dip", "coleslaw", "wedges"]), toppings, comboOptions, 80),
  food("drink-lemonade", "mint-lemonade", "Mint Lemonade", "মিন্ট লেমোনেড", "Cold lemon, mint, soda, and a refreshing sweet-tangy finish.", "ঠান্ডা লেবু, মিন্ট, সোডা, আর রিফ্রেশিং সুইট-ট্যাঙ্গি ফিনিশ।", "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=900&q=80", "drinks", 149, undefined, "Chilled", "চিল্ড", 4.6, "8 min", "৮ মিনিট", false, true, true, noSpice, addonsByIds(["ice", "lemon"]), [], [comboOptions[0]], 90),
  food("drink-cold-coffee", "cold-coffee", "Cold Coffee", "কোল্ড কফি", "Creamy chilled coffee with chocolate drizzle.", "চকলেট ড্রিজলসহ ক্রিমি চিল্ড কফি।", "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=80", "drinks", 189, 230, "Creamy", "ক্রিমি", 4.7, "10 min", "১০ মিনিট", false, true, true, noSpice, addonsByIds(["ice", "lemon"]), [], [comboOptions[0]], 100),
  food("dessert-brownie", "chocolate-brownie", "Chocolate Brownie", "চকলেট ব্রাউনি", "Warm fudgy brownie with chocolate sauce.", "চকলেট সসসহ ওয়ার্ম ফাজি ব্রাউনি।", "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=900&q=80", "dessert", 219, undefined, "Sweet", "সুইট", 4.8, "12 min", "১২ মিনিট", true, true, true, noSpice, addonsByIds(["chocolate-sauce", "ice-cream"]), [], [comboOptions[0]], 110),
  food("dessert-donut", "glazed-donut", "Glazed Donut", "গ্লেজড ডোনাট", "Soft donut with glossy glaze and light sugar finish.", "গ্লসি গ্লেজ আর হালকা সুগার ফিনিশসহ সফট ডোনাট।", "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=80", "dessert", 159, 190, "New", "নতুন", 4.5, "8 min", "৮ মিনিট", false, false, true, noSpice, addonsByIds(["chocolate-sauce", "ice-cream"]), [], [comboOptions[0]], 120),
];

async function main() {
  await seedCollection("categories", categories);
  await seedCollection("addons", addons);
  await seedCollection("toppings", toppings);
  await seedCollection("foods", foods);
  await seedCollection("combos", comboSeed);

  console.log(
    JSON.stringify(
      {
        seeded: true,
        categories: categories.length,
        foods: foods.length,
        combos: comboSeed.length,
        addons: addons.length,
        toppings: toppings.length,
      },
      null,
      2,
    ),
  );
}

async function seedCollection(collectionName, documents) {
  for (const document of documents) {
    const ref = db.collection(collectionName).doc(document.id);
    const snapshot = await ref.get();

    await ref.set(
      {
        ...document,
        ...(snapshot.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    );
  }
}

function choice(id, en, bn, price, categoryIds = []) {
  return {
    id,
    name: { en, bn },
    price,
    categoryIds,
  };
}

function addonsByIds(ids) {
  return ids.map((id) => {
    const addon = addons.find((item) => item.id === id);
    if (!addon) {
      throw new Error(`Missing addon ${id}`);
    }

    return {
      id: addon.id,
      name: addon.name,
      price: addon.price,
    };
  });
}

function food(
  id,
  slug,
  enName,
  bnName,
  enDescription,
  bnDescription,
  image,
  categoryId,
  price,
  compareAtPrice,
  enBadge,
  bnBadge,
  rating,
  enPrepTime,
  bnPrepTime,
  isFeatured,
  isPopular,
  isAvailable,
  foodSpiceLevels,
  foodAddons,
  foodToppings,
  foodComboOptions,
  sortOrder,
) {
  return stripUndefined({
    id,
    slug,
    name: { en: enName, bn: bnName },
    description: { en: enDescription, bn: bnDescription },
    image,
    categoryId,
    itemType: "single",
    price,
    compareAtPrice,
    rating,
    prepTime: { en: enPrepTime, bn: bnPrepTime },
    badge: { en: enBadge, bn: bnBadge },
    isFeatured,
    isPopular,
    isAvailable,
    spiceLevels: foodSpiceLevels,
    addons: foodAddons,
    toppings: foodToppings,
    comboOptions: foodComboOptions,
    sortOrder,
  });
}

function combo(
  id,
  enName,
  bnName,
  enDescription,
  bnDescription,
  image,
  enIncludedItems,
  bnIncludedItems,
  price,
  compareAtPrice,
  enDiscount,
  bnDiscount,
  rating,
  enPrepTime,
  bnPrepTime,
  isFeatured,
  isPopular,
  isAvailable,
  sortOrder,
) {
  return stripUndefined({
    id,
    slug: id,
    name: { en: enName, bn: bnName },
    description: { en: enDescription, bn: bnDescription },
    image,
    itemType: "combo",
    includedItems: enIncludedItems.map((item, index) => ({
      en: item,
      bn: bnIncludedItems[index] ?? item,
    })),
    price,
    compareAtPrice,
    discountLabel: { en: enDiscount, bn: bnDiscount },
    rating,
    prepTime: { en: enPrepTime, bn: bnPrepTime },
    badge: { en: enDiscount, bn: bnDiscount },
    isFeatured,
    isPopular,
    isAvailable,
    addons: [],
    toppings: [],
    comboOptions: [],
    sortOrder,
  });
}

function stripUndefined(value) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entryValue]) => entryValue !== undefined),
  );
}

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) {
    return;
  }

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex <= 0) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex);
    let value = trimmed.slice(separatorIndex + 1);

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
