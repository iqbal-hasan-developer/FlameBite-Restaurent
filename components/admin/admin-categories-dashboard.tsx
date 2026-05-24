"use client";

/**
 * Admin category management dashboard.
 * Category IDs are stable references for foods; this UI edits display fields,
 * sort order, active state, and soft archives without deleting referenced data.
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
  Tags,
  Trash2,
  X,
} from "lucide-react";
import {
  archiveCategory,
  createCategory,
  getAdminCategories,
  toggleCategoryActive,
  updateCategory,
} from "@/app/actions/admin-categories";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import type {
  AdminCategory,
  AdminCategoryInput,
  AdminCategoryResult,
} from "@/types/menu";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

type AuthState = "checking" | "signedOut" | "authorized" | "unauthorized";
type ActiveFilter = "all" | "active" | "inactive";
type CategoryFormMode = "create" | "edit";

type CategoryFormState = {
  nameEn: string;
  nameBn: string;
  id: string;
  slug: string;
  icon: string;
  sortOrder: string;
  isActive: boolean;
};

const emptyForm: CategoryFormState = {
  nameEn: "",
  nameBn: "",
  id: "",
  slug: "",
  icon: "",
  sortOrder: "100",
  isActive: true,
};

export function AdminCategoriesDashboard() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [formMode, setFormMode] = useState<CategoryFormMode>("create");
  const [formCategory, setFormCategory] = useState<AdminCategory | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const loadCategories = useCallback(
    async (currentUser: User | null = user) => {
      if (!currentUser) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const idToken = await currentUser.getIdToken(true);
        const result = await getAdminCategories(idToken);

        if (!result.success) {
          setError(result.error);
          return;
        }

        setCategories(result.categories);
      } catch {
        setError("Categories could not be loaded. Please try again.");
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
        setCategories([]);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const result = await getAdminCategories(idToken);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        setCategories(result.categories);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, []);

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return categories.filter((category) => {
      const matchesSearch =
        !query ||
        category.name.en.toLowerCase().includes(query) ||
        category.name.bn.toLowerCase().includes(query) ||
        category.id.toLowerCase().includes(query) ||
        category.slug.toLowerCase().includes(query);
      const matchesActive =
        activeFilter === "all" ||
        (activeFilter === "active" && category.isActive) ||
        (activeFilter === "inactive" && !category.isActive);

      return matchesSearch && matchesActive;
    });
  }, [activeFilter, categories, searchQuery]);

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
    setFormCategory(null);
    setFormOpen(true);
  };

  const openEditForm = (category: AdminCategory) => {
    setFormMode("edit");
    setFormCategory(category);
    setFormOpen(true);
  };

  const handleSaveCategory = async (form: CategoryFormState) => {
    if (!user) {
      return;
    }

    setIsSaving(true);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const input = toCategoryInput(form);
      const result =
        formMode === "create"
          ? await createCategory(idToken, input)
          : await updateCategory(idToken, formCategory?.docId ?? "", input);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertCategory(result);
      setFeedback(
        formMode === "create"
          ? "Category created successfully."
          : "Category updated successfully.",
      );
      setFormOpen(false);
    } catch {
      setError("Category could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (category: AdminCategory) => {
    if (!user) {
      return;
    }

    if (
      category.isActive &&
      !window.confirm(
        "Deactivate this category? Foods assigned to it may be hidden from the public menu.",
      )
    ) {
      return;
    }

    setActionId(`${category.docId}-active`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await toggleCategoryActive(
        idToken,
        category.docId,
        !category.isActive,
      );

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertCategory(result);
      setFeedback(
        result.category.isActive
          ? "Category activated."
          : "Category deactivated. Related foods are hidden from the public menu.",
      );
    } catch {
      setError("Category could not be updated. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const handleArchive = async (category: AdminCategory) => {
    if (
      !user ||
      !window.confirm(
        `Archive ${category.name.en}? Foods assigned to this category may be hidden from the public menu.`,
      )
    ) {
      return;
    }

    setActionId(`${category.docId}-archive`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await archiveCategory(idToken, category.docId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertCategory(result);
      setFeedback("Category archived. It is now inactive.");
    } catch {
      setError("Category could not be archived. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const upsertCategory = (result: AdminCategoryResult) => {
    if (!result.success) {
      setError(result.error);
      return;
    }

    setCategories((currentCategories) => {
      const exists = currentCategories.some(
        (category) => category.docId === result.category.docId,
      );
      const nextCategories = exists
        ? currentCategories.map((category) =>
            category.docId === result.category.docId
              ? result.category
              : category,
          )
        : [...currentCategories, result.category];

      return nextCategories.sort((a, b) => a.sortOrder - b.sortOrder);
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
      <AdminCategoryLogin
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
            This email is not allowed to manage categories.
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
          eyebrow="Admin Categories"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Create, reorder, activate, and deactivate category filters used by the public menu."
          title="Manage Menu Categories"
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
                    placeholder="Search category name, ID, or slug..."
                    value={searchQuery}
                  />
                </label>
                <Button
                  disabled={isLoading}
                  onClick={() => loadCategories()}
                  type="button"
                  variant="secondary"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  Refresh
                </Button>
                <Button onClick={openCreateForm} type="button">
                  <Plus className="h-5 w-5" />
                  Add Category
                </Button>
              </div>
              <select
                className="mt-4 h-11 w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink sm:max-w-xs"
                onChange={(event) =>
                  setActiveFilter(event.target.value as ActiveFilter)
                }
                value={activeFilter}
              >
                <option value="all">All categories</option>
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>
              </select>
            </div>

            {error ? <FeedbackMessage tone="error" value={error} /> : null}
            {feedback ? <FeedbackMessage value={feedback} /> : null}

            <CategoryTable
              actionId={actionId}
              categories={filteredCategories}
              onArchive={handleArchive}
              onEdit={openEditForm}
              onToggle={handleToggle}
            />

            {!filteredCategories.length && !isLoading ? (
              <div className="p-8 text-center">
                <Tags className="mx-auto h-10 w-10 text-brand-orange" />
                <h2 className="mt-3 text-2xl font-black leading-[1.16] text-brand-ink">
                  No categories found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
                  Create a category or adjust the current filters.
                </p>
              </div>
            ) : null}
          </Card>
        </motion.div>
      </motion.div>

      {formOpen ? (
        <CategoryFormModal
          category={formCategory}
          isSaving={isSaving}
          mode={formMode}
          onClose={() => setFormOpen(false)}
          onSave={handleSaveCategory}
        />
      ) : null}
    </Section>
  );
}

function AdminCategoryLogin({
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
            Category management login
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

function CategoryTable({
  actionId,
  categories,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  categories: AdminCategory[];
  onArchive: (category: AdminCategory) => void;
  onEdit: (category: AdminCategory) => void;
  onToggle: (category: AdminCategory) => void;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[68rem] text-left">
          <thead className="bg-brand-cream text-xs font-black uppercase leading-relaxed text-brand-muted">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Stable ID</th>
              <th className="px-4 py-3">Foods</th>
              <th className="px-4 py-3">Sort</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {categories.map((category) => (
              <CategoryRow
                actionId={actionId}
                category={category}
                key={category.docId}
                onArchive={onArchive}
                onEdit={onEdit}
                onToggle={onToggle}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-4 lg:hidden">
        {categories.map((category) => (
          <CategoryMobileCard
            actionId={actionId}
            category={category}
            key={category.docId}
            onArchive={onArchive}
            onEdit={onEdit}
            onToggle={onToggle}
          />
        ))}
      </div>
    </>
  );
}

function CategoryRow({
  actionId,
  category,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  category: AdminCategory;
  onArchive: (category: AdminCategory) => void;
  onEdit: (category: AdminCategory) => void;
  onToggle: (category: AdminCategory) => void;
}) {
  return (
    <tr className="align-top">
      <td className="px-4 py-4">
        <CategoryIdentity category={category} />
      </td>
      <td className="px-4 py-4">
        <p className="text-sm font-black leading-6 text-brand-ink">
          {category.id}
        </p>
        <p className="text-xs font-bold leading-5 text-brand-orange">
          {category.slug}
        </p>
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-muted">
        {category.foodCount}
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-muted">
        {category.sortOrder}
      </td>
      <td className="px-4 py-4">
        <StatusPill active={category.isActive} />
      </td>
      <td className="px-4 py-4">
        <CategoryActions
          actionId={actionId}
          category={category}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </td>
    </tr>
  );
}

function CategoryMobileCard({
  actionId,
  category,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  category: AdminCategory;
  onArchive: (category: AdminCategory) => void;
  onEdit: (category: AdminCategory) => void;
  onToggle: (category: AdminCategory) => void;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-4">
      <CategoryIdentity category={category} />
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-bold leading-5 text-brand-muted">
        <InfoBox label="ID" value={category.id} />
        <InfoBox label="Foods" value={String(category.foodCount)} />
        <InfoBox label="Sort" value={String(category.sortOrder)} />
      </div>
      <div className="mt-3">
        <StatusPill active={category.isActive} />
      </div>
      <div className="mt-4">
        <CategoryActions
          actionId={actionId}
          category={category}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </div>
    </div>
  );
}

function CategoryIdentity({ category }: { category: AdminCategory }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-cream text-xl font-black text-brand-orange">
        {category.icon || category.name.en.slice(0, 1).toUpperCase()}
      </span>
      <div>
        <p className="font-black leading-snug text-brand-ink">
          {category.name.en}
        </p>
        <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
          {category.name.bn}
        </p>
      </div>
    </div>
  );
}

function CategoryActions({
  actionId,
  category,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  category: AdminCategory;
  onArchive: (category: AdminCategory) => void;
  onEdit: (category: AdminCategory) => void;
  onToggle: (category: AdminCategory) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => onEdit(category)} size="sm" type="button">
        <Edit className="h-4 w-4" />
        Edit
      </Button>
      <Button
        onClick={() => onToggle(category)}
        size="sm"
        type="button"
        variant="secondary"
      >
        {actionId === `${category.docId}-active` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : category.isActive ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
        {category.isActive ? "Deactivate" : "Activate"}
      </Button>
      <Button
        className="bg-brand-ink text-white hover:bg-brand-red"
        onClick={() => onArchive(category)}
        size="sm"
        type="button"
      >
        {actionId === `${category.docId}-archive` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
        Archive
      </Button>
    </div>
  );
}

function CategoryFormModal({
  category,
  isSaving,
  mode,
  onClose,
  onSave,
}: {
  category: AdminCategory | null;
  isSaving: boolean;
  mode: CategoryFormMode;
  onClose: () => void;
  onSave: (form: CategoryFormState) => void;
}) {
  const [form, setForm] = useState<CategoryFormState>(() =>
    category ? categoryToForm(category) : emptyForm,
  );

  const updateForm = <Key extends keyof CategoryFormState>(
    key: Key,
    value: CategoryFormState[Key],
  ) => {
    setForm((currentForm) => ({ ...currentForm, [key]: value }));
  };

  const handleNameChange = (value: string) => {
    setForm((currentForm) => {
      const nextSlug = currentForm.slug ? currentForm.slug : slugify(value);
      const nextId =
        mode === "create" && !currentForm.id ? slugify(value) : currentForm.id;

      return {
        ...currentForm,
        nameEn: value,
        id: nextId,
        slug: nextSlug,
      };
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-ink/55 p-0 backdrop-blur-sm md:items-center md:p-5">
      <button
        aria-label="Close category form"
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
              {mode === "create" ? "Add Category" : "Edit Category"}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-[1.16] text-brand-ink">
              {mode === "create" ? "Create menu category" : form.nameEn}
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
            onChange={handleNameChange}
            value={form.nameEn}
          />
          <TextField
            label="Bangla name"
            onChange={(value) => updateForm("nameBn", value)}
            value={form.nameBn}
          />
          <TextField
            disabled={mode === "edit"}
            helper={
              mode === "edit"
                ? "Stable ID is read-only because foods use it as categoryId."
                : "Used internally by foods and menu filters."
            }
            label="Stable category ID"
            onChange={(value) => updateForm("id", slugify(value))}
            value={form.id}
          />
          <TextField
            label="Slug"
            onChange={(value) => updateForm("slug", slugify(value))}
            value={form.slug}
          />
          <TextField
            helper="Optional emoji or short icon text for admin display."
            label="Icon / emoji"
            onChange={(value) => updateForm("icon", value)}
            value={form.icon}
          />
          <TextField
            label="Sort order"
            onChange={(value) => updateForm("sortOrder", value)}
            type="number"
            value={form.sortOrder}
          />
          <div className="md:col-span-2">
            <CheckField
              checked={form.isActive}
              label="Active on public menu"
              onChange={(value) => updateForm("isActive", value)}
            />
            <p className="mt-2 rounded-lg bg-brand-yellow/20 p-3 text-xs font-bold leading-6 text-brand-ink">
              Deactivating a category hides its public filter and hides foods assigned to it from the public menu.
            </p>
          </div>
          <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-brand-line bg-white p-4 md:col-span-2 md:-mx-5 md:flex-row md:justify-end md:px-5">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {mode === "create" ? "Create Category" : "Save Changes"}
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

function categoryToForm(category: AdminCategory): CategoryFormState {
  return {
    nameEn: category.name.en,
    nameBn: category.name.bn,
    id: category.id,
    slug: category.slug,
    icon: category.icon ?? "",
    sortOrder: String(category.sortOrder),
    isActive: category.isActive,
  };
}

function toCategoryInput(form: CategoryFormState): AdminCategoryInput {
  return {
    id: form.id || slugify(form.nameEn),
    slug: form.slug || slugify(form.nameEn),
    name: {
      en: form.nameEn,
      bn: form.nameBn,
    },
    icon: form.icon,
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
  };
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
