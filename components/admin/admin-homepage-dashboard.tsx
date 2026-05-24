"use client";

/**
 * Admin homepage content dashboard.
 * Edits settings/homepage marketing sections and dynamic arrays while preserving
 * local fallback content for first installs and partial Firestore documents.
 */
import { useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import {
  getAdminHomepageContent,
  updateAdminHomepageContent,
} from "@/app/actions/admin-homepage";
import { AdminHeader } from "@/components/admin/admin-header";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { defaultHomepageContent } from "@/lib/homepage/default-homepage-content";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import type {
  HomepageContent,
  HomepageFeatureCard,
  HomepageHighlight,
  HomepageReview,
  HomepageSectionContent,
} from "@/types/homepage";
import type { LocalizedText } from "@/types/order";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

type AuthState = "checking" | "signedOut" | "authorized" | "unauthorized";

export function AdminHomepageDashboard() {
  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [content, setContent] = useState<HomepageContent>(defaultHomepageContent);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, async (currentUser) => {
      setUser(currentUser);
      setLoginError("");
      setError("");
      setFeedback("");

      if (!currentUser) {
        setAuthState("signedOut");
        setAdminEmail("");
        setContent(defaultHomepageContent);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const result = await getAdminHomepageContent(idToken);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        setContent(result.content);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, []);

  // ---------------------------------------------------------------------------
  // Event handlers
  // ---------------------------------------------------------------------------
  const handleLogin = async () => {
    setLoginError("");
    setIsSigningIn(true);

    try {
      await signInWithEmailAndPassword(
        firebaseAuth,
        loginEmail.trim(),
        loginPassword,
      );
    } catch {
      setLoginError("Login failed. Check the email and password.");
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      return;
    }

    setIsSaving(true);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await updateAdminHomepageContent(idToken, content);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setContent(result.content);
      setFeedback("Homepage content saved successfully.");
    } catch {
      setError("Homepage content could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const updateHero = <Key extends keyof HomepageContent["hero"]>(
    key: Key,
    value: HomepageContent["hero"][Key],
  ) => {
    setContent((current) => ({
      ...current,
      hero: { ...current.hero, [key]: value },
    }));
  };

  const updateSection = <Key extends keyof HomepageContent["sections"]>(
    key: Key,
    value: HomepageContent["sections"][Key],
  ) => {
    setContent((current) => ({
      ...current,
      sections: { ...current.sections, [key]: value },
    }));
  };

  // Dynamic list helpers use functional setState so Add/Remove always works
  // against the latest loaded homepage content.
  const addFeatureCard = () => {
    setContent((current) => ({
      ...current,
      featureCards: [
        ...(current.featureCards ?? []),
        createHomepageCard("feature-card", "⭐", current.featureCards?.length ?? 0),
      ],
    }));
  };

  const updateFeatureCard = (
    index: number,
    updater: (item: HomepageFeatureCard) => HomepageFeatureCard,
  ) => {
    setContent((current) => ({
      ...current,
      featureCards: (current.featureCards ?? []).map((item, itemIndex) =>
        itemIndex === index ? updater(item) : item,
      ),
    }));
  };

  const removeFeatureCard = (index: number) => {
    setContent((current) => ({
      ...current,
      featureCards: (current.featureCards ?? []).filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  const addDeliveryHighlight = () => {
    setContent((current) => ({
      ...current,
      deliveryHighlights: [
        ...(current.deliveryHighlights ?? []),
        createHomepageCard(
          "delivery-highlight",
          "🚚",
          current.deliveryHighlights?.length ?? 0,
        ),
      ],
    }));
  };

  const updateDeliveryHighlight = (
    index: number,
    updater: (item: HomepageHighlight) => HomepageHighlight,
  ) => {
    setContent((current) => ({
      ...current,
      deliveryHighlights: (current.deliveryHighlights ?? []).map(
        (item, itemIndex) => (itemIndex === index ? updater(item) : item),
      ),
    }));
  };

  const removeDeliveryHighlight = (index: number) => {
    setContent((current) => ({
      ...current,
      deliveryHighlights: (current.deliveryHighlights ?? []).filter(
        (_, itemIndex) => itemIndex !== index,
      ),
    }));
  };

  const addReview = () => {
    setContent((current) => ({
      ...current,
      reviews: [
        ...(current.reviews ?? []),
        createHomepageReview(current.reviews?.length ?? 0),
      ],
    }));
  };

  const updateReview = (
    index: number,
    updater: (item: HomepageReview) => HomepageReview,
  ) => {
    setContent((current) => ({
      ...current,
      reviews: (current.reviews ?? []).map((item, itemIndex) =>
        itemIndex === index ? updater(item) : item,
      ),
    }));
  };

  const removeReview = (index: number) => {
    setContent((current) => ({
      ...current,
      reviews: (current.reviews ?? []).filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  if (authState === "checking") {
    return (
      <Section className="py-12">
        <Card className="mx-auto flex max-w-xl items-center gap-3 p-6">
          <Loader2 className="h-5 w-5 animate-spin text-brand-red" />
          <p className="font-bold leading-7 text-brand-muted">
            Checking admin session...
          </p>
        </Card>
      </Section>
    );
  }

  if (authState === "signedOut") {
    return (
      <AdminHomepageLogin
        email={loginEmail}
        error={loginError}
        isSigningIn={isSigningIn}
        onEmailChange={setLoginEmail}
        onLogin={handleLogin}
        onPasswordChange={setLoginPassword}
        password={loginPassword}
      />
    );
  }

  if (authState === "unauthorized") {
    return (
      <Section className="py-12">
        <Card className="mx-auto max-w-xl p-6 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-brand-red" />
          <h1 className="mt-4 text-3xl font-black leading-[1.14] text-brand-ink">
            Unauthorized admin account
          </h1>
          <p className="mt-3 text-sm leading-7 text-brand-muted">
            This email is not allowed to manage homepage content.
          </p>
          {adminEmail ? (
            <p className="mt-3 rounded-lg bg-brand-cream p-3 text-sm font-bold leading-6 text-brand-ink">
              {adminEmail}
            </p>
          ) : null}
          <Button className="mt-5" onClick={() => signOut(firebaseAuth)} type="button">
            <LogOut className="h-5 w-5" />
            Logout
          </Button>
        </Card>
      </Section>
    );
  }

  return (
    <Section className="pb-24 pt-8 md:pb-14 md:pt-10">
      <motion.div
        animate="visible"
        className="mx-auto max-w-7xl"
        initial="hidden"
        variants={staggerContainer}
      >
        <AdminHeader
          adminEmail={adminEmail}
          eyebrow="Admin Homepage"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Edit customer-facing homepage marketing copy, hero media, benefit cards, delivery highlights, reviews, and section visibility."
          title="Homepage Content"
        />

        <motion.div className="mt-6 grid gap-5" variants={fadeUp}>
          {error ? <FeedbackMessage tone="error" value={error} /> : null}
          {feedback ? <FeedbackMessage value={feedback} /> : null}

          <HomepageSection title="Hero Section">
            <LocalizedFields
              label="Badge"
              onChange={(value) => updateHero("badge", value)}
              value={content.hero.badge}
            />
            <LocalizedTextAreas
              label="Title"
              onChange={(value) => updateHero("title", value)}
              value={content.hero.title}
            />
            <LocalizedTextAreas
              label="Subtitle"
              onChange={(value) => updateHero("subtitle", value)}
              value={content.hero.subtitle}
            />
            <LocalizedFields
              label="Primary CTA"
              onChange={(value) => updateHero("primaryCta", value)}
              value={content.hero.primaryCta}
            />
            <LocalizedFields
              label="Secondary CTA"
              onChange={(value) => updateHero("secondaryCta", value)}
              value={content.hero.secondaryCta}
            />
            <ImageUrlField
              helperText="Use a direct hero food image URL. Recommended size: 1200x900 px, JPG/PNG/WEBP."
              label="Hero image URL"
              onChange={(value) => updateHero("imageUrl", value)}
              placeholder="https://example.com/hero-food.jpg"
              previewAlt="Homepage hero image preview"
              value={content.hero.imageUrl}
            />
            <LocalizedFields
              label="Today special label"
              onChange={(value) => updateHero("dealLabel", value)}
              value={content.hero.dealLabel}
            />
            <NumberField
              label="Deal price"
              onChange={(value) => updateHero("dealPrice", value)}
              value={content.hero.dealPrice}
            />
            <LocalizedFields
              label="Delivery badge"
              onChange={(value) => updateHero("deliveryBadge", value)}
              value={content.hero.deliveryBadge}
            />
            <LocalizedFields
              label="Featured product title"
              onChange={(value) => updateHero("featuredProductTitle", value)}
              value={content.hero.featuredProductTitle}
            />
            <LocalizedTextAreas
              label="Featured product subtitle"
              onChange={(value) => updateHero("featuredProductSubtitle", value)}
              value={content.hero.featuredProductSubtitle}
            />
            <CheckField
              checked={content.hero.isActive}
              label="Hero section active"
              onChange={(value) => updateHero("isActive", value)}
            />
          </HomepageSection>

          <SectionCopyEditor
            onChange={(value) => updateSection("featuredFoods", value)}
            title="Featured Foods Section"
            value={content.sections.featuredFoods}
          />
          <SectionCopyEditor
            onChange={(value) => updateSection("comboDeals", value)}
            title="Combo Deals Section"
            value={content.sections.comboDeals}
          />
          <SectionCopyEditor
            onChange={(value) => updateSection("categories", value)}
            title="Categories Section"
            value={content.sections.categories}
          />
          <SectionCopyEditor
            onChange={(value) => updateSection("whyChooseUs", value)}
            title="Why Choose Us Section"
            value={content.sections.whyChooseUs}
          >
            <CardsEditor
              addLabel="Add Feature Card"
              items={content.featureCards ?? []}
              onAdd={addFeatureCard}
              onRemove={removeFeatureCard}
              onUpdate={updateFeatureCard}
              title="Feature cards"
            />
          </SectionCopyEditor>
          <DeliveryCtaEditor
            highlights={content.deliveryHighlights ?? []}
            onHighlightAdd={addDeliveryHighlight}
            onHighlightRemove={removeDeliveryHighlight}
            onHighlightUpdate={updateDeliveryHighlight}
            onSectionChange={(value) => updateSection("deliveryCta", value)}
            value={content.sections.deliveryCta}
          />
          <SectionCopyEditor
            onChange={(value) => updateSection("reviews", value)}
            title="Customer Reviews Section"
            value={content.sections.reviews}
          >
            <ReviewsEditor
              items={content.reviews ?? []}
              onAdd={addReview}
              onRemove={removeReview}
              onUpdate={updateReview}
            />
          </SectionCopyEditor>
          <SectionCopyEditor
            onChange={(value) => updateSection("openingHours", value)}
            title="Opening Hours Section"
            value={content.sections.openingHours}
          />

          <div className="sticky bottom-3 z-20 flex justify-end rounded-lg border border-brand-line bg-white/95 p-3 shadow-soft backdrop-blur">
            <Button disabled={isSaving} onClick={handleSave} size="lg" type="button">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              {isSaving ? "Saving..." : "Save Homepage"}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </Section>
  );
}

function AdminHomepageLogin({
  email,
  error,
  isSigningIn,
  onEmailChange,
  onLogin,
  onPasswordChange,
  password,
}: {
  email: string;
  error: string;
  isSigningIn: boolean;
  onEmailChange: (value: string) => void;
  onLogin: () => void;
  onPasswordChange: (value: string) => void;
  password: string;
}) {
  return (
    <Section className="py-12">
      <Card className="mx-auto max-w-xl overflow-hidden">
        <div className="bg-gradient-to-br from-brand-ink to-brand-charcoal p-6 text-white">
          <p className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
            Secure Login
          </p>
          <h1 className="mt-2 text-3xl font-black leading-[1.12]">
            Homepage management login
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            Sign in with an allowlisted Firebase Auth admin account.
          </p>
        </div>
        <form
          className="grid gap-4 p-6"
          onSubmit={(event) => {
            event.preventDefault();
            onLogin();
          }}
        >
          <input
            className="h-12 rounded-lg border border-brand-line bg-brand-cream px-4 text-sm font-bold leading-relaxed outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
            onChange={(event) => onEmailChange(event.target.value)}
            placeholder="owner@example.com"
            type="email"
            value={email}
          />
          <input
            className="h-12 rounded-lg border border-brand-line bg-brand-cream px-4 text-sm font-bold leading-relaxed outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
            onChange={(event) => onPasswordChange(event.target.value)}
            placeholder="Password"
            type="password"
            value={password}
          />
          {error ? <FeedbackMessage tone="error" value={error} /> : null}
          <Button disabled={isSigningIn} size="lg" type="submit">
            {isSigningIn ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {isSigningIn ? "Signing in..." : "Login"}
          </Button>
        </form>
      </Card>
    </Section>
  );
}

function SectionCopyEditor({
  children,
  onChange,
  title,
  value,
}: {
  children?: ReactNode;
  onChange: (value: HomepageSectionContent) => void;
  title: string;
  value: HomepageSectionContent;
}) {
  return (
    <HomepageSection title={title}>
      <LocalizedFields
        label="Eyebrow"
        onChange={(nextValue) => onChange({ ...value, eyebrow: nextValue })}
        value={value.eyebrow}
      />
      <LocalizedTextAreas
        label="Title"
        onChange={(nextValue) => onChange({ ...value, title: nextValue })}
        value={value.title}
      />
      <LocalizedTextAreas
        label="Subtitle"
        onChange={(nextValue) => onChange({ ...value, subtitle: nextValue })}
        value={value.subtitle}
      />
      <CheckField
        checked={value.isActive}
        label="Section active"
        onChange={(nextValue) => onChange({ ...value, isActive: nextValue })}
      />
      {children}
    </HomepageSection>
  );
}

function DeliveryCtaEditor({
  highlights,
  onHighlightAdd,
  onHighlightRemove,
  onHighlightUpdate,
  onSectionChange,
  value,
}: {
  highlights: HomepageHighlight[];
  onHighlightAdd: () => void;
  onHighlightRemove: (index: number) => void;
  onHighlightUpdate: (
    index: number,
    updater: (item: HomepageHighlight) => HomepageHighlight,
  ) => void;
  onSectionChange: (value: HomepageContent["sections"]["deliveryCta"]) => void;
  value: HomepageContent["sections"]["deliveryCta"];
}) {
  return (
    <HomepageSection title="Delivery CTA Section">
      <LocalizedFields
        label="Eyebrow"
        onChange={(nextValue) => onSectionChange({ ...value, eyebrow: nextValue })}
        value={value.eyebrow}
      />
      <LocalizedTextAreas
        label="Title"
        onChange={(nextValue) => onSectionChange({ ...value, title: nextValue })}
        value={value.title}
      />
      <LocalizedTextAreas
        label="Subtitle"
        onChange={(nextValue) =>
          onSectionChange({ ...value, subtitle: nextValue })
        }
        value={value.subtitle}
      />
      <LocalizedFields
        label="WhatsApp button"
        onChange={(nextValue) =>
          onSectionChange({ ...value, whatsappButton: nextValue })
        }
        value={value.whatsappButton}
      />
      <LocalizedFields
        label="Messenger button"
        onChange={(nextValue) =>
          onSectionChange({ ...value, messengerButton: nextValue })
        }
        value={value.messengerButton}
      />
      <CheckField
        checked={value.isActive}
        label="Section active"
        onChange={(nextValue) => onSectionChange({ ...value, isActive: nextValue })}
      />
      <CardsEditor
        addLabel="Add Delivery Highlight"
        items={highlights}
        onAdd={onHighlightAdd}
        onRemove={onHighlightRemove}
        onUpdate={onHighlightUpdate}
        title="Delivery highlights"
      />
    </HomepageSection>
  );
}

function CardsEditor({
  addLabel,
  items,
  onAdd,
  onRemove,
  onUpdate,
  title,
}: {
  addLabel: string;
  items: HomepageFeatureCard[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  onUpdate: (
    index: number,
    updater: (item: HomepageFeatureCard) => HomepageFeatureCard,
  ) => void;
  title: string;
}) {
  return (
    <div className="md:col-span-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-black leading-snug text-brand-ink">{title}</h3>
        <Button onClick={onAdd} size="sm" type="button" variant="secondary">
          <Plus className="h-4 w-4" />
          {addLabel}
        </Button>
      </div>
      <div className="grid gap-3">
        {items.map((item, index) => (
          <div
            className="grid gap-3 rounded-lg border border-brand-line bg-white p-3 md:grid-cols-2"
            key={`${item.id}-${index}`}
          >
            <TextField
              label="Stable ID"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, id: value }))}
              value={item.id}
            />
            <TextField
              label="Icon / emoji"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, icon: value }))}
              value={item.icon}
            />
            <LocalizedFields
              label="Title"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, title: value }))}
              value={item.title}
            />
            <LocalizedTextAreas
              label="Description"
              onChange={(value) =>
                onUpdate(index, (current) => ({ ...current, description: value }))
              }
              value={item.description}
            />
            <NumberField
              label="Sort order"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, sortOrder: value }))}
              value={item.sortOrder}
            />
            <CheckField
              checked={item.isActive}
              label="Item active"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, isActive: value }))}
            />
            <div className="md:col-span-2">
              <Button
                className="bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white"
                onClick={() => onRemove(index)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Trash2 className="h-4 w-4" />
                Remove item
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewsEditor({
  items,
  onAdd,
  onRemove,
  onUpdate,
}: {
  items: HomepageReview[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  onUpdate: (
    index: number,
    updater: (item: HomepageReview) => HomepageReview,
  ) => void;
}) {
  return (
    <div className="md:col-span-2">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-black leading-snug text-brand-ink">
          Review cards
        </h3>
        <Button onClick={onAdd} size="sm" type="button" variant="secondary">
          <Plus className="h-4 w-4" />
          Add review
        </Button>
      </div>
      <div className="grid gap-3">
        {items.map((item, index) => (
          <div
            className="grid gap-3 rounded-lg border border-brand-line bg-white p-3 md:grid-cols-2"
            key={`${item.id}-${index}`}
          >
            <TextField
              label="Stable ID"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, id: value }))}
              value={item.id}
            />
            <TextField
              label="Reviewer name"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, name: value }))}
              value={item.name}
            />
            <TextField
              label="Area"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, area: value }))}
              value={item.area}
            />
            <NumberField
              label="Rating"
              max={5}
              min={1}
              onChange={(value) => onUpdate(index, (current) => ({ ...current, rating: value }))}
              step="0.1"
              value={item.rating}
            />
            <LocalizedTextAreas
              label="Review"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, review: value }))}
              value={item.review}
            />
            <LocalizedFields
              label="Label"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, label: value }))}
              value={item.label}
            />
            <NumberField
              label="Sort order"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, sortOrder: value }))}
              value={item.sortOrder}
            />
            <CheckField
              checked={item.isActive}
              label="Review active"
              onChange={(value) => onUpdate(index, (current) => ({ ...current, isActive: value }))}
            />
            <div className="md:col-span-2">
              <Button
                className="bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white"
                onClick={() => onRemove(index)}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Trash2 className="h-4 w-4" />
                Remove review
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HomepageSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-brand-line bg-brand-cream p-4">
        <h2 className="text-xl font-black leading-snug text-brand-ink">{title}</h2>
      </div>
      <div className="grid gap-4 p-4 md:grid-cols-2">{children}</div>
    </Card>
  );
}

function LocalizedFields({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: LocalizedText) => void;
  value: LocalizedText;
}) {
  return (
    <>
      <TextField
        label={`${label} EN`}
        onChange={(nextValue) => onChange({ ...value, en: nextValue })}
        value={value.en}
      />
      <TextField
        label={`${label} BN`}
        onChange={(nextValue) => onChange({ ...value, bn: nextValue })}
        value={value.bn}
      />
    </>
  );
}

function LocalizedTextAreas({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: LocalizedText) => void;
  value: LocalizedText;
}) {
  return (
    <>
      <TextArea
        label={`${label} EN`}
        onChange={(nextValue) => onChange({ ...value, en: nextValue })}
        value={value.en}
      />
      <TextArea
        label={`${label} BN`}
        onChange={(nextValue) => onChange({ ...value, bn: nextValue })}
        value={value.bn}
      />
    </>
  );
}

function TextField({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <input
        className="h-12 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold leading-relaxed text-brand-ink outline-none transition focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
        onChange={(event) => onChange(event.target.value)}
        type="text"
        value={value}
      />
    </label>
  );
}

function NumberField({
  label,
  max,
  min,
  onChange,
  step = "1",
  value,
}: {
  label: string;
  max?: number;
  min?: number;
  onChange: (value: number) => void;
  step?: string;
  value: number;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <input
        className="h-12 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold leading-relaxed text-brand-ink outline-none transition focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
        max={max}
        min={min}
        onChange={(event) => onChange(Number(event.target.value))}
        step={step}
        type="number"
        value={value}
      />
    </label>
  );
}

function TextArea({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <textarea
        className="min-h-24 rounded-lg border border-brand-line bg-white p-3 text-sm font-bold leading-7 text-brand-ink outline-none transition focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      />
    </label>
  );
}

function CheckField({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-brand-line bg-brand-cream p-3 text-sm font-black leading-relaxed text-brand-ink">
      {label}
      <input
        checked={checked}
        className="h-5 w-5 accent-brand-red"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
    </label>
  );
}

function FeedbackMessage({
  tone = "success",
  value,
}: {
  tone?: "success" | "error";
  value: string;
}) {
  return (
    <p
      className={cn(
        "flex items-start gap-2 rounded-lg p-3 text-sm font-bold leading-7",
        tone === "error"
          ? "border border-brand-red/20 bg-brand-red/5 text-brand-red"
          : "border border-brand-success/20 bg-brand-success/5 text-brand-success",
      )}
    >
      {tone === "error" ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      {value}
    </p>
  );
}

function createHomepageCard(
  prefix: string,
  icon: string,
  currentLength: number,
): HomepageFeatureCard {
  return {
    id: createId(prefix),
    icon,
    title: { en: "New item", bn: "নতুন আইটেম" },
    description: {
      en: "Describe this homepage item.",
      bn: "এই আইটেমটি বর্ণনা করুন।",
    },
    isActive: true,
    sortOrder: currentLength * 10 + 10,
  };
}

function createHomepageReview(currentLength: number): HomepageReview {
  return {
    id: createId("review"),
    name: "New Customer",
    area: "Dhaka",
    rating: 5,
    review: {
      en: "Write the customer review here.",
      bn: "এখানে কাস্টমার রিভিউ লিখুন।",
    },
    label: { en: "Verified customer", bn: "ভেরিফাইড কাস্টমার" },
    isActive: true,
    sortOrder: currentLength * 10 + 10,
  };
}

function createId(prefix: string) {
  const safePrefix = prefix.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const randomPart = Math.random().toString(36).slice(2, 8);

  return `${safePrefix}-${Date.now()}-${randomPart}`;
}
