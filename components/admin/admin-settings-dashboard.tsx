"use client";

/**
 * Admin restaurant settings dashboard.
 * Edits settings/site fields that drive public brand, contact, payment,
 * business-hour, homepage legacy copy, and SEO fallbacks.
 */
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  Save,
} from "lucide-react";
import {
  getAdminSiteSettings,
  updateAdminSiteSettings,
} from "@/app/actions/admin-settings";
import { AdminHeader } from "@/components/admin/admin-header";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { defaultSiteSettings } from "@/lib/settings/default-site-settings";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import type { SiteSettings } from "@/types/settings";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

type AuthState = "checking" | "signedOut" | "authorized" | "unauthorized";

export function AdminSettingsDashboard() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [settings, setSettings] = useState<SiteSettings>(defaultSiteSettings);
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
        setSettings(defaultSiteSettings);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const result = await getAdminSiteSettings(idToken);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        setSettings(result.settings);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, []);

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
      const result = await updateAdminSiteSettings(idToken, settings);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setSettings(result.settings);
      setFeedback("Restaurant settings saved successfully.");
    } catch {
      setError("Restaurant settings could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const update = <Key extends keyof SiteSettings>(
    key: Key,
    value: SiteSettings[Key],
  ) => {
    setSettings((currentSettings) => ({
      ...currentSettings,
      [key]: value,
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
      <AdminSettingsLogin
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
            This email is not allowed to manage restaurant settings.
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
          eyebrow="Admin Settings"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Update restaurant branding, contact details, payment settings, homepage copy, and SEO defaults."
          title="Restaurant Settings"
        />

        <motion.div className="mt-6 grid gap-5" variants={fadeUp}>
          {error ? <FeedbackMessage tone="error" value={error} /> : null}
          {feedback ? <FeedbackMessage value={feedback} /> : null}

          <SettingsSection title="Restaurant Info">
            <TextField
              label="Restaurant name"
              onChange={(value) => update("restaurantName", value)}
              value={settings.restaurantName}
            />
            <LocalizedFields
              label="Tagline"
              onChange={(value) => update("tagline", value)}
              value={settings.tagline}
            />
            <LocalizedTextAreas
              label="Description"
              onChange={(value) => update("description", value)}
              value={settings.description}
            />
            <ImageUrlField
              helperText="Use a direct logo image URL. PNG/WEBP with transparent background works best."
              label="Logo URL"
              onChange={(value) => update("logoUrl", value)}
              placeholder="https://example.com/logo.png"
              previewAlt="Restaurant logo preview"
              value={settings.logoUrl}
            />
            <ImageUrlField
              helperText="Use a square icon URL for compact brand areas."
              label="Icon URL"
              onChange={(value) => update("iconUrl", value)}
              placeholder="https://example.com/icon.png"
              previewAlt="Restaurant icon preview"
              value={settings.iconUrl}
            />
            <TextField label="Phone" onChange={(value) => update("phone", value)} value={settings.phone} />
            <TextField label="WhatsApp number" onChange={(value) => update("whatsapp", value)} value={settings.whatsapp} />
            <TextField label="Email" onChange={(value) => update("email", value)} value={settings.email} />
            <LocalizedFields
              label="Address"
              onChange={(value) => update("address", value)}
              value={settings.address}
            />
          </SettingsSection>

          <SettingsSection title="Business Hours">
            <TextField
              label="Opening time"
              onChange={(value) =>
                update("businessHours", {
                  ...settings.businessHours,
                  openingTime: value,
                })
              }
              value={settings.businessHours.openingTime}
            />
            <TextField
              label="Closing time"
              onChange={(value) =>
                update("businessHours", {
                  ...settings.businessHours,
                  closingTime: value,
                })
              }
              value={settings.businessHours.closingTime}
            />
            <TextField
              label="Closed day"
              onChange={(value) =>
                update("businessHours", {
                  ...settings.businessHours,
                  closedDay: value,
                })
              }
              value={settings.businessHours.closedDay}
            />
            <CheckField
              checked={settings.businessHours.isOpen}
              label="Restaurant is open"
              onChange={(value) =>
                update("businessHours", {
                  ...settings.businessHours,
                  isOpen: value,
                })
              }
            />
            <LocalizedTextAreas
              label="Temporary closed message"
              onChange={(value) =>
                update("businessHours", {
                  ...settings.businessHours,
                  temporaryClosedMessage: value,
                })
              }
              value={settings.businessHours.temporaryClosedMessage}
            />
          </SettingsSection>

          <SettingsSection title="Social Links">
            {(["facebook", "instagram", "tiktok", "youtube"] as const).map((key) => (
              <TextField
                key={key}
                label={`${key[0].toUpperCase()}${key.slice(1)} URL`}
                onChange={(value) =>
                  update("socialLinks", {
                    ...settings.socialLinks,
                    [key]: value,
                  })
                }
                value={settings.socialLinks[key]}
              />
            ))}
          </SettingsSection>

          <SettingsSection title="Payment Settings">
            <CheckField
              checked={settings.paymentSettings.codEnabled}
              label="COD enabled"
              onChange={(value) =>
                update("paymentSettings", {
                  ...settings.paymentSettings,
                  codEnabled: value,
                })
              }
            />
            <CheckField
              checked={settings.paymentSettings.bkashEnabled}
              label="bKash enabled"
              onChange={(value) =>
                update("paymentSettings", {
                  ...settings.paymentSettings,
                  bkashEnabled: value,
                })
              }
            />
            <CheckField
              checked={settings.paymentSettings.nagadEnabled}
              label="Nagad enabled"
              onChange={(value) =>
                update("paymentSettings", {
                  ...settings.paymentSettings,
                  nagadEnabled: value,
                })
              }
            />
            <TextField
              label="bKash number"
              onChange={(value) =>
                update("paymentSettings", {
                  ...settings.paymentSettings,
                  bkashNumber: value,
                })
              }
              value={settings.paymentSettings.bkashNumber}
            />
            <TextField
              label="Nagad number"
              onChange={(value) =>
                update("paymentSettings", {
                  ...settings.paymentSettings,
                  nagadNumber: value,
                })
              }
              value={settings.paymentSettings.nagadNumber}
            />
            <LocalizedTextAreas
              label="Manual payment instruction"
              onChange={(value) =>
                update("paymentSettings", {
                  ...settings.paymentSettings,
                  manualPaymentInstruction: value,
                })
              }
              value={settings.paymentSettings.manualPaymentInstruction}
            />
          </SettingsSection>

          <SettingsSection title="Homepage Content">
            <LocalizedTextAreas
              label="Hero title"
              onChange={(value) =>
                update("homepageContent", {
                  ...settings.homepageContent,
                  heroTitle: value,
                })
              }
              value={settings.homepageContent.heroTitle}
            />
            <LocalizedTextAreas
              label="Hero subtitle"
              onChange={(value) =>
                update("homepageContent", {
                  ...settings.homepageContent,
                  heroSubtitle: value,
                })
              }
              value={settings.homepageContent.heroSubtitle}
            />
            <LocalizedFields
              label="Primary CTA"
              onChange={(value) =>
                update("homepageContent", {
                  ...settings.homepageContent,
                  primaryCta: value,
                })
              }
              value={settings.homepageContent.primaryCta}
            />
            <LocalizedFields
              label="Secondary CTA"
              onChange={(value) =>
                update("homepageContent", {
                  ...settings.homepageContent,
                  secondaryCta: value,
                })
              }
              value={settings.homepageContent.secondaryCta}
            />
          </SettingsSection>

          <SettingsSection title="SEO">
            <TextField
              label="Site title"
              onChange={(value) =>
                update("seo", { ...settings.seo, siteTitle: value })
              }
              value={settings.seo.siteTitle}
            />
            <TextArea
              label="Site description"
              onChange={(value) =>
                update("seo", { ...settings.seo, siteDescription: value })
              }
              value={settings.seo.siteDescription}
            />
            <TextArea
              label="Keywords"
              onChange={(value) =>
                update("seo", { ...settings.seo, keywords: value })
              }
              value={settings.seo.keywords}
            />
          </SettingsSection>

          <div className="sticky bottom-3 z-20 flex justify-end rounded-lg border border-brand-line bg-white/95 p-3 shadow-soft backdrop-blur">
            <Button disabled={isSaving} onClick={handleSave} size="lg" type="button">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
              {isSaving ? "Saving..." : "Save Settings"}
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </Section>
  );
}

function AdminSettingsLogin({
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
            Settings management login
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

function SettingsSection({
  children,
  title,
}: {
  children: React.ReactNode;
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
  onChange: (value: SiteSettings["tagline"]) => void;
  value: SiteSettings["tagline"];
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
  onChange: (value: SiteSettings["tagline"]) => void;
  value: SiteSettings["tagline"];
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
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: string;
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
        type={type}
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
