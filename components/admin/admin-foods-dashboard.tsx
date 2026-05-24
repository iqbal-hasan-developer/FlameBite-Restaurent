"use client";

/**
 * Admin food management dashboard.
 * Handles food list filters, create/edit modal state, global addon/topping
 * selection, customization rows, and Firebase Admin server-action calls.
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
  archiveFood,
  createFood,
  getAdminCategories,
  getAdminFoods,
  toggleFoodAvailability,
  toggleFoodFeatured,
  toggleFoodPopular,
  updateFood,
} from "@/app/actions/admin-foods";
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
  AdminFood,
  AdminFoodCategory,
  AdminFoodInput,
  AdminGlobalOption,
  ComboOption,
  MenuChoice,
  SpiceLevel,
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
type FoodFormMode = "create" | "edit";

type LocalizedOptionRow = {
  id: string;
  en: string;
  bn: string;
  price: string;
  descriptionEn?: string;
  descriptionBn?: string;
};

type OptionField = "spiceLevels" | "addons" | "toppings" | "comboOptions";

type FoodFormState = {
  nameEn: string;
  nameBn: string;
  slug: string;
  descriptionEn: string;
  descriptionBn: string;
  image: string;
  categoryId: AdminFoodCategory["id"];
  price: string;
  compareAtPrice: string;
  rating: string;
  prepTimeEn: string;
  prepTimeBn: string;
  badgeEn: string;
  badgeBn: string;
  isAvailable: boolean;
  isFeatured: boolean;
  isPopular: boolean;
  spiceLevels: LocalizedOptionRow[];
  selectedGlobalAddonIds: string[];
  addons: LocalizedOptionRow[];
  selectedGlobalToppingIds: string[];
  toppings: LocalizedOptionRow[];
  comboOptions: LocalizedOptionRow[];
  sortOrder: string;
};

const defaultCategoryId: AdminFoodCategory["id"] = "burger";

const emptyForm: FoodFormState = {
  nameEn: "",
  nameBn: "",
  slug: "",
  descriptionEn: "",
  descriptionBn: "",
  image: "",
  categoryId: defaultCategoryId,
  price: "",
  compareAtPrice: "",
  rating: "4.8",
  prepTimeEn: "15 min",
  prepTimeBn: "১৫ মিনিট",
  badgeEn: "",
  badgeBn: "",
  isAvailable: true,
  isFeatured: false,
  isPopular: false,
  spiceLevels: [],
  selectedGlobalAddonIds: [],
  addons: [],
  selectedGlobalToppingIds: [],
  toppings: [],
  comboOptions: [],
  sortOrder: "100",
};

export function AdminFoodsDashboard() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [foods, setFoods] = useState<AdminFood[]>([]);
  const [categories, setCategories] = useState<AdminFoodCategory[]>([]);
  const [globalAddons, setGlobalAddons] = useState<AdminGlobalOption[]>([]);
  const [globalToppings, setGlobalToppings] = useState<AdminGlobalOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | AdminFoodCategory["id"]>("all");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("all");
  const [highlightFilter, setHighlightFilter] = useState<HighlightFilter>("all");
  const [formMode, setFormMode] = useState<FoodFormMode>("create");
  const [formFood, setFormFood] = useState<AdminFood | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const loadFoods = useCallback(
    async (currentUser: User | null = user) => {
      if (!currentUser) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const idToken = await currentUser.getIdToken(true);
        const [foodsResult, categoriesResult, addonsResult, toppingsResult] =
          await Promise.all([
          getAdminFoods(idToken),
          getAdminCategories(idToken),
            getAdminAddons(idToken),
            getAdminToppings(idToken),
          ]);

        if (!foodsResult.success) {
          setError(foodsResult.error);
          return;
        }

        if (!categoriesResult.success) {
          setError(categoriesResult.error);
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

        setFoods(foodsResult.foods);
        setCategories(categoriesResult.categories);
        setGlobalAddons(addonsResult.options);
        setGlobalToppings(toppingsResult.options);
      } catch {
        setError("Foods could not be loaded. Please try again.");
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
        setFoods([]);
        setCategories([]);
        setGlobalAddons([]);
        setGlobalToppings([]);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const result = await getAdminFoods(idToken);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        await loadFoods(currentUser);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, [loadFoods]);

  const filteredFoods = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return foods.filter((food) => {
      const matchesSearch =
        !query ||
        food.name.en.toLowerCase().includes(query) ||
        food.name.bn.toLowerCase().includes(query) ||
        food.slug.toLowerCase().includes(query) ||
        food.categoryId.toLowerCase().includes(query);
      const matchesCategory =
        categoryFilter === "all" || food.categoryId === categoryFilter;
      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && food.isAvailable) ||
        (availabilityFilter === "unavailable" && !food.isAvailable);
      const matchesHighlight =
        highlightFilter === "all" ||
        (highlightFilter === "featured" && food.isFeatured) ||
        (highlightFilter === "popular" && food.isPopular);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAvailability &&
        matchesHighlight
      );
    });
  }, [availabilityFilter, categoryFilter, foods, highlightFilter, searchQuery]);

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
    setFormFood(null);
    setFormOpen(true);
  };

  const openEditForm = (food: AdminFood) => {
    setFormMode("edit");
    setFormFood(food);
    setFormOpen(true);
  };

  const handleSaveFood = async (form: FoodFormState) => {
    if (!user) {
      return;
    }

    setIsSaving(true);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      // Selected global options are copied into the food document alongside
      // manual rows, keeping each public menu item self-contained.
      const input = toFoodInput(form, globalAddons, globalToppings);
      const result =
        formMode === "create"
          ? await createFood(idToken, input)
          : await updateFood(idToken, formFood?.id ?? "", input);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setFoods((currentFoods) => {
        const exists = currentFoods.some((food) => food.id === result.food.id);

        return exists
          ? currentFoods.map((food) =>
              food.id === result.food.id ? result.food : food,
            )
          : [...currentFoods, result.food].sort(
              (a, b) => a.sortOrder - b.sortOrder,
            );
      });
      setFeedback(
        formMode === "create"
          ? "Food item created successfully."
          : "Food item updated successfully.",
      );
      setFormOpen(false);
    } catch {
      setError("Food could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (
    food: AdminFood,
    type: "availability" | "featured" | "popular",
  ) => {
    if (!user) {
      return;
    }

    const nextValue =
      type === "availability"
        ? !food.isAvailable
        : type === "featured"
          ? !food.isFeatured
          : !food.isPopular;

    setActionId(`${food.id}-${type}`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result =
        type === "availability"
          ? await toggleFoodAvailability(idToken, food.id, nextValue)
          : type === "featured"
            ? await toggleFoodFeatured(idToken, food.id, nextValue)
            : await toggleFoodPopular(idToken, food.id, nextValue);

      handleFoodActionResult(result, "Food status updated.");
    } catch {
      setError("Food could not be updated. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const handleArchive = async (food: AdminFood) => {
    if (!user || !window.confirm(`Archive ${food.name.en}?`)) {
      return;
    }

    setActionId(`${food.id}-archive`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await archiveFood(idToken, food.id);

      if (!result.success) {
        setError(result.error);
        return;
      }

      setFoods((currentFoods) =>
        currentFoods.filter((item) => item.id !== food.id),
      );
      setFeedback("Food archived. It will no longer appear on the public menu.");
    } catch {
      setError("Food could not be archived. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const handleFoodActionResult = (
    result: Awaited<ReturnType<typeof toggleFoodAvailability>>,
    successMessage: string,
  ) => {
    if (!result.success) {
      setError(result.error);
      return;
    }

    setFoods((currentFoods) =>
      currentFoods.map((food) =>
        food.id === result.food.id ? result.food : food,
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
      <AdminFoodLogin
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
            This email is not allowed to manage foods.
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
          eyebrow="Admin Foods"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Add, edit, archive, and control availability for Firestore menu foods."
          title="Manage Regular Food Items"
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
                    placeholder="Search food name, slug, or category..."
                    value={searchQuery}
                  />
                </label>
                <Button
                  disabled={isLoading}
                  onClick={() => loadFoods()}
                  type="button"
                  variant="secondary"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  Refresh
                </Button>
                <Button onClick={openCreateForm} type="button">
                  <Plus className="h-5 w-5" />
                  Add Food
                </Button>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <select
                  className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink"
                  onChange={(event) =>
                    setCategoryFilter(
                      event.target.value as "all" | AdminFoodCategory["id"],
                    )
                  }
                  value={categoryFilter}
                >
                  <option value="all">All categories</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name.en} / {category.name.bn}
                    </option>
                  ))}
                </select>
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

            <FoodTable
              actionId={actionId}
              categories={categories}
              foods={filteredFoods}
              onArchive={handleArchive}
              onEdit={openEditForm}
              onToggle={handleToggle}
            />

            {!filteredFoods.length && !isLoading ? (
              <div className="p-8 text-center">
                <h2 className="text-2xl font-black leading-[1.16] text-brand-ink">
                  No foods found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
                  Create a food item or adjust the current filters.
                </p>
              </div>
            ) : null}
          </Card>
        </motion.div>
      </motion.div>

      {formOpen ? (
        <FoodFormModal
          categories={categories}
          food={formFood}
          globalAddons={globalAddons}
          globalToppings={globalToppings}
          isSaving={isSaving}
          mode={formMode}
          onClose={() => setFormOpen(false)}
          onSave={handleSaveFood}
          totalFoods={foods.length}
        />
      ) : null}
    </Section>
  );
}

function AdminFoodLogin({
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
            Food management login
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

function FoodTable({
  actionId,
  categories,
  foods,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  categories: AdminFoodCategory[];
  foods: AdminFood[];
  onArchive: (food: AdminFood) => void;
  onEdit: (food: AdminFood) => void;
  onToggle: (
    food: AdminFood,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[72rem] text-left">
          <thead className="bg-brand-cream text-xs font-black uppercase leading-relaxed text-brand-muted">
            <tr>
              <th className="px-4 py-3">Food</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Sort</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {foods.map((food) => (
              <FoodRow
                actionId={actionId}
                categories={categories}
                food={food}
                key={food.id}
                onArchive={onArchive}
                onEdit={onEdit}
                onToggle={onToggle}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-4 lg:hidden">
        {foods.map((food) => (
          <FoodMobileCard
            actionId={actionId}
            categories={categories}
            food={food}
            key={food.id}
            onArchive={onArchive}
            onEdit={onEdit}
            onToggle={onToggle}
          />
        ))}
      </div>
    </>
  );
}

function FoodRow({
  actionId,
  categories,
  food,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  categories: AdminFoodCategory[];
  food: AdminFood;
  onArchive: (food: AdminFood) => void;
  onEdit: (food: AdminFood) => void;
  onToggle: (
    food: AdminFood,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  return (
    <tr className="align-top">
      <td className="px-4 py-4">
        <div className="grid grid-cols-[4.5rem_1fr] gap-3">
          <FoodImage food={food} />
          <div>
            <p className="font-black leading-snug text-brand-ink">{food.name.en}</p>
            <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
              {food.name.bn}
            </p>
            <p className="mt-1 text-xs font-bold leading-5 text-brand-orange">
              {food.slug}
            </p>
          </div>
        </div>
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-ink">
        {getCategoryLabel(categories, food.categoryId)}
      </td>
      <td className="px-4 py-4">
        <p className="font-black leading-snug text-brand-red">
          {formatPrice(food.price, "en")}
        </p>
        {food.compareAtPrice ? (
          <p className="text-xs font-bold leading-5 text-brand-muted line-through">
            {formatPrice(food.compareAtPrice, "en")}
          </p>
        ) : null}
      </td>
      <td className="px-4 py-4">
        <StatusPills food={food} />
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-muted">
        {food.sortOrder}
      </td>
      <td className="px-4 py-4">
        <FoodActions
          actionId={actionId}
          food={food}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </td>
    </tr>
  );
}

function FoodMobileCard({
  actionId,
  categories,
  food,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  categories: AdminFoodCategory[];
  food: AdminFood;
  onArchive: (food: AdminFood) => void;
  onEdit: (food: AdminFood) => void;
  onToggle: (
    food: AdminFood,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-4">
      <div className="grid grid-cols-[5rem_1fr] gap-3">
        <FoodImage food={food} />
        <div>
          <p className="font-black leading-snug text-brand-ink">{food.name.en}</p>
          <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
            {food.name.bn}
          </p>
          <p className="mt-2 text-sm font-black leading-6 text-brand-red">
            {formatPrice(food.price, "en")}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm font-black leading-6 text-brand-ink">
        {getCategoryLabel(categories, food.categoryId)}
      </p>
      <StatusPills food={food} />
      <div className="mt-4">
        <FoodActions
          actionId={actionId}
          food={food}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </div>
    </div>
  );
}

function FoodActions({
  actionId,
  food,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  food: AdminFood;
  onArchive: (food: AdminFood) => void;
  onEdit: (food: AdminFood) => void;
  onToggle: (
    food: AdminFood,
    type: "availability" | "featured" | "popular",
  ) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => onEdit(food)} size="sm" type="button">
        <Edit className="h-4 w-4" />
        Edit
      </Button>
      <Button
        onClick={() => onToggle(food, "availability")}
        size="sm"
        type="button"
        variant="secondary"
      >
        {actionId === `${food.id}-availability` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : food.isAvailable ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
        {food.isAvailable ? "Disable" : "Enable"}
      </Button>
      <IconToggle
        active={food.isFeatured}
        loading={actionId === `${food.id}-featured`}
        onClick={() => onToggle(food, "featured")}
      >
        Featured
      </IconToggle>
      <IconToggle
        active={food.isPopular}
        loading={actionId === `${food.id}-popular`}
        onClick={() => onToggle(food, "popular")}
      >
        Popular
      </IconToggle>
      <Button
        className="bg-brand-ink text-white hover:bg-brand-red"
        onClick={() => onArchive(food)}
        size="sm"
        type="button"
      >
        {actionId === `${food.id}-archive` ? (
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

function FoodFormModal({
  categories,
  food,
  globalAddons,
  globalToppings,
  isSaving,
  mode,
  onClose,
  onSave,
  totalFoods,
}: {
  categories: AdminFoodCategory[];
  food: AdminFood | null;
  globalAddons: AdminGlobalOption[];
  globalToppings: AdminGlobalOption[];
  isSaving: boolean;
  mode: FoodFormMode;
  onClose: () => void;
  onSave: (form: FoodFormState) => void;
  totalFoods: number;
}) {
  const selectableCategories = useMemo(() => {
    const activeCategories = categories.filter((category) => category.isActive);

    if (!food || activeCategories.some((category) => category.id === food.categoryId)) {
      return activeCategories;
    }

    const currentInactiveCategory = categories.find(
      (category) => category.id === food.categoryId,
    );

    return currentInactiveCategory
      ? [...activeCategories, currentInactiveCategory]
      : activeCategories;
  }, [categories, food]);
  const [form, setForm] = useState<FoodFormState>(() =>
    food
      ? foodToForm(food, globalAddons, globalToppings)
      : {
          ...emptyForm,
          categoryId:
            categories.find((category) => category.isActive)?.id ??
            defaultCategoryId,
          sortOrder: String((totalFoods + 1) * 10),
        },
  );

  const updateForm = <Key extends keyof FoodFormState>(
    field: Key,
    value: FoodFormState[Key],
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === "nameEn" && !current.slug
        ? { slug: slugify(String(value)) }
        : {}),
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
              {mode === "create" ? "Add Food" : "Edit Food"}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-[1.16] text-brand-ink">
              {mode === "create" ? "Create regular food item" : form.nameEn}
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
          <TextField
            label="English name"
            onChange={(value) => updateForm("nameEn", value)}
            value={form.nameEn}
          />
          <TextField
            label="Bangla name"
            onChange={(value) => updateForm("nameBn", value)}
            value={form.nameBn}
          />
          <TextField
            label="Slug"
            onChange={(value) => updateForm("slug", slugify(value))}
            value={form.slug}
          />
          <label className="grid gap-2">
            <span className="text-sm font-black leading-relaxed text-brand-ink">
              Category
            </span>
            <select
              className="h-12 rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink"
              onChange={(event) =>
                updateForm(
                  "categoryId",
                  event.target.value as AdminFoodCategory["id"],
                )
              }
              value={form.categoryId}
            >
              {selectableCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name.en} / {category.name.bn}
                  {category.isActive ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </label>
          <TextArea
            label="English description"
            onChange={(value) => updateForm("descriptionEn", value)}
            value={form.descriptionEn}
          />
          <TextArea
            label="Bangla description"
            onChange={(value) => updateForm("descriptionBn", value)}
            value={form.descriptionBn}
          />
          <div className="md:col-span-2">
            <ImageUrlField
              helperText="Use a direct image URL. Recommended size: 800x800 px, JPG/PNG/WEBP."
              label="Image URL"
              onChange={(value) => updateForm("image", value)}
              previewAlt={form.nameEn || "Food image preview"}
              value={form.image}
            />
          </div>
          <TextField
            label="Price"
            onChange={(value) => updateForm("price", value)}
            type="number"
            value={form.price}
          />
          <TextField
            label="Compare at price"
            onChange={(value) => updateForm("compareAtPrice", value)}
            type="number"
            value={form.compareAtPrice}
          />
          <TextField
            label="Rating"
            onChange={(value) => updateForm("rating", value)}
            step="0.1"
            type="number"
            value={form.rating}
          />
          <TextField
            label="Sort order"
            onChange={(value) => updateForm("sortOrder", value)}
            type="number"
            value={form.sortOrder}
          />
          <TextField
            label="Prep time EN"
            onChange={(value) => updateForm("prepTimeEn", value)}
            value={form.prepTimeEn}
          />
          <TextField
            label="Prep time BN"
            onChange={(value) => updateForm("prepTimeBn", value)}
            value={form.prepTimeBn}
          />
          <TextField
            label="Badge EN"
            onChange={(value) => updateForm("badgeEn", value)}
            value={form.badgeEn}
          />
          <TextField
            label="Badge BN"
            onChange={(value) => updateForm("badgeBn", value)}
            value={form.badgeBn}
          />
          <div className="grid gap-3 md:col-span-2 md:grid-cols-3">
            <CheckField
              checked={form.isAvailable}
              label="Available"
              onChange={(value) => updateForm("isAvailable", value)}
            />
            <CheckField
              checked={form.isFeatured}
              label="Featured"
              onChange={(value) => updateForm("isFeatured", value)}
            />
            <CheckField
              checked={form.isPopular}
              label="Popular"
              onChange={(value) => updateForm("isPopular", value)}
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
              {mode === "create" ? "Create Food" : "Save Changes"}
            </Button>
          </div>
        </form>
      </motion.div>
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
  form: FoodFormState;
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
      <div>
        <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
          Customization Options
        </p>
        <h3 className="mt-1 text-xl font-black leading-snug text-brand-ink">
          Make this food customizable
        </h3>
        <p className="mt-2 text-sm leading-7 text-brand-muted">
          Add spice levels, paid addons, toppings, or meal upgrades. Empty
          sections keep the food simple.
        </p>
      </div>
      <div className="mt-4 grid gap-4">
        <OptionEditor
          field="spiceLevels"
          helper="Spice levels do not add extra price in the current customer UI."
          options={form.spiceLevels}
          title="Spice levels"
          onAdd={onAdd}
          onRemove={onRemove}
          onUpdate={onUpdate}
        />
        <GlobalOptionSelector
          emptyText="No active global addons found. Create reusable addons from Admin > Addons."
          helper="Selected global addons are copied into this food when saved."
          onChange={onGlobalAddonChange}
          options={globalAddons}
          selectedIds={form.selectedGlobalAddonIds}
          title="Global Addons"
        />
        <OptionEditor
          field="addons"
          options={form.addons}
          title="Custom Addons"
          onAdd={onAdd}
          onRemove={onRemove}
          onUpdate={onUpdate}
        />
        <GlobalOptionSelector
          emptyText="No active global toppings found. Create reusable toppings from Admin > Addons."
          helper="Selected global toppings are copied into this food when saved."
          onChange={onGlobalToppingChange}
          options={globalToppings}
          selectedIds={form.selectedGlobalToppingIds}
          title="Global Toppings"
        />
        <OptionEditor
          field="toppings"
          options={form.toppings}
          title="Custom Toppings"
          onAdd={onAdd}
          onRemove={onRemove}
          onUpdate={onUpdate}
        />
        <OptionEditor
          field="comboOptions"
          helper="Combo option description is shown in the customer detail modal."
          options={form.comboOptions}
          showDescription
          title="Combo options"
          onAdd={onAdd}
          onRemove={onRemove}
          onUpdate={onUpdate}
        />
      </div>
    </div>
  );
}

function OptionEditor({
  field,
  helper,
  onAdd,
  onRemove,
  onUpdate,
  options,
  showDescription = false,
  title,
}: {
  field: OptionField;
  helper?: string;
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
        <div>
          <h4 className="font-black leading-snug text-brand-ink">{title}</h4>
          {helper ? (
            <p className="mt-1 text-xs font-bold leading-5 text-brand-muted">
              {helper}
            </p>
          ) : null}
        </div>
        <Button onClick={() => onAdd(field)} size="sm" type="button">
          <Plus className="h-4 w-4" />
          Add row
        </Button>
      </div>
      <div className="mt-3 grid gap-3">
        {options.length ? (
          options.map((option, index) => (
            <div
              className="grid gap-2 rounded-lg bg-brand-cream p-3 lg:grid-cols-[1fr_1fr_1fr_7rem_auto]"
              key={`${field}-${index}`}
            >
              <input
                className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink outline-none focus:border-brand-red"
                onChange={(event) =>
                  onUpdate(field, index, {
                    ...option,
                    en: event.target.value,
                    id: option.id || slugify(event.target.value),
                  })
                }
                placeholder="Name EN"
                value={option.en}
              />
              <input
                className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink outline-none focus:border-brand-red"
                onChange={(event) =>
                  onUpdate(field, index, { ...option, bn: event.target.value })
                }
                placeholder="Name BN"
                value={option.bn}
              />
              <input
                className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink outline-none focus:border-brand-red"
                onChange={(event) =>
                  onUpdate(field, index, {
                    ...option,
                    id: slugify(event.target.value),
                  })
                }
                placeholder="stable-id"
                value={option.id}
              />
              <input
                className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink outline-none focus:border-brand-red"
                disabled={field === "spiceLevels"}
                onChange={(event) =>
                  onUpdate(field, index, {
                    ...option,
                    price: event.target.value,
                  })
                }
                placeholder="Price"
                type="number"
                value={field === "spiceLevels" ? "0" : option.price}
              />
              <Button
                className="bg-brand-ink text-white hover:bg-brand-red"
                onClick={() => onRemove(field, index)}
                size="sm"
                type="button"
              >
                <Trash2 className="h-4 w-4" />
                Remove
              </Button>
              {showDescription ? (
                <>
                  <input
                    className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink outline-none focus:border-brand-red lg:col-span-2"
                    onChange={(event) =>
                      onUpdate(field, index, {
                        ...option,
                        descriptionEn: event.target.value,
                      })
                    }
                    placeholder="Description EN"
                    value={option.descriptionEn ?? ""}
                  />
                  <input
                    className="h-11 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold text-brand-ink outline-none focus:border-brand-red lg:col-span-3"
                    onChange={(event) =>
                      onUpdate(field, index, {
                        ...option,
                        descriptionBn: event.target.value,
                      })
                    }
                    placeholder="Description BN"
                    value={option.descriptionBn ?? ""}
                  />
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

function TextField({
  label,
  onChange,
  step,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  step?: string;
  type?: string;
  value: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <input
        className="h-12 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold leading-relaxed text-brand-ink outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
        onChange={(event) => onChange(event.target.value)}
        step={step}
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
        className="min-h-28 rounded-lg border border-brand-line bg-white p-3 text-sm font-bold leading-7 text-brand-ink outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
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

function FoodImage({ food }: { food: AdminFood }) {
  return (
    <SafeImage
      alt={food.name.en}
      className="h-20 rounded-lg"
      sizes="5rem"
      src={food.image}
    />
  );
}

function StatusPills({ food }: { food: AdminFood }) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      <StatusPill active={food.isAvailable} falseLabel="Unavailable" trueLabel="Available" />
      <StatusPill active={food.isFeatured} falseLabel="Not featured" trueLabel="Featured" />
      <StatusPill active={food.isPopular} falseLabel="Not popular" trueLabel="Popular" />
    </div>
  );
}

function StatusPill({
  active,
  falseLabel,
  trueLabel,
}: {
  active: boolean;
  falseLabel: string;
  trueLabel: string;
}) {
  return (
    <span
      className={cn(
        "rounded-full px-3 py-1 text-xs font-black leading-relaxed",
        active ? "bg-brand-success/10 text-brand-success" : "bg-brand-cream text-brand-muted",
      )}
    >
      {active ? trueLabel : falseLabel}
    </span>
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
        "m-4 flex items-start gap-2 rounded-lg p-3 text-sm font-bold leading-7",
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

function foodToForm(
  food: AdminFood,
  globalAddons: AdminGlobalOption[],
  globalToppings: AdminGlobalOption[],
): FoodFormState {
  const addonSplit = splitChoicesByGlobalOptions(food.addons, globalAddons);
  const toppingSplit = splitChoicesByGlobalOptions(food.toppings, globalToppings);

  return {
    nameEn: food.name.en,
    nameBn: food.name.bn,
    slug: food.slug,
    descriptionEn: food.description.en,
    descriptionBn: food.description.bn,
    image: food.image,
    categoryId: food.categoryId,
    price: String(food.price),
    compareAtPrice: food.compareAtPrice ? String(food.compareAtPrice) : "",
    rating: food.rating ? String(food.rating) : "",
    prepTimeEn: food.prepTime?.en ?? "",
    prepTimeBn: food.prepTime?.bn ?? "",
    badgeEn: food.badge?.en ?? "",
    badgeBn: food.badge?.bn ?? "",
    isAvailable: food.isAvailable,
    isFeatured: food.isFeatured,
    isPopular: food.isPopular,
    spiceLevels: food.spiceLevels.map(spiceLevelToRow),
    selectedGlobalAddonIds: addonSplit.selectedIds,
    addons: addonSplit.customRows,
    selectedGlobalToppingIds: toppingSplit.selectedIds,
    toppings: toppingSplit.customRows,
    comboOptions: food.comboOptions.map(comboOptionToRow),
    sortOrder: String(food.sortOrder),
  };
}

function toFoodInput(
  form: FoodFormState,
  globalAddons: AdminGlobalOption[],
  globalToppings: AdminGlobalOption[],
): AdminFoodInput {
  return {
    name: {
      en: form.nameEn,
      bn: form.nameBn,
    },
    slug: form.slug || slugify(form.nameEn),
    description: {
      en: form.descriptionEn,
      bn: form.descriptionBn,
    },
    image: form.image.trim(),
    categoryId: form.categoryId,
    price: Number(form.price),
    compareAtPrice: form.compareAtPrice
      ? Number(form.compareAtPrice)
      : undefined,
    rating: form.rating ? Number(form.rating) : undefined,
    prepTime: {
      en: form.prepTimeEn,
      bn: form.prepTimeBn,
    },
    badge: {
      en: form.badgeEn,
      bn: form.badgeBn,
    },
    isAvailable: form.isAvailable,
    isFeatured: form.isFeatured,
    isPopular: form.isPopular,
    spiceLevels: form.spiceLevels
      .map(rowToSpiceLevel)
      .filter((option): option is SpiceLevel => Boolean(option)),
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
    comboOptions: form.comboOptions
      .map(rowToComboOption)
      .filter((option): option is ComboOption => Boolean(option)),
    sortOrder: Number(form.sortOrder),
  };
}

function createEmptyOption(field: OptionField): LocalizedOptionRow {
  if (field === "spiceLevels") {
    return {
      id: "",
      en: "",
      bn: "",
      price: "0",
    };
  }

  if (field === "comboOptions") {
    return {
      id: "",
      en: "",
      bn: "",
      descriptionEn: "",
      descriptionBn: "",
      price: "0",
    };
  }

  return {
    id: "",
    en: "",
    bn: "",
    price: "",
  };
}

function spiceLevelToRow(option: SpiceLevel): LocalizedOptionRow {
  return {
    id: option.id,
    en: option.label.en,
    bn: option.label.bn,
    price: "0",
  };
}

function choiceToRow(option: MenuChoice): LocalizedOptionRow {
  return {
    id: option.id,
    en: option.name.en,
    bn: option.name.bn,
    price: String(option.price),
  };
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
  return {
    id: option.id,
    en: option.name.en,
    bn: option.name.bn,
    descriptionEn: option.description.en,
    descriptionBn: option.description.bn,
    price: String(option.price),
  };
}

function rowToSpiceLevel(row: LocalizedOptionRow): SpiceLevel | null {
  const id = slugify(row.id || row.en);

  if (!id || !row.en.trim() || !row.bn.trim()) {
    return null;
  }

  return {
    id,
    label: {
      en: row.en,
      bn: row.bn,
    },
  };
}

function rowToMenuChoice(row: LocalizedOptionRow): MenuChoice | null {
  const id = slugify(row.id || row.en);

  if (!id || !row.en.trim() || !row.bn.trim()) {
    return null;
  }

  return {
    id,
    name: {
      en: row.en,
      bn: row.bn,
    },
    price: Number(row.price) || 0,
  };
}

function rowToComboOption(row: LocalizedOptionRow): ComboOption | null {
  const baseChoice = rowToMenuChoice(row);

  if (!baseChoice) {
    return null;
  }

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

function getCategoryLabel(
  categories: AdminFoodCategory[],
  categoryId: AdminFoodCategory["id"],
) {
  const category = categories.find((item) => item.id === categoryId);

  return category
    ? `${category.name.en} / ${category.name.bn}${
        category.isActive ? "" : " (inactive)"
      }`
    : categoryId;
}
