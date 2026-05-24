"use client";

/**
 * Public homepage.
 * Keeps the visual sections stable while pulling editable marketing copy from
 * settings/homepage and customer-facing brand settings from settings/site.
 */
import { useState, type ReactNode } from "react";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Leaf,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Timer,
  Truck,
  Wallet,
} from "lucide-react";
import { motion } from "framer-motion";
import { SectionHeading } from "@/components/home/section-heading";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { Section } from "@/components/ui/section";
import {
  categoryIcons,
  categoryImageUrls,
  categoryTones,
  foodImageUrls,
  offerImageUrls,
  type HomeCategoryKey,
} from "@/lib/data/home";
import { restaurantContactLinks } from "@/lib/data/contact";
import { menuItems } from "@/lib/data/menu";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/provider";
import { fadeUp, scaleIn, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format-price";
import type { HomepageContent, HomepageFeatureCard, HomepageReview } from "@/types/homepage";
import type { FoodItem } from "@/types/menu";
import type { LocalizedText } from "@/types/order";
import type { SiteSettings } from "@/types/settings";

type HomeCopy = Dictionary["home"];

const trustIcons = [Truck, Leaf, Wallet];
const whyIcons = [Leaf, Truck, ShoppingBag, CreditCard];
const categoryKeys: HomeCategoryKey[] = [
  "burger",
  "pizza",
  "biryani",
  "friedChicken",
  "drinks",
  "dessert",
];
const featuredMenuItemIds = [
  "burger-smash",
  "pizza-supreme",
  "biryani-chicken",
  "fried-chicken-4pc",
];
const offerIds = ["burger-duo", "family-feast", "lunch-rush"];
const whyIds = [
  "fresh-ingredients",
  "fast-delivery",
  "easy-ordering",
  "flexible-payments",
];
const reviewIds = ["tanvir-ahmed", "nusrat-jahan", "sajid-rahman"];
const scheduleIds = ["regular-days", "friday", "holiday"];

type HomePageProps = {
  homepageContent: HomepageContent;
  settings: SiteSettings;
};

export function HomePage({ homepageContent, settings }: HomePageProps) {
  const { dictionary, locale } = useI18n();
  const home = dictionary.home;
  // Admin-managed arrays use stable IDs and sort orders; translated text is display-only.
  const featureCards = activeSorted(homepageContent.featureCards);
  const deliveryHighlights = activeSorted(homepageContent.deliveryHighlights);
  const reviews = activeSorted(homepageContent.reviews);

  return (
    <div className="overflow-hidden pb-28 md:pb-0">
      {homepageContent.hero.isActive ? (
        <HeroSection
          homepageContent={homepageContent}
          home={home}
          locale={locale}
          settings={settings}
        />
      ) : null}
      {!settings.businessHours.isOpen ? (
        <Section className="py-4">
          <div className="rounded-lg border border-brand-red/20 bg-brand-red/5 p-4 text-sm font-bold leading-7 text-brand-red">
            {settings.businessHours.temporaryClosedMessage[locale]}
          </div>
        </Section>
      ) : null}
      {homepageContent.sections.featuredFoods.isActive ? (
        <FeaturedFoodsSection
          home={home}
          locale={locale}
          section={homepageContent.sections.featuredFoods}
        />
      ) : null}
      {homepageContent.sections.comboDeals.isActive ? (
        <ComboOffersSection home={home} locale={locale} section={homepageContent.sections.comboDeals} />
      ) : null}
      {homepageContent.sections.categories.isActive ? (
        <CategoriesSection home={home} locale={locale} section={homepageContent.sections.categories} />
      ) : null}
      {homepageContent.sections.whyChooseUs.isActive ? (
        <WhyChooseUsSection
          cards={featureCards}
          home={home}
          locale={locale}
          section={homepageContent.sections.whyChooseUs}
        />
      ) : null}
      {homepageContent.sections.deliveryCta.isActive ? (
        <DeliveryCtaSection
          highlights={deliveryHighlights}
          home={home}
          locale={locale}
          section={homepageContent.sections.deliveryCta}
        />
      ) : null}
      {homepageContent.sections.reviews.isActive ? (
        <ReviewsSection
          home={home}
          locale={locale}
          reviews={reviews}
          section={homepageContent.sections.reviews}
        />
      ) : null}
      {homepageContent.sections.openingHours.isActive ? (
        <OpeningHoursSection home={home} locale={locale} section={homepageContent.sections.openingHours} />
      ) : null}
      <StickyMobileCta home={home} />
    </div>
  );
}

function HeroSection({
  homepageContent,
  home,
  locale,
  settings,
}: {
  homepageContent: HomepageContent;
  home: HomeCopy;
  locale: Locale;
  settings: SiteSettings;
}) {
  const hero = homepageContent.hero;
  const heroImage = hero.imageUrl || foodImageUrls.burger;
  const dealPrice = formatPrice(hero.dealPrice, locale);

  return (
    <section className="relative border-b border-brand-line bg-[linear-gradient(135deg,#FFF7E8_0%,#FFFFFF_42%,#FFE2B7_100%)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(255,201,40,0.35),transparent_24rem),radial-gradient(circle_at_85%_22%,rgba(233,39,28,0.18),transparent_26rem)]" />
      <Section className="relative grid items-center gap-6 py-7 md:min-h-[calc(100vh-8rem)] md:grid-cols-[0.92fr_1.08fr] md:gap-8 md:py-12 lg:gap-12">
        <motion.div
          animate="visible"
          className="space-y-5 md:space-y-6"
          initial="hidden"
          variants={staggerContainer}
        >
          <motion.div
            className="inline-flex items-center gap-2 rounded-full border border-brand-red/20 bg-white px-3 py-2 text-xs font-black leading-relaxed text-brand-crimson shadow-soft md:px-4 md:text-sm"
            variants={fadeUp}
          >
            <Sparkles className="h-4 w-4 text-brand-orange" />
            {localized(hero.badge, locale) || settings.restaurantName}
          </motion.div>
          <motion.div className="space-y-4" variants={fadeUp}>
            <h1 className="max-w-4xl text-3xl font-black leading-[1.12] text-brand-ink sm:text-4xl md:text-6xl md:leading-[1.06]">
              {localized(hero.title, locale) || home.hero.title}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-brand-muted md:text-lg md:leading-8">
              {localized(hero.subtitle, locale) || home.hero.subtitle}
            </p>
          </motion.div>
          <motion.div className="flex flex-col gap-3 sm:flex-row" variants={fadeUp}>
            <Button
              className="h-12 px-5 text-sm shadow-glow md:h-14 md:px-7 md:text-base"
              href="/menu"
              size="lg"
            >
              <ShoppingBag className="h-5 w-5" />
              {localized(hero.primaryCta, locale) || home.hero.orderNow}
            </Button>
            <Button
              className="h-12 border border-brand-orange/25 bg-white px-5 text-sm text-brand-ink hover:bg-brand-yellow md:h-14 md:px-7 md:text-base"
              href="/menu"
              size="lg"
              variant="ghost"
            >
              {localized(hero.secondaryCta, locale) || home.hero.viewMenu}
              <ArrowRight className="h-5 w-5" />
            </Button>
          </motion.div>
        </motion.div>

        <motion.div
          animate="visible"
          className="relative"
          initial="hidden"
          variants={scaleIn}
        >
          <div className="absolute -inset-1 rounded-lg bg-gradient-to-br from-brand-red via-brand-orange to-brand-yellow opacity-25 md:-inset-2 md:opacity-35" />
          <div className="relative h-[22rem] overflow-hidden rounded-lg bg-brand-ink shadow-glow sm:h-[30rem] md:h-[36rem]">
            <SafeImage
              alt={home.hero.imageAlt}
              className="h-full w-full bg-brand-ink"
              imageClassName="object-cover transition duration-500"
              loading="eager"
              sizes="(min-width: 768px) 54vw, 100vw"
              src={heroImage}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-ink via-brand-ink/30 to-transparent" />
            <div className="absolute left-3 top-3 rounded-lg bg-brand-yellow px-3 py-2 text-brand-ink shadow-soft md:left-4 md:top-4 md:px-4 md:py-3">
              <p className="text-xs font-black uppercase">
                {localized(hero.dealLabel, locale) || home.hero.visualLabel}
              </p>
              <p className="mt-1 text-lg font-black md:text-xl">{dealPrice}</p>
            </div>
            <div className="absolute right-3 top-3 hidden rounded-lg bg-white/95 px-4 py-3 text-brand-ink shadow-soft backdrop-blur sm:block md:right-4 md:top-4">
              <div className="flex items-center gap-2 text-sm font-black">
                <Timer className="h-4 w-4 text-brand-red" />
                {localized(hero.deliveryBadge, locale) || home.hero.deliveryNote}
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-3 md:p-6">
              <div className="grid gap-3 rounded-lg border border-white/20 bg-white/95 p-3 text-brand-ink shadow-soft backdrop-blur sm:grid-cols-[1fr_auto] sm:items-end md:gap-4 md:p-4">
                <div>
                  <p className="text-sm font-bold text-brand-muted">
                    {localized(hero.dealLabel, locale) || home.hero.visualLabel}
                  </p>
                  <h2 className="mt-1 text-xl font-black md:text-2xl">
                    {localized(hero.featuredProductTitle, locale) || home.hero.visualTitle}
                  </h2>
                  <p className="mt-1 text-xs font-bold leading-5 text-brand-muted sm:hidden">
                    {localized(hero.featuredProductSubtitle, locale)}
                  </p>
                  <div className="mt-2 hidden flex-wrap gap-2 sm:flex md:mt-3">
                    {home.hero.miniStats.map((stat, index) => (
                      <span
                        className="rounded-full bg-brand-cream px-3 py-1 text-xs font-black text-brand-crimson"
                        key={`hero-stat-${index}`}
                      >
                        {stat}
                      </span>
                    ))}
                  </div>
                </div>
                <Button className="h-10" href="/menu" size="sm" variant="secondary">
                  {localized(hero.primaryCta, locale) || home.hero.orderNow}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </Section>
      <Section className="relative pb-7 md:hidden">
        <motion.div
          animate="visible"
          className="grid grid-cols-3 gap-2"
          initial="hidden"
          variants={staggerContainer}
        >
          {home.hero.trustBadges.map((badge, index) => {
            const Icon = trustIcons[index];

            return (
              <motion.div
                className="rounded-lg border border-brand-line bg-white/95 p-2 text-center shadow-soft"
                key={`trust-badge-${index}`}
                variants={fadeUp}
              >
                <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-brand-ink text-brand-yellow">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="mt-2 block text-[11px] font-black leading-4 text-brand-ink">
                  {badge}
                </span>
              </motion.div>
            );
          })}
        </motion.div>
      </Section>
    </section>
  );
}

function FeaturedFoodsSection({
  home,
  locale,
  section,
}: {
  home: HomeCopy;
  locale: Locale;
  section: HomepageContent["sections"]["featuredFoods"];
}) {
  const { addItem } = useCart();
  const [addedItemId, setAddedItemId] = useState<string | null>(null);
  const images = [
    foodImageUrls.burger,
    foodImageUrls.pizza,
    foodImageUrls.biryani,
    foodImageUrls.chicken,
  ];
  const featuredMenuItems = featuredMenuItemIds.map((id) =>
    menuItems.find((item) => item.id === id),
  );

  const handleAddFeaturedItem = (item: FoodItem | undefined) => {
    if (!item || !item.isAvailable) {
      return;
    }

    const spiceLevel = item.spiceLevels[0];
    const comboOption = item.comboOptions[0];

    addItem({
      foodId: item.id,
      slug: item.slug,
      name: item.name[locale],
      image: item.image,
      includedItems: item.includedItems?.map((includedItem) => includedItem[locale]),
      basePrice: item.price,
      quantity: 1,
      selectedSpiceLevel: spiceLevel
        ? {
            id: spiceLevel.id,
            name: spiceLevel.label[locale],
            price: 0,
          }
        : undefined,
      selectedAddons: [],
      selectedToppings: [],
      selectedComboOption: comboOption
        ? {
            id: comboOption.id,
            name: comboOption.name[locale],
            price: comboOption.price,
          }
        : undefined,
      customerNote: "",
    });

    setAddedItemId(item.id);
    window.setTimeout(() => setAddedItemId(null), 900);
  };

  return (
    <MotionBand className="bg-white">
      <Section className="py-9 md:py-14">
        <SectionHeading
          eyebrow={localized(section.eyebrow, locale) || home.featured.eyebrow}
          subtitle={localized(section.subtitle, locale) || home.featured.subtitle}
          title={localized(section.title, locale) || home.featured.title}
        />
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          variants={staggerContainer}
        >
          {home.featured.items.map((item, index) => {
            const menuItem = featuredMenuItems[index];
            const isAdded = addedItemId === menuItem?.id;

            return (
              <motion.div
                className="h-full"
                key={menuItem?.id ?? featuredMenuItemIds[index]}
                variants={fadeUp}
                whileHover={{ y: -6 }}
              >
                <Card className="group flex h-full flex-col overflow-hidden border-brand-line/80">
                  <div className="relative h-44 overflow-hidden bg-brand-cream md:h-56">
                    <Image
                      alt={item.name}
                      className="object-cover transition duration-500 group-hover:scale-105"
                      fill
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      src={images[index]}
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-brand-ink/65 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full bg-brand-red px-2.5 py-1 text-[11px] font-black text-white shadow-soft md:px-3 md:text-xs">
                      {item.tag}
                    </span>
                    <span className="absolute bottom-3 right-3 rounded-full bg-white px-3 py-1 text-xs font-black text-brand-ink shadow-soft md:text-sm">
                      {item.price}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5 md:p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-black text-brand-ink md:text-xl">
                          {item.name}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-brand-muted">
                          {item.description}
                        </p>
                      </div>
                      <Rating rating={item.rating} />
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-3 pt-4 md:pt-5">
                      <span className="text-xs font-black uppercase text-brand-orange">
                        {home.featured.readyLabel}
                      </span>
                      <Button
                        className="h-10 px-3"
                        onClick={() => handleAddFeaturedItem(menuItem)}
                        size="sm"
                        type="button"
                      >
                        {isAdded ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <Plus className="h-4 w-4" />
                        )}
                        {isAdded ? home.featured.added : home.featured.addToCart}
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </Section>
    </MotionBand>
  );
}

function ComboOffersSection({
  home,
  locale,
  section,
}: {
  home: HomeCopy;
  locale: Locale;
  section: HomepageContent["sections"]["comboDeals"];
}) {
  const images = [offerImageUrls.duo, offerImageUrls.family, offerImageUrls.lunch];

  return (
    <MotionBand className="bg-[linear-gradient(180deg,#FFFFFF_0%,#FFF7E8_100%)]">
      <Section className="py-9 md:py-14">
        <SectionHeading
          align="center"
          eyebrow={localized(section.eyebrow, locale) || home.offers.eyebrow}
          subtitle={localized(section.subtitle, locale) || home.offers.subtitle}
          title={localized(section.title, locale) || home.offers.title}
        />
        <motion.div
          className="grid gap-4 md:grid-cols-3 md:gap-5"
          variants={staggerContainer}
        >
          {home.offers.items.map((offer, index) => (
            <motion.div
              className="h-full"
              key={offerIds[index]}
              variants={fadeUp}
              whileHover={{ y: -6 }}
            >
              <Card className="group h-full overflow-hidden border-brand-red/10 bg-brand-ink text-white">
                <div className="relative h-40 overflow-hidden md:h-44">
                  <Image
                    alt={offer.title}
                    className="object-cover transition duration-500 group-hover:scale-105"
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    src={images[index]}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-brand-ink via-brand-ink/30 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-brand-yellow px-3 py-1 text-xs font-black text-brand-ink shadow-soft">
                    {offer.discount}
                  </span>
                </div>
                <div
                  className={cn(
                    "p-4 md:p-5",
                    index === 1
                      ? "bg-gradient-to-br from-brand-ink to-brand-crimson"
                      : "bg-gradient-to-br from-brand-red to-brand-orange",
                  )}
                >
                  <h3 className="text-xl font-black md:text-2xl">{offer.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/85 md:mt-3 md:min-h-14">
                    {offer.description}
                  </p>
                  <div className="mt-4 flex items-end justify-between gap-4 md:mt-5">
                    <div>
                      <p className="text-sm font-bold text-white/70 line-through">
                        {offer.originalPrice}
                      </p>
                      <p className="text-2xl font-black md:text-3xl">{offer.price}</p>
                    </div>
                    <Button
                      href={`/menu?combo=${offerIds[index]}`}
                      size="sm"
                      variant="secondary"
                    >
                      {home.offers.cta}
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </Section>
    </MotionBand>
  );
}

function CategoriesSection({
  home,
  locale,
  section,
}: {
  home: HomeCopy;
  locale: Locale;
  section: HomepageContent["sections"]["categories"];
}) {
  return (
    <MotionBand className="bg-white">
      <Section className="py-9 md:py-14">
        <SectionHeading
          eyebrow={localized(section.eyebrow, locale) || home.categories.eyebrow}
          subtitle={localized(section.subtitle, locale) || home.categories.subtitle}
          title={localized(section.title, locale) || home.categories.title}
        />
        <motion.div
          className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-6"
          variants={staggerContainer}
        >
          {categoryKeys.map((key) => {
            const Icon = categoryIcons[key];

            return (
              <motion.a
                className="group overflow-hidden rounded-lg border border-brand-line bg-white shadow-soft transition hover:border-brand-orange/60 hover:shadow-glow"
                href="/menu"
                key={key}
                variants={fadeUp}
                whileHover={{ y: -5 }}
              >
                <div className="relative h-28 bg-brand-cream md:h-24">
                  <Image
                    alt={home.categories.items[key]}
                    className="object-cover opacity-85 transition duration-500 group-hover:scale-105"
                    fill
                    sizes="(min-width: 1024px) 16vw, (min-width: 768px) 33vw, 50vw"
                    src={categoryImageUrls[key]}
                  />
                  <span
                    className={cn(
                      "absolute left-3 top-3 flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-soft",
                      categoryTones[key],
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                </div>
                <div className="p-3.5 md:p-4">
                  <span className="block text-sm font-black text-brand-ink">
                    {home.categories.items[key]}
                  </span>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-black text-brand-orange">
                    {home.categories.explore}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </motion.a>
            );
          })}
        </motion.div>
      </Section>
    </MotionBand>
  );
}

function WhyChooseUsSection({
  cards,
  home,
  locale,
  section,
}: {
  cards: HomepageFeatureCard[];
  home: HomeCopy;
  locale: Locale;
  section: HomepageContent["sections"]["whyChooseUs"];
}) {
  return (
    <MotionBand className="bg-[linear-gradient(135deg,#191713_0%,#2C2925_100%)] text-white">
      <Section className="py-9 md:py-14">
        <SectionHeading
          align="center"
          eyebrow={localized(section.eyebrow, locale) || home.why.eyebrow}
          subtitle={localized(section.subtitle, locale) || home.why.subtitle}
          tone="dark"
          title={localized(section.title, locale) || home.why.title}
        />
        <motion.div
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          variants={staggerContainer}
        >
          {cards.map((item, index) => {
            const Icon = whyIcons[index];

            return (
              <motion.div className="h-full" key={item.id || whyIds[index]} variants={fadeUp}>
                <Card className="h-full border-white/10 bg-white/95 p-4 md:p-5">
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-red text-white shadow-glow">
                    {Icon ? (
                      <Icon className="h-6 w-6" />
                    ) : (
                      <span className="text-xl">{item.icon}</span>
                    )}
                  </span>
                  <h3 className="mt-4 text-lg font-black text-brand-ink md:mt-5 md:text-xl">
                    {localized(item.title, locale)}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-brand-muted md:mt-3">
                    {localized(item.description, locale)}
                  </p>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </Section>
    </MotionBand>
  );
}

function DeliveryCtaSection({
  highlights,
  home,
  locale,
  section,
}: {
  highlights: HomepageFeatureCard[];
  home: HomeCopy;
  locale: Locale;
  section: HomepageContent["sections"]["deliveryCta"];
}) {
  return (
    <MotionBand className="bg-white">
      <Section className="py-9 md:py-14">
        <motion.div
          className="relative overflow-hidden rounded-lg bg-brand-red text-white shadow-glow"
          variants={scaleIn}
        >
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(185,20,20,0.95)_0%,rgba(233,39,28,0.94)_44%,rgba(255,122,26,0.92)_100%)]" />
          <div className="relative grid gap-5 p-5 md:grid-cols-[1fr_0.72fr] md:gap-8 md:p-10">
            <div className="flex flex-col justify-between gap-5 md:gap-8">
              <div className="max-w-3xl">
                <p className="text-sm font-black uppercase text-brand-yellow">
                  {localized(section.eyebrow, locale) || home.delivery.eyebrow}
                </p>
              <h2 className="mt-3 text-2xl font-black leading-[1.14] md:text-5xl md:leading-[1.08]">
                  {localized(section.title, locale) || home.delivery.title}
                </h2>
                <p className="mt-3 text-sm leading-7 text-white/88 md:mt-4 md:text-base">
                  {localized(section.subtitle, locale) || home.delivery.subtitle}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 md:flex md:flex-row">
                <Button
                  className="w-full"
                  href={restaurantContactLinks.whatsapp}
                  rel="noreferrer"
                  size="lg"
                  target="_blank"
                  variant="secondary"
                >
                  <MessageCircle className="h-5 w-5" />
                  {localized(section.whatsappButton, locale) || home.delivery.whatsapp}
                </Button>
                <Button
                  className="w-full bg-white text-brand-ink hover:bg-brand-cream"
                  href={restaurantContactLinks.messenger}
                  rel="noreferrer"
                  size="lg"
                  target="_blank"
                >
                  <Send className="h-5 w-5" />
                  {localized(section.messengerButton, locale) || home.delivery.messenger}
                </Button>
              </div>
            </div>
            <div className="grid gap-3 rounded-lg border border-white/20 bg-white/12 p-3 backdrop-blur md:gap-4 md:p-4">
              {highlights.map((point, index) => (
                <div
                  className="flex items-start gap-3 rounded-lg bg-white/95 p-3 text-brand-ink md:p-4"
                  key={point.id || `delivery-point-${index}`}
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                    {point.icon ? point.icon : <MapPin className="h-5 w-5" />}
                  </span>
                  <p className="text-sm font-bold leading-6">
                    <span className="block text-brand-ink">
                      {localized(point.title, locale)}
                    </span>
                    <span className="block text-brand-muted">
                      {localized(point.description, locale)}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </Section>
    </MotionBand>
  );
}

function ReviewsSection({
  home,
  locale,
  reviews,
  section,
}: {
  home: HomeCopy;
  locale: Locale;
  reviews: HomepageReview[];
  section: HomepageContent["sections"]["reviews"];
}) {
  return (
    <MotionBand className="bg-[linear-gradient(180deg,#FFF7E8_0%,#FFFFFF_100%)]">
      <Section className="py-9 md:py-14">
        <SectionHeading
          eyebrow={localized(section.eyebrow, locale) || home.reviews.eyebrow}
          subtitle={localized(section.subtitle, locale) || home.reviews.subtitle}
          title={localized(section.title, locale) || home.reviews.title}
        />
        <motion.div className="grid gap-4 md:grid-cols-3 md:gap-5" variants={staggerContainer}>
          {reviews.map((review, index) => (
            <motion.div className="h-full" key={review.id || reviewIds[index]} variants={fadeUp}>
              <Card className="h-full p-4 md:p-5">
                <div className="flex items-center justify-between gap-2">
                  <Rating rating={String(review.rating)} showAllStars />
                  <span className="rounded-full bg-brand-cream px-3 py-1 text-xs font-black text-brand-crimson">
                    {review.area}
                  </span>
                </div>
                <p className="mt-4 text-sm leading-7 text-brand-muted md:mt-5">
                  {localized(review.review, locale)}
                </p>
                <div className="mt-5 flex items-center gap-3 border-t border-brand-line pt-4 md:mt-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-red text-sm font-black text-white">
                    {getInitials(review.name)}
                  </span>
                  <div>
                    <p className="font-black text-brand-ink">{review.name}</p>
                    <p className="text-sm font-semibold text-brand-muted">
                      {localized(review.label, locale) || home.reviews.verified}
                    </p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </Section>
    </MotionBand>
  );
}

function OpeningHoursSection({
  home,
  locale,
  section,
}: {
  home: HomeCopy;
  locale: Locale;
  section: HomepageContent["sections"]["openingHours"];
}) {
  return (
    <MotionBand className="bg-white">
      <Section className="grid gap-5 py-9 md:gap-6 md:py-14 lg:grid-cols-[0.86fr_1.14fr] lg:items-center">
        <SectionHeading
          eyebrow={localized(section.eyebrow, locale) || home.hours.eyebrow}
          subtitle={localized(section.subtitle, locale) || home.hours.subtitle}
          title={localized(section.title, locale) || home.hours.title}
        />
        <motion.div variants={fadeUp}>
          <Card className="overflow-hidden border-brand-success/20">
            <div className="bg-gradient-to-br from-brand-ink to-brand-charcoal p-4 text-white md:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-brand-success text-white">
                    <Clock className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white/70">
                      {home.hours.todayLabel}
                    </p>
                    <h3 className="text-xl font-black md:text-2xl">
                      {home.hours.todayStatus}
                    </h3>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-yellow px-4 py-2 text-sm font-black text-brand-ink">
                  <CheckCircle2 className="h-4 w-4" />
                  {home.hours.openNow}
                </span>
              </div>
            </div>
            <div className="grid gap-3 p-4 md:p-5">
              {home.hours.schedule.map((item, index) => (
                <div
                  className="flex items-center justify-between gap-4 rounded-lg border border-brand-line bg-brand-cream px-3 py-3 text-sm font-bold md:px-4"
                  key={scheduleIds[index]}
                >
                  <span className="text-brand-ink">{item.day}</span>
                  <span className="text-right text-brand-muted">{item.time}</span>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </Section>
    </MotionBand>
  );
}

function StickyMobileCta({ home }: { home: HomeCopy }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-brand-line bg-white/95 p-2 shadow-soft backdrop-blur md:hidden">
      <div className="grid grid-cols-3 gap-2">
        <Button className="h-11 px-2 text-xs" href="/menu" size="sm">
          <ShoppingBag className="h-4 w-4" />
          {home.sticky.menu}
        </Button>
        <Button
          className="h-11 px-2 text-xs"
          href="/cart"
          size="sm"
          variant="secondary"
        >
          <ShoppingCart className="h-4 w-4" />
          {home.sticky.cart}
        </Button>
        <Button
          className="h-11 bg-brand-ink px-2 text-xs text-white hover:bg-brand-charcoal"
          href={restaurantContactLinks.whatsapp}
          rel="noreferrer"
          size="sm"
          target="_blank"
        >
          <MessageCircle className="h-4 w-4" />
          {home.sticky.whatsapp}
        </Button>
      </div>
    </div>
  );
}

function localized(value: LocalizedText, locale: Locale) {
  return value[locale] || value.en;
}

function activeSorted<T extends { isActive: boolean; sortOrder: number }>(
  items: T[],
) {
  return [...items]
    .filter((item) => item.isActive)
    .sort((first, second) => first.sortOrder - second.sortOrder);
}

function getInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return initials || "FB";
}

function Rating({
  rating,
  showAllStars = false,
}: {
  rating: string;
  showAllStars?: boolean;
}) {
  if (showAllStars) {
    return (
      <div className="flex items-center gap-1 text-sm font-black text-brand-ink">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            className="h-4 w-4 fill-brand-yellow text-brand-yellow"
            key={index}
          />
        ))}
        <span className="ml-1">{rating}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 rounded-full bg-brand-cream px-2 py-1 text-sm font-black text-brand-ink">
      <Star className="h-4 w-4 fill-brand-yellow text-brand-yellow" />
      <span>{rating}</span>
    </div>
  );
}

function MotionBand({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      variants={staggerContainer}
      viewport={{ amount: 0.16, once: true }}
      whileInView="visible"
    >
      {children}
    </motion.div>
  );
}
