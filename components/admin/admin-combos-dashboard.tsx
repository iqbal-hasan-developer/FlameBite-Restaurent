"use client";

/**
 * Admin combo management dashboard.
 * Manages combo list filters, included-item rows, combo customization rows,
 * image URL previews, and Firestore-backed create/edit/archive actions.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Edit,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  archiveCombo,
  createCombo,
  getAdminCombos,
  toggleComboAvailability,
  toggleComboFeatured,
  toggleComboPopular,
  updateCombo,
} from "@/app/actions/admin-combos";
import {
  getAdminAddons,
  getAdminToppings,
} from "@/app/actions/admin-options";
import { AdminHeader } from "@/components/admin/admin-header";
import { GlobalOptionSelector } from "@/components/admin/global-option-selector";
import { ImageUrlField } from "@/components/admin/image-url-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format-price";
import type {
  AdminCombo,
  AdminComboInput,
  AdminGlobalOption,
  ComboOption,
  FirestoreIncludedItem,
  MenuChoice,
} from "@/types/menu";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

type AuthState = "checking" | "signedOut" | "authorized" | "unauthorized";
type AvailabilityFilter = "all" | "available" | "unavailable";
type HighlightFilter = "all" | "featured" | "popular";
type ComboFormMode = "create" | "edit";
type OptionField = "addons" | "toppings" | "comboOptions";

type IncludedItemRow = {
  id: string;
  slug: string;
  en: string;
  bn: string;
  quantity: string;
  noteEn: string;
  noteBn: string;
};

type LocalizedOptionRow = {
  id: string;
  en: string;
  bn: string;
  price: string;
  descriptionEn?: string;
  descriptionBn?: string;
};

type ComboFormState = {
  nameEn: string;
  nameBn: string;
  slug: string;
  descriptionEn: string;
  descriptionBn: string;
  image: string;
  price: string;
  compareAtPrice: string;
  discountLabelEn: string;
  discountLabelBn: string;
  rating: string;
  prepTimeEn: string;
  prepTimeBn: string;
  badgeEn: string;
  badgeBn: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isPopular: boolean;
  includedItems: IncludedItemRow[];
  selectedGlobalAddonIds: string[];
  addons: LocalizedOptionRow[];
  selectedGlobalToppingIds: string[];
  toppings: LocalizedOptionRow[];
  comboOptions: LocalizedOptionRow[];
  sortOrder: string;
};

const emptyForm: ComboFormState = {
  nameEn: "",
  nameBn: "",
  slug: "",
  descriptionEn: "",
  descriptionBn: "",
  image: "",
  price: "",
  compareAtPrice: "",
  discountLabelEn: "",
  discountLabelBn: "",
  rating: "4.8",
  prepTimeEn: "20 min",
  prepTimeBn: "২০ মিনিট",
  badgeEn: "",
  badgeBn: "",
  isAvailable: true,
  isFeatured: false,
  isPopular: false,
  includedItems: [],
  selectedGlobalAddonIds: [],
  addons: [],
  selectedGlobalToppingIds: [],
  toppings: [],
  comboOptions: [],
  sortOrder: "100",
};

export function AdminCombosDashboard() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [combos, setCombos] = useState<AdminCombo[]>([]);
  const [globalAddons, setGlobalAddons] = useState<AdminGlobalOption[]>([]);
  const [globalToppings, setGlobalToppings] = useState<AdminGlobalOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("all");
  const [highlightFilter, setHighlightFilter] = useState<HighlightFilter>("all");
  const [formMode, setFormMode] = useState<ComboFormMode>("create");
  const [formCombo, setFormCombo] = useState<AdminCombo | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const loadCombos = useCallback(
    async (currentUser: User | null = user) => {
      if (!currentUser) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const idToken = await currentUser.getIdToken(true);
        const [result, addonsResult, toppingsResult] = await Promise.all([
          getAdminCombos(idToken),
          getAdminAddons(idToken),
          getAdminToppings(idToken),
        ]);

        if (!result.success) {
          setError(result.error);
          return;
        }

        if (!addonsResult.success) {
          setError(addonsResult.error);
          return;
        }

        if (!toppingsResult.success) {
          setError(toppingsResult.error);
          return;
        }

        setCombos(result.combos);
        setGlobalAddons(addonsResult.options);
        setGlobalToppings(toppingsResult.options);
      } catch {
        setError("Combos could not be loaded. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [user],
  );

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, async (currentUser) => {
      setUser(currentUser);
      setLoginError("");
      setError("");
      setFeedback("");

      if (!currentUser) {
        setAuthState("signedOut");
        setAdminEmail("");
        setCombos([]);
        setGlobalAddons([]);
        setGlobalToppings([]);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const [result, addonsResult, toppingsResult] = await Promise.all([
          getAdminCombos(idToken),
          getAdminAddons(idToken),
          getAdminToppings(idToken),
        ]);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        if (!addonsResult.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(addonsResult.error);
          return;
        }

        if (!toppingsResult.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(toppingsResult.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        setCombos(result.combos);
        setGlobalAddons(addonsResult.options);
        setGlobalToppings(toppingsResult.options);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, []);

  const filteredCombos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return combos.filter((combo) => {
      const matchesSearch =
        !query ||
        combo.name.en.toLowerCase().includes(query) ||
        combo.name.bn.toLowerCase().includes(query) ||
        combo.slug.toLowerCase().includes(query);
      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && combo.isAvailable) ||
        (availabilityFilter === "unavailable" && !combo.isAvailable);
      const matchesHighlight =
        highlightFilter === "all" ||
        (highlightFilter === "featured" && combo.isFeatured) ||
        (highlightFilter === "popular" && combo.isPopular);

      return matchesSearch && matchesAvailability && matchesHighlight;
    });
  }, [availabilityFilter, combos, highlightFilter, searchQuery]);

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

  const openCreateForm = () => {
    setFormMode("create");
    setFormCombo(null);
    setFormOpen(true);
  };

  const openEditForm = (combo: AdminCombo) => {
    setFormMode("edit");
    setFormCombo(combo);
    setFormOpen(true);
  };

  const handleSaveCombo = async (form: ComboFormState) => {
    if (!user) {
      return;
    }

    setIsSaving(true);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      // Selected global options are copied into the combo document alongside
      // combo-specific rows, preserving the public cart/order snapshot shape.
      const input = toComboInput(form, globalAddons, globalToppings);
      const result =
        formMode === "create"
          ? await createCombo(idToken, input)
          : await updateCombo(idToken, getComboDocumentId(formCombo), input);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setCombos((currentCombos) => {
        const exists = currentCombos.some(
          (combo) => combo.docId === result.combo.docId,
        );

        return exists
          ? currentCombos.map((combo) =>
              combo.docId === result.combo.docId ? result.combo : combo,
            )
          : [...currentCombos, result.combo].sort(
              (a, b) => a.sortOrder - b.sortOrder,
            );
      });
      setFeedback(
        formMode === "create"
          ? "Combo created successfully."
          : "Combo updated successfully.",
      );
      setFormOpen(false);
    } catch {
      setError("Combo could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (
    combo: AdminCombo,
    type: "availability" | "featured" | "popular",
  ) => {
    if (!user) {
      return;
    }

    const nextValue =
      type === "availability"
        ? !combo.isAvailable
        : type === "featured"
          ? !combo.isFeatured
          : !combo.isPopular;

    const comboDocumentId = getComboDocumentId(combo);

    setActionId(`${comboDocumentId}-${type}`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result =
        type === "availability"
          ? await toggleComboAvailability(idToken, comboDocumentId, nextValue)
          : type === "featured"
            ? await toggleComboFeatured(idToken, comboDocumentId, nextValue)
            : await toggleComboPopular(idToken, comboDocumentId, nextValue);

      handleComboActionResult(result, "Combo status updated.");
    } catch {
      setError("Combo could not be updated. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const handleArchive = async (combo: AdminCombo) => {
    if (!user || !window.confirm(`Archive ${combo.name.en}?`)) {
      return;
    }

    const comboDocumentId = getComboDocumentId(combo);

    setActionId(`${comboDocumentId}-archive`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await archiveCombo(idToken, comboDocumentId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setCombos((currentCombos) =>
        currentCombos.filter((item) => item.docId !== combo.docId),
      );
      setFeedback("Combo archived. It will no longer appear on the public menu.");
    } catch {
      setError("Combo could not be archived. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const handleComboActionResult = (
    result: Awaited<ReturnType<typeof toggleComboAvailability>>,
    successMessage: string,
  ) => {
    if (!result.success) {
      setError(result.error);
      return;
    }

    setCombos((currentCombos) =>
      currentCombos.map((combo) =>
        combo.docId === result.combo.docId ? result.combo : combo,
      ),
    );
    setFeedback(successMessage);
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
      <AdminComboLogin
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
            This email is not allowed to manage combos.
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
          eyebrow="Admin Combos"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Create value-packed deals, manage included items, and control public combo availability."
          title="Manage Combo Deals"
        />

        <motion.div className="mt-6" variants={fadeUp}>
          <Card className="overflow-hidden">
            <div className="border-b border-brand-line bg-white p-4">
              <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
                <label className="relative">
                  <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                  <input
                    className="h-12 w-full rounded-lg border border-brand-line bg-brand-cream pl-11 pr-4 text-sm font-bold leading-relaxed text-brand-ink outline-none transition placeholder:text-brand-muted/70 focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search combo name or slug..."
                    value={searchQuery}
                  />
                </label>
                <Button
                  disabled={isLoading}
                  onClick={() => loadCombos()}
                  type="button"
                  variant="secondary"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  Refresh
                </Button>
                <Button onClick={openCreateForm} type="button">
                  <Plus className="h-5 w-5" />
                  Add Combo
                </Button>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <select
                  className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink"
                  onChange={(event) =>
                    setAvailabilityFilter(event.target.value as AvailabilityFilter)
                  }
                  value={availabilityFilter}
                >
                  <option value="all">All availability</option>
                  <option value="available">Available</option>
                  <option value="unavailable">Unavailable</option>
                </select>
                <select
                  className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink"
                  onChange={(event) =>
                    setHighlightFilter(event.target.value as HighlightFilter)
                  }
                  value={highlightFilter}
                >
                  <option value="all">All highlights</option>
                  <option value="featured">Featured</option>
                  <option value="popular">Popular</option>
                </select>
              </div>
            </div>

            {error ? <FeedbackMessage tone="error" value={error} /> : null}
            {feedback ? <FeedbackMessage value={feedback} /> : null}

            <ComboTable
              actionId={actionId}
              combos={filteredCombos}
              onArchive={handleArchive}
              onEdit={openEditForm}
              onToggle={handleToggle}
            />

            {!filteredCombos.length && !isLoading ? (
              <div className="p-8 text-center">
                <h2 className="text-2xl font-black leading-[1.16] text-brand-ink">
                  No combos found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
                  Create a combo deal or adjust the current filters.
                </p>
              </div>
            ) : null}
          </Card>
        </motion.div>
      </motion.div>

      {formOpen ? (
        <ComboFormModal
          combo={formCombo}
          globalAddons={globalAddons}
          globalToppings={globalToppings}
          isSaving={isSaving}
          mode={formMode}
          onClose={() => setFormOpen(false)}
          onSave={handleSaveCombo}
          totalCombos={combos.length}
        />
      ) : null}
    </Section>
  );
}

function AdminComboLogin({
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
            Combo management login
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

function ComboTable({
  actionId,
  combos,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  combos: AdminCombo[];
  onArchive: (combo: AdminCombo) => void;
  onEdit: (combo: AdminCombo) => void;
  onToggle: (
    combo: AdminCombo,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[72rem] text-left">
          <thead className="bg-brand-cream text-xs font-black uppercase leading-relaxed text-brand-muted">
            <tr>
              <th className="px-4 py-3">Combo</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Included</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Sort</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {combos.map((combo) => (
              <ComboRow
                actionId={actionId}
                combo={combo}
                key={combo.docId}
                onArchive={onArchive}
                onEdit={onEdit}
                onToggle={onToggle}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-4 lg:hidden">
        {combos.map((combo) => (
          <ComboMobileCard
            actionId={actionId}
            combo={combo}
            key={combo.docId}
            onArchive={onArchive}
            onEdit={onEdit}
            onToggle={onToggle}
          />
        ))}
      </div>
    </>
  );
}

function ComboRow({
  actionId,
  combo,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  combo: AdminCombo;
  onArchive: (combo: AdminCombo) => void;
  onEdit: (combo: AdminCombo) => void;
  onToggle: (
    combo: AdminCombo,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  return (
    <tr className="align-top">
      <td className="px-4 py-4">
        <div className="grid grid-cols-[4.5rem_1fr] gap-3">
          <ComboImage combo={combo} />
          <div>
            <p className="font-black leading-snug text-brand-ink">{combo.name.en}</p>
            <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
              {combo.name.bn}
            </p>
            <p className="mt-1 text-xs font-bold leading-5 text-brand-orange">
              {combo.slug}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-4">
        <p className="font-black leading-snug text-brand-red">
          {formatPrice(combo.price, "en")}
        </p>
        {combo.compareAtPrice ? (
          <p className="text-xs font-bold leading-5 text-brand-muted line-through">
            {formatPrice(combo.compareAtPrice, "en")}
          </p>
        ) : null}
        {combo.discountLabel ? (
          <p className="mt-1 text-xs font-black leading-5 text-brand-orange">
            {combo.discountLabel.en}
          </p>
        ) : null}
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-ink">
        {combo.includedItems.length}
      </td>
      <td className="px-4 py-4">
        <StatusPills combo={combo} />
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-muted">
        {combo.sortOrder}
      </td>
      <td className="px-4 py-4">
        <ComboActions
          actionId={actionId}
          combo={combo}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </td>
    </tr>
  );
}

function ComboMobileCard({
  actionId,
  combo,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  combo: AdminCombo;
  onArchive: (combo: AdminCombo) => void;
  onEdit: (combo: AdminCombo) => void;
  onToggle: (
    combo: AdminCombo,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-4">
      <div className="grid grid-cols-[5rem_1fr] gap-3">
        <ComboImage combo={combo} />
        <div>
          <p className="font-black leading-snug text-brand-ink">{combo.name.en}</p>
          <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
            {combo.name.bn}
          </p>
          <p className="mt-2 text-sm font-black leading-6 text-brand-red">
            {formatPrice(combo.price, "en")}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm font-black leading-6 text-brand-ink">
        Included items: {combo.includedItems.length}
      </p>
      <StatusPills combo={combo} />
      <div className="mt-4">
        <ComboActions
          actionId={actionId}
          combo={combo}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </div>
    </div>
  );
}

function ComboActions({
  actionId,
  combo,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  combo: AdminCombo;
  onArchive: (combo: AdminCombo) => void;
  onEdit: (combo: AdminCombo) => void;
  onToggle: (
    combo: AdminCombo,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  const comboDocumentId = getComboDocumentId(combo);

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => onEdit(combo)} size="sm" type="button">
        <Edit className="h-4 w-4" />
        Edit
      </Button>
      <Button
        onClick={() => onToggle(combo, "availability")}
        size="sm"
        type="button"
        variant="secondary"
      >
        {actionId === `${comboDocumentId}-availability` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : combo.isAvailable ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
        {combo.isAvailable ? "Disable" : "Enable"}
      </Button>
      <IconToggle
        active={combo.isFeatured}
        loading={actionId === `${comboDocumentId}-featured`}
        onClick={() => onToggle(combo, "featured")}
      >
        Featured
      </IconToggle>
      <IconToggle
        active={combo.isPopular}
        loading={actionId === `${comboDocumentId}-popular`}
        onClick={() => onToggle(combo, "popular")}
      >
        Popular
      </IconToggle>
      <Button
        className="bg-brand-ink text-white hover:bg-brand-red"
        onClick={() => onArchive(combo)}
        size="sm"
        type="button"
      >
        {actionId === `${comboDocumentId}-archive` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
        Archive
      </Button>
    </div>
  );
}

function IconToggle({
  active,
  children,
  loading,
  onClick,
}: {
  active: boolean;
  children: string;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      className={active ? "" : "bg-white text-brand-ink"}
      onClick={onClick}
      size="sm"
      type="button"
      variant={active ? "secondary" : "ghost"}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Star className={cn("h-4 w-4", active ? "fill-brand-ink" : "")} />
      )}
      {children}
    </Button>
  );
}

function ComboFormModal({
  combo,
  globalAddons,
  globalToppings,
  isSaving,
  mode,
  onClose,
  onSave,
  totalCombos,
}: {
  combo: AdminCombo | null;
  globalAddons: AdminGlobalOption[];
  globalToppings: AdminGlobalOption[];
  isSaving: boolean;
  mode: ComboFormMode;
  onClose: () => void;
  onSave: (form: ComboFormState) => void;
  totalCombos: number;
}) {
  const [form, setForm] = useState<ComboFormState>(() =>
    combo
      ? comboToForm(combo, globalAddons, globalToppings)
      : {
          ...emptyForm,
          sortOrder: String((totalCombos + 1) * 10),
        },
  );

  const updateForm = <Key extends keyof ComboFormState>(
    field: Key,
    value: ComboFormState[Key],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === "nameEn" && !current.slug
        ? { slug: slugify(String(value)) }
        : {}),
    }));
  };

  const addIncludedItem = () => {
    setForm((current) => ({
      ...current,
      includedItems: [...current.includedItems, createEmptyIncludedItem()],
    }));
  };

  const updateIncludedItem = (index: number, item: IncludedItemRow) => {
    setForm((current) => ({
      ...current,
      includedItems: current.includedItems.map((currentItem, currentIndex) =>
        currentIndex === index ? item : currentItem,
      ),
    }));
  };

  const removeIncludedItem = (index: number) => {
    setForm((current) => ({
      ...current,
      includedItems: current.includedItems.filter(
        (_, currentIndex) => currentIndex !== index,
      ),
    }));
  };

  const addOption = (field: OptionField) => {
    setForm((current) => ({
      ...current,
      [field]: [...current[field], createEmptyOption(field)],
    }));
  };

  const updateOption = (
    field: OptionField,
    index: number,
    option: LocalizedOptionRow,
  ) => {
    setForm((current) => ({
      ...current,
      [field]: current[field].map((currentOption, currentIndex) =>
        currentIndex === index ? option : currentOption,
      ),
    }));
  };

  const removeOption = (field: OptionField, index: number) => {
    setForm((current) => ({
      ...current,
      [field]: current[field].filter((_, currentIndex) => currentIndex !== index),
    }));
  };

  return (
    <div className="fixed inset-0 z-[80] bg-brand-ink/60 p-3 backdrop-blur-sm md:p-6">
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto flex h-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-soft"
        initial={{ opacity: 0, y: 24 }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-line bg-brand-cream p-4 md:p-5">
          <div>
            <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
              {mode === "create" ? "Add Combo" : "Edit Combo"}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-[1.16] text-brand-ink">
              {mode === "create" ? "Create combo deal" : form.nameEn}
            </h2>
          </div>
          <button
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-ink shadow-soft transition hover:bg-brand-red hover:text-white"
            onClick={onClose}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form
          className="grid gap-4 overflow-y-auto p-4 md:grid-cols-2 md:p-5"
          onSubmit={(event) => {
            event.preventDefault();
            onSave(form);
          }}
        >
          <TextField label="English name" onChange={(value) => updateForm("nameEn", value)} value={form.nameEn} />
          <TextField label="Bangla name" onChange={(value) => updateForm("nameBn", value)} value={form.nameBn} />
          <TextField label="Slug" onChange={(value) => updateForm("slug", slugify(value))} value={form.slug} />
          <div className="md:col-span-2">
            <ImageUrlField
              helperText="Use a direct image URL. Recommended size: 1200x800 px or 800x800 px, JPG/PNG/WEBP."
              label="Image URL"
              onChange={(value) => updateForm("image", value)}
              previewAlt={form.nameEn || "Combo image preview"}
              value={form.image}
            />
          </div>
          <TextArea label="English description" onChange={(value) => updateForm("descriptionEn", value)} value={form.descriptionEn} />
          <TextArea label="Bangla description" onChange={(value) => updateForm("descriptionBn", value)} value={form.descriptionBn} />
          <TextField label="Deal price" onChange={(value) => updateForm("price", value)} type="number" value={form.price} />
          <TextField label="Compare at price" onChange={(value) => updateForm("compareAtPrice", value)} type="number" value={form.compareAtPrice} />
          <TextField label="Discount label EN" onChange={(value) => updateForm("discountLabelEn", value)} value={form.discountLabelEn} />
          <TextField label="Discount label BN" onChange={(value) => updateForm("discountLabelBn", value)} value={form.discountLabelBn} />
          <TextField label="Rating" onChange={(value) => updateForm("rating", value)} step="0.1" type="number" value={form.rating} />
          <TextField label="Sort order" onChange={(value) => updateForm("sortOrder", value)} type="number" value={form.sortOrder} />
          <TextField label="Prep time EN" onChange={(value) => updateForm("prepTimeEn", value)} value={form.prepTimeEn} />
          <TextField label="Prep time BN" onChange={(value) => updateForm("prepTimeBn", value)} value={form.prepTimeBn} />
          <TextField label="Badge EN" onChange={(value) => updateForm("badgeEn", value)} value={form.badgeEn} />
          <TextField label="Badge BN" onChange={(value) => updateForm("badgeBn", value)} value={form.badgeBn} />
          <div className="grid gap-3 md:col-span-2 md:grid-cols-3">
            <CheckField checked={form.isAvailable} label="Available" onChange={(value) => updateForm("isAvailable", value)} />
            <CheckField checked={form.isFeatured} label="Featured" onChange={(value) => updateForm("isFeatured", value)} />
            <CheckField checked={form.isPopular} label="Popular" onChange={(value) => updateForm("isPopular", value)} />
          </div>
          <div className="md:col-span-2">
            <IncludedItemsEditor
              items={form.includedItems}
              onAdd={addIncludedItem}
              onRemove={removeIncludedItem}
              onUpdate={updateIncludedItem}
            />
          </div>
          <div className="md:col-span-2">
            <CustomizationSection
              form={form}
              globalAddons={globalAddons}
              globalToppings={globalToppings}
              onAdd={addOption}
              onGlobalAddonChange={(selectedIds) =>
                updateForm("selectedGlobalAddonIds", selectedIds)
              }
              onGlobalToppingChange={(selectedIds) =>
                updateForm("selectedGlobalToppingIds", selectedIds)
              }
              onRemove={removeOption}
              onUpdate={updateOption}
            />
          </div>
          <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-brand-line bg-white p-4 md:col-span-2 md:-mx-5 md:flex-row md:justify-end md:px-5">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {mode === "create" ? "Create Combo" : "Save Changes"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function IncludedItemsEditor({
  items,
  onAdd,
  onRemove,
  onUpdate,
}: {
  items: IncludedItemRow[];
  onAdd: () => void;
  onRemove: (index: number) => void;
  onUpdate: (index: number, item: IncludedItemRow) => void;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-brand-cream p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
            Included Items
          </p>
          <p className="mt-1 text-sm leading-7 text-brand-muted">
            Add what customers receive in this combo.
          </p>
        </div>
        <Button onClick={onAdd} size="sm" type="button">
          <Plus className="h-4 w-4" />
          Add item
        </Button>
      </div>
      <div className="mt-3 grid gap-3">
        {items.length ? (
          items.map((item, index) => (
            <div
              className="grid gap-2 rounded-lg bg-white p-3 lg:grid-cols-[1fr_1fr_7rem_1fr_auto]"
              key={`included-${index}`}
            >
              <input className="h-11 rounded-lg border border-brand-line px-3 text-sm font-bold" onChange={(event) => onUpdate(index, { ...item, en: event.target.value, id: item.id || slugify(event.target.value) })} placeholder="Name EN" value={item.en} />
              <input className="h-11 rounded-lg border border-brand-line px-3 text-sm font-bold" onChange={(event) => onUpdate(index, { ...item, bn: event.target.value })} placeholder="Name BN" value={item.bn} />
              <input className="h-11 rounded-lg border border-brand-line px-3 text-sm font-bold" onChange={(event) => onUpdate(index, { ...item, quantity: event.target.value })} placeholder="Qty" type="number" value={item.quantity} />
              <input className="h-11 rounded-lg border border-brand-line px-3 text-sm font-bold" onChange={(event) => onUpdate(index, { ...item, id: slugify(event.target.value) })} placeholder="stable-id" value={item.id} />
              <Button className="bg-brand-ink text-white hover:bg-brand-red" onClick={() => onRemove(index)} size="sm" type="button">
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
              <input className="h-11 rounded-lg border border-brand-line px-3 text-sm font-bold lg:col-span-2" onChange={(event) => onUpdate(index, { ...item, slug: event.target.value })} placeholder="Optional food slug" value={item.slug} />
              <input className="h-11 rounded-lg border border-brand-line px-3 text-sm font-bold lg:col-span-3" onChange={(event) => onUpdate(index, { ...item, noteEn: event.target.value })} placeholder="Optional note EN" value={item.noteEn} />
            </div>
          ))
        ) : (
          <p className="rounded-lg bg-white p-3 text-sm font-bold leading-6 text-brand-muted">
            No included items added yet.
          </p>
        )}
      </div>
    </div>
  );
}

function CustomizationSection({
  form,
  globalAddons,
  globalToppings,
  onAdd,
  onGlobalAddonChange,
  onGlobalToppingChange,
  onRemove,
  onUpdate,
}: {
  form: ComboFormState;
  globalAddons: AdminGlobalOption[];
  globalToppings: AdminGlobalOption[];
  onAdd: (field: OptionField) => void;
  onGlobalAddonChange: (selectedIds: string[]) => void;
  onGlobalToppingChange: (selectedIds: string[]) => void;
  onRemove: (field: OptionField, index: number) => void;
  onUpdate: (
    field: OptionField,
    index: number,
    option: LocalizedOptionRow,
  ) => void;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-brand-cream p-4">
      <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
        Combo Customization
      </p>
      <div className="mt-4 grid gap-4">
        <GlobalOptionSelector
          emptyText="No active global addons found. Create reusable addons from Admin > Addons."
          helper="Selected global addons are copied into this combo when saved."
          onChange={onGlobalAddonChange}
          options={globalAddons}
          selectedIds={form.selectedGlobalAddonIds}
          title="Global Addons"
        />
        <OptionEditor field="addons" options={form.addons} title="Custom Addons" onAdd={onAdd} onRemove={onRemove} onUpdate={onUpdate} />
        <GlobalOptionSelector
          emptyText="No active global toppings found. Create reusable toppings from Admin > Addons."
          helper="Selected global toppings are copied into this combo when saved."
          onChange={onGlobalToppingChange}
          options={globalToppings}
          selectedIds={form.selectedGlobalToppingIds}
          title="Global Toppings"
        />
        <OptionEditor field="toppings" options={form.toppings} title="Custom Toppings" onAdd={onAdd} onRemove={onRemove} onUpdate={onUpdate} />
        <OptionEditor field="comboOptions" options={form.comboOptions} showDescription title="Combo sizes/options" onAdd={onAdd} onRemove={onRemove} onUpdate={onUpdate} />
      </div>
    </div>
  );
}

function OptionEditor({
  field,
  onAdd,
  onRemove,
  onUpdate,
  options,
  showDescription = false,
  title,
}: {
  field: OptionField;
  onAdd: (field: OptionField) => void;
  onRemove: (field: OptionField, index: number) => void;
  onUpdate: (
    field: OptionField,
    index: number,
    option: LocalizedOptionRow,
  ) => void;
  options: LocalizedOptionRow[];
  showDescription?: boolean;
  title: string;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h4 className="font-black leading-snug text-brand-ink">{title}</h4>
        <Button onClick={() => onAdd(field)} size="sm" type="button">
          <Plus className="h-4 w-4" />
          Add row
        </Button>
      </div>
      <div className="mt-3 grid gap-3">
        {options.length ? (
          options.map((option, index) => (
            <div className="grid gap-2 rounded-lg bg-brand-cream p-3 lg:grid-cols-[1fr_1fr_1fr_7rem_auto]" key={`${field}-${index}`}>
              <input className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold" onChange={(event) => onUpdate(field, index, { ...option, en: event.target.value, id: option.id || slugify(event.target.value) })} placeholder="Name EN" value={option.en} />
              <input className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold" onChange={(event) => onUpdate(field, index, { ...option, bn: event.target.value })} placeholder="Name BN" value={option.bn} />
              <input className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold" onChange={(event) => onUpdate(field, index, { ...option, id: slugify(event.target.value) })} placeholder="stable-id" value={option.id} />
              <input className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold" onChange={(event) => onUpdate(field, index, { ...option, price: event.target.value })} placeholder="Price" type="number" value={option.price} />
              <Button className="bg-brand-ink text-white hover:bg-brand-red" onClick={() => onRemove(field, index)} size="sm" type="button">
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
              {showDescription ? (
                <>
                  <input className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold lg:col-span-2" onChange={(event) => onUpdate(field, index, { ...option, descriptionEn: event.target.value })} placeholder="Description EN" value={option.descriptionEn ?? ""} />
                  <input className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold lg:col-span-3" onChange={(event) => onUpdate(field, index, { ...option, descriptionBn: event.target.value })} placeholder="Description BN" value={option.descriptionBn ?? ""} />
                </>
              ) : null}
            </div>
          ))
        ) : (
          <p className="rounded-lg bg-brand-cream p-3 text-sm font-bold leading-6 text-brand-muted">
            No {title.toLowerCase()} added.
          </p>
        )}
      </div>
    </div>
  );
}

function TextField({ label, onChange, step, type = "text", value }: { label: string; onChange: (value: string) => void; step?: string; type?: string; value: string; }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">{label}</span>
      <input className="h-12 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold leading-relaxed text-brand-ink outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10" onChange={(event) => onChange(event.target.value)} step={step} type={type} value={value} />
    </label>
  );
}

function TextArea({ label, onChange, value }: { label: string; onChange: (value: string) => void; value: string; }) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">{label}</span>
      <textarea className="min-h-28 rounded-lg border border-brand-line bg-white p-3 text-sm font-bold leading-7 text-brand-ink outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10" onChange={(event) => onChange(event.target.value)} value={value} />
    </label>
  );
}

function CheckField({ checked, label, onChange }: { checked: boolean; label: string; onChange: (value: boolean) => void; }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-brand-line bg-brand-cream p-3 text-sm font-black leading-relaxed text-brand-ink">
      {label}
      <input checked={checked} className="h-5 w-5 accent-brand-red" onChange={(event) => onChange(event.target.checked)} type="checkbox" />
    </label>
  );
}

function ComboImage({ combo }: { combo: AdminCombo }) {
  return (
    <SafeImage
      alt={combo.name.en}
      className="h-20 rounded-lg"
      sizes="5rem"
      src={combo.image}
    />
  );
}

function StatusPills({ combo }: { combo: AdminCombo }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <StatusPill active={combo.isAvailable} falseLabel="Unavailable" trueLabel="Available" />
      <StatusPill active={combo.isFeatured} falseLabel="Not featured" trueLabel="Featured" />
      <StatusPill active={combo.isPopular} falseLabel="Not popular" trueLabel="Popular" />
    </div>
  );
}

function StatusPill({ active, falseLabel, trueLabel }: { active: boolean; falseLabel: string; trueLabel: string; }) {
  return (
    <span className={cn("rounded-full px-3 py-1 text-xs font-black leading-relaxed", active ? "bg-brand-success/10 text-brand-success" : "bg-brand-cream text-brand-muted")}>
      {active ? trueLabel : falseLabel}
    </span>
  );
}

function FeedbackMessage({ tone = "success", value }: { tone?: "success" | "error"; value: string; }) {
  return (
    <p className={cn("m-4 flex items-start gap-2 rounded-lg p-3 text-sm font-bold leading-7", tone === "error" ? "border border-brand-red/20 bg-brand-red/5 text-brand-red" : "border border-brand-success/20 bg-brand-success/5 text-brand-success")}>
      {tone === "error" ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
      {value}
    </p>
  );
}

function comboToForm(
  combo: AdminCombo,
  globalAddons: AdminGlobalOption[],
  globalToppings: AdminGlobalOption[],
): ComboFormState {
  const addonSplit = splitChoicesByGlobalOptions(combo.addons, globalAddons);
  const toppingSplit = splitChoicesByGlobalOptions(combo.toppings, globalToppings);

  return {
    nameEn: combo.name.en,
    nameBn: combo.name.bn,
    slug: combo.slug,
    descriptionEn: combo.description.en,
    descriptionBn: combo.description.bn,
    image: combo.image,
    price: String(combo.price),
    compareAtPrice: combo.compareAtPrice ? String(combo.compareAtPrice) : "",
    discountLabelEn: combo.discountLabel?.en ?? "",
    discountLabelBn: combo.discountLabel?.bn ?? "",
    rating: combo.rating ? String(combo.rating) : "",
    prepTimeEn: combo.prepTime?.en ?? "",
    prepTimeBn: combo.prepTime?.bn ?? "",
    badgeEn: combo.badge?.en ?? "",
    badgeBn: combo.badge?.bn ?? "",
    isAvailable: combo.isAvailable,
    isFeatured: combo.isFeatured,
    isPopular: combo.isPopular,
    includedItems: combo.includedItems.map(includedItemToRow),
    selectedGlobalAddonIds: addonSplit.selectedIds,
    addons: addonSplit.customRows,
    selectedGlobalToppingIds: toppingSplit.selectedIds,
    toppings: toppingSplit.customRows,
    comboOptions: combo.comboOptions.map(comboOptionToRow),
    sortOrder: String(combo.sortOrder),
  };
}

function toComboInput(
  form: ComboFormState,
  globalAddons: AdminGlobalOption[],
  globalToppings: AdminGlobalOption[],
): AdminComboInput {
  return {
    name: { en: form.nameEn, bn: form.nameBn },
    slug: form.slug || slugify(form.nameEn),
    description: { en: form.descriptionEn, bn: form.descriptionBn },
    image: form.image.trim(),
    includedItems: form.includedItems.map(rowToIncludedItem).filter((item): item is FirestoreIncludedItem => Boolean(item)),
    price: Number(form.price),
    compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
    discountLabel: { en: form.discountLabelEn, bn: form.discountLabelBn },
    rating: form.rating ? Number(form.rating) : undefined,
    prepTime: { en: form.prepTimeEn, bn: form.prepTimeBn },
    badge: { en: form.badgeEn, bn: form.badgeBn },
    isAvailable: form.isAvailable,
    isFeatured: form.isFeatured,
    isPopular: form.isPopular,
    addons: combineGlobalAndCustomChoices(
      form.selectedGlobalAddonIds,
      globalAddons,
      form.addons,
    ),
    toppings: combineGlobalAndCustomChoices(
      form.selectedGlobalToppingIds,
      globalToppings,
      form.toppings,
    ),
    comboOptions: form.comboOptions.map(rowToComboOption).filter((option): option is ComboOption => Boolean(option)),
    sortOrder: Number(form.sortOrder),
  };
}

function createEmptyIncludedItem(): IncludedItemRow {
  return { id: "", slug: "", en: "", bn: "", quantity: "1", noteEn: "", noteBn: "" };
}

function createEmptyOption(field: OptionField): LocalizedOptionRow {
  return field === "comboOptions"
    ? { id: "", en: "", bn: "", price: "0", descriptionEn: "", descriptionBn: "" }
    : { id: "", en: "", bn: "", price: "" };
}

function includedItemToRow(item: FirestoreIncludedItem): IncludedItemRow {
  return {
    id: item.id ?? "",
    slug: item.slug ?? "",
    en: item.name.en,
    bn: item.name.bn,
    quantity: String(item.quantity),
    noteEn: item.note?.en ?? "",
    noteBn: item.note?.bn ?? "",
  };
}

function choiceToRow(option: MenuChoice): LocalizedOptionRow {
  return { id: option.id, en: option.name.en, bn: option.name.bn, price: String(option.price) };
}

function splitChoicesByGlobalOptions(
  choices: MenuChoice[],
  globalOptions: AdminGlobalOption[],
) {
  const activeGlobalIds = new Set(
    globalOptions
      .filter((option) => option.isActive)
      .map((option) => option.id),
  );
  const selectedIds: string[] = [];
  const customRows: LocalizedOptionRow[] = [];

  choices.forEach((choice) => {
    if (activeGlobalIds.has(choice.id)) {
      selectedIds.push(choice.id);
      return;
    }

    customRows.push(choiceToRow(choice));
  });

  return {
    selectedIds,
    customRows,
  };
}

function combineGlobalAndCustomChoices(
  selectedIds: string[],
  globalOptions: AdminGlobalOption[],
  customRows: LocalizedOptionRow[],
): MenuChoice[] {
  const customChoices = customRows
    .map(rowToMenuChoice)
    .filter((option): option is MenuChoice => Boolean(option));
  const customIds = new Set(customChoices.map((choice) => choice.id));
  const globalChoices = globalOptions
    .filter(
      (option) =>
        option.isActive &&
        selectedIds.includes(option.id) &&
        !customIds.has(option.id),
    )
    .map((option) => ({
      id: option.id,
      name: option.name,
      price: option.price,
    }));

  return [...globalChoices, ...customChoices];
}

function comboOptionToRow(option: ComboOption): LocalizedOptionRow {
  return { id: option.id, en: option.name.en, bn: option.name.bn, descriptionEn: option.description.en, descriptionBn: option.description.bn, price: String(option.price) };
}

function rowToIncludedItem(row: IncludedItemRow): FirestoreIncludedItem | null {
  const id = slugify(row.id || row.en);
  if (!id || !row.en.trim() || !row.bn.trim()) return null;

  const includedItem: FirestoreIncludedItem = {
    id,
    name: { en: row.en, bn: row.bn },
    quantity: Number(row.quantity) || 1,
  };

  const slug = row.slug ? slugify(row.slug) : "";

  if (slug) {
    includedItem.slug = slug;
  }

  if (row.noteEn || row.noteBn) {
    includedItem.note = { en: row.noteEn, bn: row.noteBn };
  }

  return includedItem;
}

function rowToMenuChoice(row: LocalizedOptionRow): MenuChoice | null {
  const id = slugify(row.id || row.en);
  if (!id || !row.en.trim() || !row.bn.trim()) return null;
  return { id, name: { en: row.en, bn: row.bn }, price: Number(row.price) || 0 };
}

function rowToComboOption(row: LocalizedOptionRow): ComboOption | null {
  const baseChoice = rowToMenuChoice(row);
  if (!baseChoice) return null;
  return {
    ...baseChoice,
    description: {
      en: row.descriptionEn?.trim() || row.en,
      bn: row.descriptionBn?.trim() || row.bn,
    },
  };
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function getComboDocumentId(combo: AdminCombo | null) {
  return combo?.docId || combo?.id || "";
}
