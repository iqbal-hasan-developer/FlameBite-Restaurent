"use client";

/**
 * Admin global addon/topping dashboard.
 * Global options are reusable source records; selected options are copied into
 * food/combo documents so public menu and cart stay self-contained.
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
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  archiveAddon,
  archiveTopping,
  createAddon,
  createTopping,
  getAdminAddons,
  getAdminToppings,
  toggleAddonActive,
  toggleToppingActive,
  updateAddon,
  updateTopping,
} from "@/app/actions/admin-options";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format-price";
import type {
  AdminGlobalOption,
  AdminGlobalOptionInput,
  AdminGlobalOptionResult,
} from "@/types/menu";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

type AuthState = "checking" | "signedOut" | "authorized" | "unauthorized";
type OptionType = "addon" | "topping";
type ActiveFilter = "all" | "active" | "inactive";
type OptionFormMode = "create" | "edit";

type OptionFormState = {
  nameEn: string;
  nameBn: string;
  id: string;
  slug: string;
  price: string;
  sortOrder: string;
  isActive: boolean;
};

const emptyForm: OptionFormState = {
  nameEn: "",
  nameBn: "",
  id: "",
  slug: "",
  price: "",
  sortOrder: "100",
  isActive: true,
};

export function AdminAddonsDashboard() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [addons, setAddons] = useState<AdminGlobalOption[]>([]);
  const [toppings, setToppings] = useState<AdminGlobalOption[]>([]);
  const [activeType, setActiveType] = useState<OptionType>("addon");
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [formMode, setFormMode] = useState<OptionFormMode>("create");
  const [formOption, setFormOption] = useState<AdminGlobalOption | null>(null);
  const [formType, setFormType] = useState<OptionType>("addon");
  const [formOpen, setFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const loadOptions = useCallback(
    async (currentUser: User | null = user) => {
      if (!currentUser) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const idToken = await currentUser.getIdToken(true);
        const [addonsResult, toppingsResult] = await Promise.all([
          getAdminAddons(idToken),
          getAdminToppings(idToken),
        ]);

        if (!addonsResult.success) {
          setError(addonsResult.error);
          return;
        }

        if (!toppingsResult.success) {
          setError(toppingsResult.error);
          return;
        }

        setAddons(addonsResult.options);
        setToppings(toppingsResult.options);
      } catch {
        setError("Options could not be loaded. Please try again.");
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
        setAddons([]);
        setToppings([]);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const result = await getAdminAddons(idToken);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        await loadOptions(currentUser);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, [loadOptions]);

  const activeOptions = activeType === "addon" ? addons : toppings;
  const filteredOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return activeOptions.filter((option) => {
      const matchesSearch =
        !query ||
        option.name.en.toLowerCase().includes(query) ||
        option.name.bn.toLowerCase().includes(query) ||
        option.id.toLowerCase().includes(query) ||
        option.slug.toLowerCase().includes(query);
      const matchesActive =
        activeFilter === "all" ||
        (activeFilter === "active" && option.isActive) ||
        (activeFilter === "inactive" && !option.isActive);

      return matchesSearch && matchesActive;
    });
  }, [activeFilter, activeOptions, searchQuery]);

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

  const openCreateForm = (type: OptionType = activeType) => {
    setFormMode("create");
    setFormType(type);
    setFormOption(null);
    setFormOpen(true);
  };

  const openEditForm = (type: OptionType, option: AdminGlobalOption) => {
    setFormMode("edit");
    setFormType(type);
    setFormOption(option);
    setFormOpen(true);
  };

  const handleSaveOption = async (form: OptionFormState) => {
    if (!user) {
      return;
    }

    setIsSaving(true);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const input = toOptionInput(form);
      const result =
        formType === "addon"
          ? formMode === "create"
            ? await createAddon(idToken, input)
            : await updateAddon(idToken, formOption?.docId ?? "", input)
          : formMode === "create"
            ? await createTopping(idToken, input)
            : await updateTopping(idToken, formOption?.docId ?? "", input);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertOption(formType, result);
      setFeedback(
        `${getOptionLabel(formType)} ${
          formMode === "create" ? "created" : "updated"
        } successfully.`,
      );
      setFormOpen(false);
    } catch {
      setError(`${getOptionLabel(formType)} could not be saved. Please try again.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (type: OptionType, option: AdminGlobalOption) => {
    if (!user) {
      return;
    }

    if (
      option.isActive &&
      !window.confirm(
        "Deactivate this option? Foods or combos using it may keep their saved copy, but it will not appear for new assignments.",
      )
    ) {
      return;
    }

    setActionId(`${type}-${option.docId}-active`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result =
        type === "addon"
          ? await toggleAddonActive(idToken, option.docId, !option.isActive)
          : await toggleToppingActive(idToken, option.docId, !option.isActive);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertOption(type, result);
      setFeedback(
        `${getOptionLabel(type)} ${
          result.option.isActive ? "activated" : "deactivated"
        }.`,
      );
    } catch {
      setError(`${getOptionLabel(type)} could not be updated. Please try again.`);
    } finally {
      setActionId("");
    }
  };

  const handleArchive = async (type: OptionType, option: AdminGlobalOption) => {
    if (
      !user ||
      !window.confirm(
        `Archive ${option.name.en}? Foods or combos using this option may keep their saved copy, but this option will no longer appear for new assignments.`,
      )
    ) {
      return;
    }

    setActionId(`${type}-${option.docId}-archive`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result =
        type === "addon"
          ? await archiveAddon(idToken, option.docId)
          : await archiveTopping(idToken, option.docId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertOption(type, result);
      setFeedback(`${getOptionLabel(type)} archived. It is now inactive.`);
    } catch {
      setError(`${getOptionLabel(type)} could not be archived. Please try again.`);
    } finally {
      setActionId("");
    }
  };

  const upsertOption = (type: OptionType, result: AdminGlobalOptionResult) => {
    if (!result.success) {
      setError(result.error);
      return;
    }

    const setter = type === "addon" ? setAddons : setToppings;

    setter((currentOptions) => {
      const exists = currentOptions.some(
        (option) => option.docId === result.option.docId,
      );
      const nextOptions = exists
        ? currentOptions.map((option) =>
            option.docId === result.option.docId ? result.option : option,
          )
        : [...currentOptions, result.option];

      return nextOptions.sort((a, b) => a.sortOrder - b.sortOrder);
    });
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
      <AdminOptionLogin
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
            This email is not allowed to manage addons and toppings.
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
          eyebrow="Admin Addons"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Create reusable customization options once and attach them to foods or combo deals."
          title="Manage Addons & Toppings"
        />

        <motion.div className="mt-6" variants={fadeUp}>
          <Card className="overflow-hidden">
            <div className="border-b border-brand-line bg-white p-4">
              <div className="mb-4 grid grid-cols-2 gap-2 rounded-lg bg-brand-cream p-1">
                <TabButton
                  active={activeType === "addon"}
                  label={`Addons (${addons.length})`}
                  onClick={() => setActiveType("addon")}
                />
                <TabButton
                  active={activeType === "topping"}
                  label={`Toppings (${toppings.length})`}
                  onClick={() => setActiveType("topping")}
                />
              </div>
              <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
                <label className="relative">
                  <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                  <input
                    className="h-12 w-full rounded-lg border border-brand-line bg-brand-cream pl-11 pr-4 text-sm font-bold leading-relaxed text-brand-ink outline-none transition placeholder:text-brand-muted/70 focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={`Search ${getOptionLabel(activeType).toLowerCase()} name, ID, or slug...`}
                    value={searchQuery}
                  />
                </label>
                <Button
                  disabled={isLoading}
                  onClick={() => loadOptions()}
                  type="button"
                  variant="secondary"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  Refresh
                </Button>
                <Button onClick={() => openCreateForm()} type="button">
                  <Plus className="h-5 w-5" />
                  Add {getOptionLabel(activeType)}
                </Button>
              </div>
              <select
                className="mt-4 h-11 w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink sm:max-w-xs"
                onChange={(event) =>
                  setActiveFilter(event.target.value as ActiveFilter)
                }
                value={activeFilter}
              >
                <option value="all">All options</option>
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>
              </select>
            </div>

            {error ? <FeedbackMessage tone="error" value={error} /> : null}
            {feedback ? <FeedbackMessage value={feedback} /> : null}

            <OptionTable
              actionId={actionId}
              onArchive={handleArchive}
              onEdit={openEditForm}
              onToggle={handleToggle}
              options={filteredOptions}
              type={activeType}
            />

            {!filteredOptions.length && !isLoading ? (
              <div className="p-8 text-center">
                <SlidersHorizontal className="mx-auto h-10 w-10 text-brand-orange" />
                <h2 className="mt-3 text-2xl font-black leading-[1.16] text-brand-ink">
                  No {activeType === "addon" ? "addons" : "toppings"} found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
                  Create an option or adjust the current filters.
                </p>
              </div>
            ) : null}
          </Card>
        </motion.div>
      </motion.div>

      {formOpen ? (
        <OptionFormModal
          isSaving={isSaving}
          mode={formMode}
          onClose={() => setFormOpen(false)}
          onSave={handleSaveOption}
          option={formOption}
          totalOptions={formType === "addon" ? addons.length : toppings.length}
          type={formType}
        />
      ) : null}
    </Section>
  );
}

function AdminOptionLogin({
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
            Addon management login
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

function OptionTable({
  actionId,
  onArchive,
  onEdit,
  onToggle,
  options,
  type,
}: {
  actionId: string;
  onArchive: (type: OptionType, option: AdminGlobalOption) => void;
  onEdit: (type: OptionType, option: AdminGlobalOption) => void;
  onToggle: (type: OptionType, option: AdminGlobalOption) => void;
  options: AdminGlobalOption[];
  type: OptionType;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[64rem] text-left">
          <thead className="bg-brand-cream text-xs font-black uppercase leading-relaxed text-brand-muted">
            <tr>
              <th className="px-4 py-3">Option</th>
              <th className="px-4 py-3">Stable ID</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Sort</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {options.map((option) => (
              <OptionRow
                actionId={actionId}
                key={option.docId}
                onArchive={onArchive}
                onEdit={onEdit}
                onToggle={onToggle}
                option={option}
                type={type}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-4 lg:hidden">
        {options.map((option) => (
          <OptionMobileCard
            actionId={actionId}
            key={option.docId}
            onArchive={onArchive}
            onEdit={onEdit}
            onToggle={onToggle}
            option={option}
            type={type}
          />
        ))}
      </div>
    </>
  );
}

function OptionRow({
  actionId,
  onArchive,
  onEdit,
  onToggle,
  option,
  type,
}: {
  actionId: string;
  onArchive: (type: OptionType, option: AdminGlobalOption) => void;
  onEdit: (type: OptionType, option: AdminGlobalOption) => void;
  onToggle: (type: OptionType, option: AdminGlobalOption) => void;
  option: AdminGlobalOption;
  type: OptionType;
}) {
  return (
    <tr className="align-top">
      <td className="px-4 py-4">
        <OptionIdentity option={option} />
      </td>
      <td className="px-4 py-4">
        <p className="text-sm font-black leading-6 text-brand-ink">{option.id}</p>
        <p className="text-xs font-bold leading-5 text-brand-orange">{option.slug}</p>
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-red">
        {formatPrice(option.price, "en")}
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-muted">
        {option.sortOrder}
      </td>
      <td className="px-4 py-4">
        <StatusPill active={option.isActive} />
      </td>
      <td className="px-4 py-4">
        <OptionActions
          actionId={actionId}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
          option={option}
          type={type}
        />
      </td>
    </tr>
  );
}

function OptionMobileCard({
  actionId,
  onArchive,
  onEdit,
  onToggle,
  option,
  type,
}: {
  actionId: string;
  onArchive: (type: OptionType, option: AdminGlobalOption) => void;
  onEdit: (type: OptionType, option: AdminGlobalOption) => void;
  onToggle: (type: OptionType, option: AdminGlobalOption) => void;
  option: AdminGlobalOption;
  type: OptionType;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-4">
      <OptionIdentity option={option} />
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-bold leading-5 text-brand-muted">
        <InfoBox label="ID" value={option.id} />
        <InfoBox label="Price" value={formatPrice(option.price, "en")} />
        <InfoBox label="Sort" value={String(option.sortOrder)} />
      </div>
      <div className="mt-3">
        <StatusPill active={option.isActive} />
      </div>
      <div className="mt-4">
        <OptionActions
          actionId={actionId}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
          option={option}
          type={type}
        />
      </div>
    </div>
  );
}

function OptionIdentity({ option }: { option: AdminGlobalOption }) {
  return (
    <div>
      <p className="font-black leading-snug text-brand-ink">{option.name.en}</p>
      <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
        {option.name.bn}
      </p>
    </div>
  );
}

function OptionActions({
  actionId,
  onArchive,
  onEdit,
  onToggle,
  option,
  type,
}: {
  actionId: string;
  onArchive: (type: OptionType, option: AdminGlobalOption) => void;
  onEdit: (type: OptionType, option: AdminGlobalOption) => void;
  onToggle: (type: OptionType, option: AdminGlobalOption) => void;
  option: AdminGlobalOption;
  type: OptionType;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => onEdit(type, option)} size="sm" type="button">
        <Edit className="h-4 w-4" />
        Edit
      </Button>
      <Button
        onClick={() => onToggle(type, option)}
        size="sm"
        type="button"
        variant="secondary"
      >
        {actionId === `${type}-${option.docId}-active` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : option.isActive ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
        {option.isActive ? "Deactivate" : "Activate"}
      </Button>
      <Button
        className="bg-brand-ink text-white hover:bg-brand-red"
        onClick={() => onArchive(type, option)}
        size="sm"
        type="button"
      >
        {actionId === `${type}-${option.docId}-archive` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
        Archive
      </Button>
    </div>
  );
}

function OptionFormModal({
  isSaving,
  mode,
  onClose,
  onSave,
  option,
  totalOptions,
  type,
}: {
  isSaving: boolean;
  mode: OptionFormMode;
  onClose: () => void;
  onSave: (form: OptionFormState) => void;
  option: AdminGlobalOption | null;
  totalOptions: number;
  type: OptionType;
}) {
  const [form, setForm] = useState<OptionFormState>(() =>
    option
      ? optionToForm(option)
      : {
          ...emptyForm,
          sortOrder: String((totalOptions + 1) * 10),
        },
  );

  const updateForm = <Key extends keyof OptionFormState>(
    key: Key,
    value: OptionFormState[Key],
  ) => {
    setForm((currentForm) => ({ ...currentForm, [key]: value }));
  };

  const handleNameChange = (value: string) => {
    setForm((currentForm) => {
      const generatedSlug = slugify(value);

      return {
        ...currentForm,
        nameEn: value,
        id: mode === "create" && !currentForm.id ? generatedSlug : currentForm.id,
        slug: currentForm.slug ? currentForm.slug : generatedSlug,
      };
    });
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-brand-ink/55 p-0 backdrop-blur-sm md:items-center md:p-5">
      <button
        aria-label="Close option form"
        className="absolute inset-0 h-full w-full"
        onClick={onClose}
        type="button"
      />
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 max-h-[92vh] w-full max-w-3xl overflow-hidden rounded-t-lg bg-white shadow-glow md:rounded-lg"
        initial={{ opacity: 0, y: 24 }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-line bg-brand-cream p-4 md:p-5">
          <div>
            <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
              {mode === "create" ? "Add" : "Edit"} {getOptionLabel(type)}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-[1.16] text-brand-ink">
              {mode === "create"
                ? `Create global ${getOptionLabel(type).toLowerCase()}`
                : form.nameEn}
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
          <TextField label="English name" onChange={handleNameChange} value={form.nameEn} />
          <TextField label="Bangla name" onChange={(value) => updateForm("nameBn", value)} value={form.nameBn} />
          <TextField
            disabled={mode === "edit"}
            helper={
              mode === "edit"
                ? "Stable ID is read-only because foods and combos may reference it."
                : "Used internally by foods, combos, cart, and checkout."
            }
            label="Stable option ID"
            onChange={(value) => updateForm("id", slugify(value))}
            value={form.id}
          />
          <TextField label="Slug" onChange={(value) => updateForm("slug", slugify(value))} value={form.slug} />
          <TextField label="Price" onChange={(value) => updateForm("price", value)} type="number" value={form.price} />
          <TextField label="Sort order" onChange={(value) => updateForm("sortOrder", value)} type="number" value={form.sortOrder} />
          <div className="md:col-span-2">
            <CheckField
              checked={form.isActive}
              label="Active for new assignments"
              onChange={(value) => updateForm("isActive", value)}
            />
            <p className="mt-2 rounded-lg bg-brand-yellow/20 p-3 text-xs font-bold leading-6 text-brand-ink">
              Existing foods and combos keep their saved copy. Inactive options do not appear for new selections.
            </p>
          </div>
          <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-brand-line bg-white p-4 md:col-span-2 md:-mx-5 md:flex-row md:justify-end md:px-5">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {mode === "create" ? "Create Option" : "Save Changes"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function TextField({
  disabled = false,
  helper,
  label,
  onChange,
  type = "text",
  value,
}: {
  disabled?: boolean;
  helper?: string;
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
        className="h-12 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold leading-relaxed text-brand-ink outline-none transition disabled:bg-brand-cream disabled:text-brand-muted focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        type={type}
        value={value}
      />
      {helper ? (
        <span className="text-xs font-bold leading-5 text-brand-muted">
          {helper}
        </span>
      ) : null}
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

function TabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "h-11 rounded-md px-4 text-sm font-black leading-relaxed transition",
        active
          ? "bg-brand-red text-white shadow-soft"
          : "text-brand-muted hover:bg-white hover:text-brand-ink",
      )}
      onClick={onClick}
      type="button"
    >
      {label}
    </button>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-black leading-relaxed",
        active
          ? "bg-brand-success/10 text-brand-success"
          : "bg-brand-cream text-brand-muted",
      )}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-brand-cream p-2">
      <p className="text-[10px] font-black uppercase text-brand-muted">
        {label}
      </p>
      <p className="mt-1 truncate font-black text-brand-ink">{value}</p>
    </div>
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

function optionToForm(option: AdminGlobalOption): OptionFormState {
  return {
    nameEn: option.name.en,
    nameBn: option.name.bn,
    id: option.id,
    slug: option.slug,
    price: String(option.price),
    sortOrder: String(option.sortOrder),
    isActive: option.isActive,
  };
}

function toOptionInput(form: OptionFormState): AdminGlobalOptionInput {
  return {
    id: form.id || slugify(form.nameEn),
    slug: form.slug || slugify(form.nameEn),
    name: {
      en: form.nameEn,
      bn: form.nameBn,
    },
    price: Number(form.price),
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
  };
}

function getOptionLabel(type: OptionType) {
  return type === "addon" ? "Addon" : "Topping";
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
