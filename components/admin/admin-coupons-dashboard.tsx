"use client";

/**
 * Admin coupon management dashboard.
 * Edits discount rules that checkout validates server-side before trusting any
 * customer-submitted coupon or total.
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
  TicketPercent,
  Trash2,
  X,
} from "lucide-react";
import {
  archiveCoupon,
  createCoupon,
  getAdminCoupons,
  toggleCouponActive,
  updateCoupon,
} from "@/app/actions/admin-coupons";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format-price";
import type {
  AdminCoupon,
  AdminCouponInput,
  AdminCouponResult,
  CouponDiscountType,
} from "@/types/order";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

type AuthState = "checking" | "signedOut" | "authorized" | "unauthorized";
type ActiveFilter = "all" | "active" | "inactive" | "archived";
type FormMode = "create" | "edit";

type CouponFormState = {
  code: string;
  titleEn: string;
  titleBn: string;
  descriptionEn: string;
  descriptionBn: string;
  discountType: CouponDiscountType;
  discountValue: string;
  minimumOrderAmount: string;
  maximumDiscountAmount: string;
  usageLimit: string;
  startsAt: string;
  expiresAt: string;
  sortOrder: string;
  isActive: boolean;
};

const emptyForm: CouponFormState = {
  code: "",
  titleEn: "",
  titleBn: "",
  descriptionEn: "",
  descriptionBn: "",
  discountType: "percentage",
  discountValue: "10",
  minimumOrderAmount: "0",
  maximumDiscountAmount: "0",
  usageLimit: "0",
  startsAt: "",
  expiresAt: "",
  sortOrder: "100",
  isActive: true,
};

export function AdminCouponsDashboard() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [coupons, setCoupons] = useState<AdminCoupon[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [formCoupon, setFormCoupon] = useState<AdminCoupon | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const loadCoupons = useCallback(
    async (currentUser: User | null = user) => {
      if (!currentUser) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const idToken = await currentUser.getIdToken(true);
        const result = await getAdminCoupons(idToken);

        if (!result.success) {
          setError(result.error);
          return;
        }

        setCoupons(result.coupons);
      } catch {
        setError("Coupons could not be loaded. Please try again.");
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
        setCoupons([]);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const result = await getAdminCoupons(idToken);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        setCoupons(result.coupons);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, []);

  const filteredCoupons = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return coupons.filter((coupon) => {
      const matchesSearch =
        !query ||
        coupon.code.toLowerCase().includes(query) ||
        coupon.title.en.toLowerCase().includes(query) ||
        coupon.title.bn.toLowerCase().includes(query);
      const matchesActive =
        activeFilter === "all" ||
        (activeFilter === "active" && coupon.isActive && !coupon.isArchived) ||
        (activeFilter === "inactive" && !coupon.isActive && !coupon.isArchived) ||
        (activeFilter === "archived" && coupon.isArchived);

      return matchesSearch && matchesActive;
    });
  }, [activeFilter, coupons, searchQuery]);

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

  const handleSave = async (form: CouponFormState) => {
    if (!user) {
      return;
    }

    setIsSaving(true);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const input = toCouponInput(form);
      const result =
        formMode === "create"
          ? await createCoupon(idToken, input)
          : await updateCoupon(idToken, formCoupon?.docId ?? "", input);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertCoupon(result);
      setFeedback(
        formMode === "create"
          ? "Coupon created successfully."
          : "Coupon updated successfully.",
      );
      setFormOpen(false);
    } catch {
      setError("Coupon could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (coupon: AdminCoupon) => {
    if (!user) {
      return;
    }

    setActionId(`${coupon.docId}-active`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await toggleCouponActive(
        idToken,
        coupon.docId,
        !coupon.isActive,
      );

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertCoupon(result);
      setFeedback(result.coupon.isActive ? "Coupon activated." : "Coupon deactivated.");
    } catch {
      setError("Coupon could not be updated. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const handleArchive = async (coupon: AdminCoupon) => {
    if (
      !user ||
      !window.confirm(`Archive ${coupon.code}? It will stop working at checkout.`)
    ) {
      return;
    }

    setActionId(`${coupon.docId}-archive`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await archiveCoupon(idToken, coupon.docId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertCoupon(result);
      setFeedback("Coupon archived.");
    } catch {
      setError("Coupon could not be archived. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const upsertCoupon = (result: AdminCouponResult) => {
    if (!result.success) {
      setError(result.error);
      return;
    }

    setCoupons((currentCoupons) => {
      const exists = currentCoupons.some(
        (coupon) => coupon.docId === result.coupon.docId,
      );
      const nextCoupons = exists
        ? currentCoupons.map((coupon) =>
            coupon.docId === result.coupon.docId ? result.coupon : coupon,
          )
        : [...currentCoupons, result.coupon];

      return nextCoupons.sort((a, b) => a.sortOrder - b.sortOrder);
    });
  };

  if (authState === "checking") {
    return <AdminStatusCard text="Checking admin session..." />;
  }

  if (authState === "signedOut") {
    return (
      <AdminLogin
        email={loginEmail}
        error={loginError}
        isSigningIn={isSigningIn}
        onEmailChange={setLoginEmail}
        onLogin={handleLogin}
        onPasswordChange={setLoginPassword}
        password={loginPassword}
        title="Coupon management login"
      />
    );
  }

  if (authState === "unauthorized") {
    return (
      <UnauthorizedCard
        adminEmail={adminEmail}
        text="This email is not allowed to manage coupons."
      />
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
          eyebrow="Admin Coupons"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Create percentage, fixed amount, and free delivery coupons for checkout."
          title="Manage Checkout Coupons"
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
                    placeholder="Search coupon code or title..."
                    value={searchQuery}
                  />
                </label>
                <Button
                  disabled={isLoading}
                  onClick={() => loadCoupons()}
                  type="button"
                  variant="secondary"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  Refresh
                </Button>
                <Button
                  onClick={() => {
                    setFormMode("create");
                    setFormCoupon(null);
                    setFormOpen(true);
                  }}
                  type="button"
                >
                  <Plus className="h-5 w-5" />
                  Add Coupon
                </Button>
              </div>
              <select
                className="mt-4 h-11 w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink sm:max-w-xs"
                onChange={(event) =>
                  setActiveFilter(event.target.value as ActiveFilter)
                }
                value={activeFilter}
              >
                <option value="all">All coupons</option>
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            {error ? <FeedbackMessage tone="error" value={error} /> : null}
            {feedback ? <FeedbackMessage value={feedback} /> : null}

            <CouponTable
              actionId={actionId}
              coupons={filteredCoupons}
              onArchive={handleArchive}
              onEdit={(coupon) => {
                setFormMode("edit");
                setFormCoupon(coupon);
                setFormOpen(true);
              }}
              onToggle={handleToggle}
            />

            {!filteredCoupons.length && !isLoading ? (
              <div className="p-8 text-center">
                <TicketPercent className="mx-auto h-10 w-10 text-brand-orange" />
                <h2 className="mt-3 text-2xl font-black leading-[1.16] text-brand-ink">
                  No coupons found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
                  Create a coupon or adjust the current filters.
                </p>
              </div>
            ) : null}
          </Card>
        </motion.div>
      </motion.div>

      {formOpen ? (
        <CouponFormModal
          coupon={formCoupon}
          isSaving={isSaving}
          mode={formMode}
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
        />
      ) : null}
    </Section>
  );
}

function CouponTable({
  actionId,
  coupons,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  coupons: AdminCoupon[];
  onArchive: (coupon: AdminCoupon) => void;
  onEdit: (coupon: AdminCoupon) => void;
  onToggle: (coupon: AdminCoupon) => void;
}) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[76rem] text-left">
          <thead className="bg-brand-cream text-xs font-black uppercase leading-relaxed text-brand-muted">
            <tr>
              <th className="px-4 py-3">Coupon</th>
              <th className="px-4 py-3">Discount</th>
              <th className="px-4 py-3">Rules</th>
              <th className="px-4 py-3">Usage</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {coupons.map((coupon) => (
              <CouponRow
                actionId={actionId}
                coupon={coupon}
                key={coupon.docId}
                onArchive={onArchive}
                onEdit={onEdit}
                onToggle={onToggle}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-4 lg:hidden">
        {coupons.map((coupon) => (
          <CouponMobileCard
            actionId={actionId}
            coupon={coupon}
            key={coupon.docId}
            onArchive={onArchive}
            onEdit={onEdit}
            onToggle={onToggle}
          />
        ))}
      </div>
    </>
  );
}

function CouponRow({
  actionId,
  coupon,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  coupon: AdminCoupon;
  onArchive: (coupon: AdminCoupon) => void;
  onEdit: (coupon: AdminCoupon) => void;
  onToggle: (coupon: AdminCoupon) => void;
}) {
  return (
    <tr className="align-top">
      <td className="px-4 py-4">
        <CouponIdentity coupon={coupon} />
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-red">
        {formatDiscount(coupon)}
      </td>
      <td className="px-4 py-4 text-xs font-bold leading-6 text-brand-muted">
        <p>Min: {formatPrice(coupon.minimumOrderAmount, "en")}</p>
        <p>Max: {formatPrice(coupon.maximumDiscountAmount, "en")}</p>
        <p>Ends: {formatDate(coupon.expiresAt)}</p>
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-muted">
        {coupon.usedCount}/{coupon.usageLimit || "∞"}
      </td>
      <td className="px-4 py-4">
        <StatusPill coupon={coupon} />
      </td>
      <td className="px-4 py-4">
        <CouponActions
          actionId={actionId}
          coupon={coupon}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
        />
      </td>
    </tr>
  );
}

function CouponMobileCard(props: {
  actionId: string;
  coupon: AdminCoupon;
  onArchive: (coupon: AdminCoupon) => void;
  onEdit: (coupon: AdminCoupon) => void;
  onToggle: (coupon: AdminCoupon) => void;
}) {
  const { coupon } = props;

  return (
    <div className="rounded-lg border border-brand-line bg-white p-4">
      <CouponIdentity coupon={coupon} />
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-bold leading-5 text-brand-muted">
        <InfoBox label="Discount" value={formatDiscount(coupon)} />
        <InfoBox label="Usage" value={`${coupon.usedCount}/${coupon.usageLimit || "∞"}`} />
        <InfoBox label="Sort" value={String(coupon.sortOrder)} />
      </div>
      <div className="mt-3">
        <StatusPill coupon={coupon} />
      </div>
      <div className="mt-4">
        <CouponActions {...props} />
      </div>
    </div>
  );
}

function CouponIdentity({ coupon }: { coupon: AdminCoupon }) {
  return (
    <div>
      <p className="inline-flex rounded-full bg-brand-yellow/30 px-3 py-1 text-sm font-black leading-relaxed text-brand-ink">
        {coupon.code}
      </p>
      <p className="mt-2 font-black leading-snug text-brand-ink">
        {coupon.title.en}
      </p>
      <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
        {coupon.title.bn}
      </p>
    </div>
  );
}

function CouponActions({
  actionId,
  coupon,
  onArchive,
  onEdit,
  onToggle,
}: {
  actionId: string;
  coupon: AdminCoupon;
  onArchive: (coupon: AdminCoupon) => void;
  onEdit: (coupon: AdminCoupon) => void;
  onToggle: (coupon: AdminCoupon) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => onEdit(coupon)} size="sm" type="button">
        <Edit className="h-4 w-4" />
        Edit
      </Button>
      <Button
        disabled={coupon.isArchived}
        onClick={() => onToggle(coupon)}
        size="sm"
        type="button"
        variant="secondary"
      >
        {actionId === `${coupon.docId}-active` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : coupon.isActive ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
        {coupon.isActive ? "Deactivate" : "Activate"}
      </Button>
      <Button
        className="bg-brand-ink text-white hover:bg-brand-red"
        disabled={coupon.isArchived}
        onClick={() => onArchive(coupon)}
        size="sm"
        type="button"
      >
        {actionId === `${coupon.docId}-archive` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
        Archive
      </Button>
    </div>
  );
}

function CouponFormModal({
  coupon,
  isSaving,
  mode,
  onClose,
  onSave,
}: {
  coupon: AdminCoupon | null;
  isSaving: boolean;
  mode: FormMode;
  onClose: () => void;
  onSave: (form: CouponFormState) => void;
}) {
  const [form, setForm] = useState<CouponFormState>(() =>
    coupon ? couponToForm(coupon) : emptyForm,
  );

  const updateForm = <Key extends keyof CouponFormState>(
    key: Key,
    value: CouponFormState[Key],
  ) => {
    setForm((currentForm) => ({ ...currentForm, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-brand-ink/55 p-0 backdrop-blur-sm md:items-center md:p-5">
      <button
        aria-label="Close coupon form"
        className="absolute inset-0 h-full w-full"
        onClick={onClose}
        type="button"
      />
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-t-lg bg-white shadow-glow md:rounded-lg"
        initial={{ opacity: 0, y: 24 }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-line bg-brand-cream p-4 md:p-5">
          <div>
            <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
              {mode === "create" ? "Add Coupon" : "Edit Coupon"}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-[1.16] text-brand-ink">
              {mode === "create" ? "Create checkout coupon" : form.code}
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
            disabled={mode === "edit"}
            helper={mode === "edit" ? "Coupon code is read-only after creation." : undefined}
            label="Coupon code"
            onChange={(value) => updateForm("code", value.toUpperCase())}
            value={form.code}
          />
          <SelectField
            label="Discount type"
            onChange={(value) =>
              updateForm("discountType", value as CouponDiscountType)
            }
            options={[
              ["percentage", "Percentage"],
              ["fixed", "Fixed amount"],
              ["free_delivery", "Free delivery"],
            ]}
            value={form.discountType}
          />
          <TextField label="English title" onChange={(value) => updateForm("titleEn", value)} value={form.titleEn} />
          <TextField label="Bangla title" onChange={(value) => updateForm("titleBn", value)} value={form.titleBn} />
          <TextArea label="English description" onChange={(value) => updateForm("descriptionEn", value)} value={form.descriptionEn} />
          <TextArea label="Bangla description" onChange={(value) => updateForm("descriptionBn", value)} value={form.descriptionBn} />
          <TextField label="Discount value" onChange={(value) => updateForm("discountValue", value)} type="number" value={form.discountValue} />
          <TextField label="Minimum order amount" onChange={(value) => updateForm("minimumOrderAmount", value)} type="number" value={form.minimumOrderAmount} />
          <TextField label="Maximum discount amount" onChange={(value) => updateForm("maximumDiscountAmount", value)} type="number" value={form.maximumDiscountAmount} />
          <TextField label="Usage limit" onChange={(value) => updateForm("usageLimit", value)} type="number" value={form.usageLimit} />
          <TextField label="Start date/time" onChange={(value) => updateForm("startsAt", value)} type="datetime-local" value={form.startsAt} />
          <TextField label="Expiry date/time" onChange={(value) => updateForm("expiresAt", value)} type="datetime-local" value={form.expiresAt} />
          <TextField label="Sort order" onChange={(value) => updateForm("sortOrder", value)} type="number" value={form.sortOrder} />
          <CheckField
            checked={form.isActive}
            label="Active at checkout"
            onChange={(value) => updateForm("isActive", value)}
          />
          <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-brand-line bg-white p-4 md:col-span-2 md:-mx-5 md:flex-row md:justify-end md:px-5">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {mode === "create" ? "Create Coupon" : "Save Changes"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function AdminStatusCard({ text }: { text: string }) {
  return (
    <Section className="py-12">
      <Card className="mx-auto flex max-w-xl items-center gap-3 p-6">
        <Loader2 className="h-5 w-5 animate-spin text-brand-red" />
        <p className="font-bold leading-7 text-brand-muted">{text}</p>
      </Card>
    </Section>
  );
}

function AdminLogin({
  email,
  error,
  isSigningIn,
  onEmailChange,
  onLogin,
  onPasswordChange,
  password,
  title,
}: {
  email: string;
  error: string;
  isSigningIn: boolean;
  onEmailChange: (value: string) => void;
  onLogin: () => void;
  onPasswordChange: (value: string) => void;
  password: string;
  title: string;
}) {
  return (
    <Section className="py-12">
      <Card className="mx-auto max-w-xl overflow-hidden">
        <div className="bg-gradient-to-br from-brand-ink to-brand-charcoal p-6 text-white">
          <p className="text-sm font-black uppercase leading-relaxed text-brand-yellow">
            Secure Login
          </p>
          <h1 className="mt-2 text-3xl font-black leading-[1.12]">{title}</h1>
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

function UnauthorizedCard({
  adminEmail,
  text,
}: {
  adminEmail: string;
  text: string;
}) {
  return (
    <Section className="py-12">
      <Card className="mx-auto max-w-xl p-6 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-brand-red" />
        <h1 className="mt-4 text-3xl font-black leading-[1.14] text-brand-ink">
          Unauthorized admin account
        </h1>
        <p className="mt-3 text-sm leading-7 text-brand-muted">{text}</p>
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

function SelectField({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<[string, string]>;
  value: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <select
        className="h-12 rounded-lg border border-brand-line bg-white px-3 text-sm font-bold leading-relaxed text-brand-ink outline-none transition focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map(([optionValue, labelText]) => (
          <option key={optionValue} value={optionValue}>
            {labelText}
          </option>
        ))}
      </select>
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

function StatusPill({ coupon }: { coupon: AdminCoupon }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-black leading-relaxed",
        coupon.isArchived
          ? "bg-brand-ink/10 text-brand-muted"
          : coupon.isActive
            ? "bg-brand-success/10 text-brand-success"
            : "bg-brand-cream text-brand-muted",
      )}
    >
      {coupon.isArchived ? "Archived" : coupon.isActive ? "Active" : "Inactive"}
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

function couponToForm(coupon: AdminCoupon): CouponFormState {
  return {
    code: coupon.code,
    titleEn: coupon.title.en,
    titleBn: coupon.title.bn,
    descriptionEn: coupon.description.en,
    descriptionBn: coupon.description.bn,
    discountType: coupon.discountType,
    discountValue: String(coupon.discountValue),
    minimumOrderAmount: String(coupon.minimumOrderAmount),
    maximumDiscountAmount: String(coupon.maximumDiscountAmount),
    usageLimit: String(coupon.usageLimit),
    startsAt: toDatetimeLocal(coupon.startsAt),
    expiresAt: toDatetimeLocal(coupon.expiresAt),
    sortOrder: String(coupon.sortOrder),
    isActive: coupon.isActive,
  };
}

function toCouponInput(form: CouponFormState): AdminCouponInput {
  return {
    code: form.code.trim().toUpperCase(),
    title: {
      en: form.titleEn,
      bn: form.titleBn,
    },
    description: {
      en: form.descriptionEn,
      bn: form.descriptionBn,
    },
    discountType: form.discountType,
    discountValue: Number(form.discountValue),
    minimumOrderAmount: Number(form.minimumOrderAmount),
    maximumDiscountAmount: Number(form.maximumDiscountAmount),
    usageLimit: Number(form.usageLimit),
    startsAt: form.startsAt,
    expiresAt: form.expiresAt,
    sortOrder: Number(form.sortOrder),
    isActive: form.isActive,
  };
}

function formatDiscount(coupon: AdminCoupon) {
  if (coupon.discountType === "percentage") {
    return `${coupon.discountValue}%`;
  }

  if (coupon.discountType === "fixed") {
    return formatPrice(coupon.discountValue, "en");
  }

  return "Free delivery";
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleDateString("en-GB") : "No expiry";
}

function toDatetimeLocal(value: string | null) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toISOString().slice(0, 16);
}
