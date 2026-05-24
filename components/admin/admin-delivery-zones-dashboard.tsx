"use client";

/**
 * Admin delivery zone management dashboard.
 * Edits area names, charges, minimum order values, and active/archive state
 * used by checkout's server-side zone validation.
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
  MapPinned,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  archiveDeliveryZone,
  createDeliveryZone,
  getAdminDeliveryZones,
  toggleDeliveryZoneActive,
  updateDeliveryZone,
} from "@/app/actions/admin-delivery-zones";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { cn } from "@/lib/utils/cn";
import { formatPrice } from "@/lib/utils/format-price";
import type {
  AdminDeliveryZone,
  AdminDeliveryZoneInput,
  AdminDeliveryZoneResult,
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

type ZoneFormState = {
  nameEn: string;
  nameBn: string;
  id: string;
  slug: string;
  deliveryCharge: string;
  estimatedDeliveryTimeEn: string;
  estimatedDeliveryTimeBn: string;
  minimumOrderAmount: string;
  freeDeliveryAbove: string;
  sortOrder: string;
  isActive: boolean;
};

const emptyForm: ZoneFormState = {
  nameEn: "",
  nameBn: "",
  id: "",
  slug: "",
  deliveryCharge: "60",
  estimatedDeliveryTimeEn: "35-50 min",
  estimatedDeliveryTimeBn: "৩৫-৫০ মিনিট",
  minimumOrderAmount: "0",
  freeDeliveryAbove: "0",
  sortOrder: "100",
  isActive: true,
};

export function AdminDeliveryZonesDashboard() {
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [zones, setZones] = useState<AdminDeliveryZone[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [formZone, setFormZone] = useState<AdminDeliveryZone | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState("");

  const loadZones = useCallback(
    async (currentUser: User | null = user) => {
      if (!currentUser) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const idToken = await currentUser.getIdToken(true);
        const result = await getAdminDeliveryZones(idToken);

        if (!result.success) {
          setError(result.error);
          return;
        }

        setZones(result.zones);
      } catch {
        setError("Delivery zones could not be loaded. Please try again.");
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
        setZones([]);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const result = await getAdminDeliveryZones(idToken);

        if (!result.success) {
          setAuthState("unauthorized");
          setAdminEmail(currentUser.email ?? "");
          setLoginError(result.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(currentUser.email ?? "");
        setZones(result.zones);
      } catch {
        setAuthState("unauthorized");
        setLoginError("Admin session could not be verified.");
      }
    });
  }, []);

  const filteredZones = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return zones.filter((zone) => {
      const matchesSearch =
        !query ||
        zone.name.en.toLowerCase().includes(query) ||
        zone.name.bn.toLowerCase().includes(query) ||
        zone.id.toLowerCase().includes(query) ||
        zone.slug.toLowerCase().includes(query);
      const matchesActive =
        activeFilter === "all" ||
        (activeFilter === "active" && zone.isActive && !zone.isArchived) ||
        (activeFilter === "inactive" && !zone.isActive && !zone.isArchived) ||
        (activeFilter === "archived" && zone.isArchived);

      return matchesSearch && matchesActive;
    });
  }, [activeFilter, searchQuery, zones]);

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

  const handleSave = async (form: ZoneFormState) => {
    if (!user) {
      return;
    }

    setIsSaving(true);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const input = toZoneInput(form);
      const result =
        formMode === "create"
          ? await createDeliveryZone(idToken, input)
          : await updateDeliveryZone(idToken, formZone?.docId ?? "", input);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertZone(result);
      setFeedback(
        formMode === "create"
          ? "Delivery zone created successfully."
          : "Delivery zone updated successfully.",
      );
      setFormOpen(false);
    } catch {
      setError("Delivery zone could not be saved. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (zone: AdminDeliveryZone) => {
    if (!user) {
      return;
    }

    setActionId(`${zone.docId}-active`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await toggleDeliveryZoneActive(
        idToken,
        zone.docId,
        !zone.isActive,
      );

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertZone(result);
      setFeedback(
        result.zone.isActive
          ? "Delivery zone activated."
          : "Delivery zone deactivated.",
      );
    } catch {
      setError("Delivery zone could not be updated. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const handleArchive = async (zone: AdminDeliveryZone) => {
    if (
      !user ||
      !window.confirm(
        `Archive ${zone.name.en}? Customers will no longer see this zone at checkout.`,
      )
    ) {
      return;
    }

    setActionId(`${zone.docId}-archive`);
    setFeedback("");
    setError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await archiveDeliveryZone(idToken, zone.docId);

      if (!result.success) {
        setError(result.error);
        return;
      }

      upsertZone(result);
      setFeedback("Delivery zone archived.");
    } catch {
      setError("Delivery zone could not be archived. Please try again.");
    } finally {
      setActionId("");
    }
  };

  const upsertZone = (result: AdminDeliveryZoneResult) => {
    if (!result.success) {
      setError(result.error);
      return;
    }

    setZones((currentZones) => {
      const exists = currentZones.some(
        (zone) => zone.docId === result.zone.docId,
      );
      const nextZones = exists
        ? currentZones.map((zone) =>
            zone.docId === result.zone.docId ? result.zone : zone,
          )
        : [...currentZones, result.zone];

      return nextZones.sort((a, b) => a.sortOrder - b.sortOrder);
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
        title="Delivery zone management login"
      />
    );
  }

  if (authState === "unauthorized") {
    return (
      <UnauthorizedCard
        adminEmail={adminEmail}
        text="This email is not allowed to manage delivery zones."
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
          eyebrow="Admin Delivery"
          onLogout={() => signOut(firebaseAuth)}
          subtitle="Control delivery charges, estimated times, and active checkout areas."
          title="Manage Delivery Zones"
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
                    placeholder="Search zone name, ID, or slug..."
                    value={searchQuery}
                  />
                </label>
                <Button
                  disabled={isLoading}
                  onClick={() => loadZones()}
                  type="button"
                  variant="secondary"
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
                  Refresh
                </Button>
                <Button
                  onClick={() => {
                    setFormMode("create");
                    setFormZone(null);
                    setFormOpen(true);
                  }}
                  type="button"
                >
                  <Plus className="h-5 w-5" />
                  Add Zone
                </Button>
              </div>
              <select
                className="mt-4 h-11 w-full rounded-lg border border-brand-line bg-white px-3 text-sm font-black text-brand-ink sm:max-w-xs"
                onChange={(event) =>
                  setActiveFilter(event.target.value as ActiveFilter)
                }
                value={activeFilter}
              >
                <option value="all">All zones</option>
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            {error ? <FeedbackMessage tone="error" value={error} /> : null}
            {feedback ? <FeedbackMessage value={feedback} /> : null}

            <ZoneTable
              actionId={actionId}
              onArchive={handleArchive}
              onEdit={(zone) => {
                setFormMode("edit");
                setFormZone(zone);
                setFormOpen(true);
              }}
              onToggle={handleToggle}
              zones={filteredZones}
            />

            {!filteredZones.length && !isLoading ? (
              <div className="p-8 text-center">
                <MapPinned className="mx-auto h-10 w-10 text-brand-orange" />
                <h2 className="mt-3 text-2xl font-black leading-[1.16] text-brand-ink">
                  No delivery zones found
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
                  Create a zone or adjust the current filters.
                </p>
              </div>
            ) : null}
          </Card>
        </motion.div>
      </motion.div>

      {formOpen ? (
        <ZoneFormModal
          isSaving={isSaving}
          mode={formMode}
          onClose={() => setFormOpen(false)}
          onSave={handleSave}
          zone={formZone}
        />
      ) : null}
    </Section>
  );
}

function ZoneTable({
  actionId,
  onArchive,
  onEdit,
  onToggle,
  zones,
}: {
  actionId: string;
  onArchive: (zone: AdminDeliveryZone) => void;
  onEdit: (zone: AdminDeliveryZone) => void;
  onToggle: (zone: AdminDeliveryZone) => void;
  zones: AdminDeliveryZone[];
}) {
  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[72rem] text-left">
          <thead className="bg-brand-cream text-xs font-black uppercase leading-relaxed text-brand-muted">
            <tr>
              <th className="px-4 py-3">Zone</th>
              <th className="px-4 py-3">Stable ID</th>
              <th className="px-4 py-3">Charge</th>
              <th className="px-4 py-3">ETA</th>
              <th className="px-4 py-3">Sort</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-line">
            {zones.map((zone) => (
              <ZoneRow
                actionId={actionId}
                key={zone.docId}
                onArchive={onArchive}
                onEdit={onEdit}
                onToggle={onToggle}
                zone={zone}
              />
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid gap-3 p-4 lg:hidden">
        {zones.map((zone) => (
          <ZoneMobileCard
            actionId={actionId}
            key={zone.docId}
            onArchive={onArchive}
            onEdit={onEdit}
            onToggle={onToggle}
            zone={zone}
          />
        ))}
      </div>
    </>
  );
}

function ZoneRow({
  actionId,
  onArchive,
  onEdit,
  onToggle,
  zone,
}: {
  actionId: string;
  onArchive: (zone: AdminDeliveryZone) => void;
  onEdit: (zone: AdminDeliveryZone) => void;
  onToggle: (zone: AdminDeliveryZone) => void;
  zone: AdminDeliveryZone;
}) {
  return (
    <tr className="align-top">
      <td className="px-4 py-4">
        <ZoneIdentity zone={zone} />
      </td>
      <td className="px-4 py-4">
        <p className="text-sm font-black leading-6 text-brand-ink">{zone.id}</p>
        <p className="text-xs font-bold leading-5 text-brand-orange">
          {zone.slug}
        </p>
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-red">
        {formatPrice(zone.deliveryCharge, "en")}
      </td>
      <td className="px-4 py-4 text-sm font-bold leading-6 text-brand-muted">
        {zone.estimatedDeliveryTime.en}
      </td>
      <td className="px-4 py-4 text-sm font-black leading-6 text-brand-muted">
        {zone.sortOrder}
      </td>
      <td className="px-4 py-4">
        <StatusPill zone={zone} />
      </td>
      <td className="px-4 py-4">
        <ZoneActions
          actionId={actionId}
          onArchive={onArchive}
          onEdit={onEdit}
          onToggle={onToggle}
          zone={zone}
        />
      </td>
    </tr>
  );
}

function ZoneMobileCard(props: {
  actionId: string;
  onArchive: (zone: AdminDeliveryZone) => void;
  onEdit: (zone: AdminDeliveryZone) => void;
  onToggle: (zone: AdminDeliveryZone) => void;
  zone: AdminDeliveryZone;
}) {
  const { zone } = props;

  return (
    <div className="rounded-lg border border-brand-line bg-white p-4">
      <ZoneIdentity zone={zone} />
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-bold leading-5 text-brand-muted">
        <InfoBox label="Charge" value={formatPrice(zone.deliveryCharge, "en")} />
        <InfoBox label="ETA" value={zone.estimatedDeliveryTime.en} />
        <InfoBox label="Sort" value={String(zone.sortOrder)} />
      </div>
      <div className="mt-3">
        <StatusPill zone={zone} />
      </div>
      <div className="mt-4">
        <ZoneActions {...props} />
      </div>
    </div>
  );
}

function ZoneIdentity({ zone }: { zone: AdminDeliveryZone }) {
  return (
    <div>
      <p className="font-black leading-snug text-brand-ink">{zone.name.en}</p>
      <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
        {zone.name.bn}
      </p>
    </div>
  );
}

function ZoneActions({
  actionId,
  onArchive,
  onEdit,
  onToggle,
  zone,
}: {
  actionId: string;
  onArchive: (zone: AdminDeliveryZone) => void;
  onEdit: (zone: AdminDeliveryZone) => void;
  onToggle: (zone: AdminDeliveryZone) => void;
  zone: AdminDeliveryZone;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => onEdit(zone)} size="sm" type="button">
        <Edit className="h-4 w-4" />
        Edit
      </Button>
      <Button
        disabled={zone.isArchived}
        onClick={() => onToggle(zone)}
        size="sm"
        type="button"
        variant="secondary"
      >
        {actionId === `${zone.docId}-active` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : zone.isActive ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
        {zone.isActive ? "Deactivate" : "Activate"}
      </Button>
      <Button
        className="bg-brand-ink text-white hover:bg-brand-red"
        disabled={zone.isArchived}
        onClick={() => onArchive(zone)}
        size="sm"
        type="button"
      >
        {actionId === `${zone.docId}-archive` ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Trash2 className="h-4 w-4" />
        )}
        Archive
      </Button>
    </div>
  );
}

function ZoneFormModal({
  isSaving,
  mode,
  onClose,
  onSave,
  zone,
}: {
  isSaving: boolean;
  mode: FormMode;
  onClose: () => void;
  onSave: (form: ZoneFormState) => void;
  zone: AdminDeliveryZone | null;
}) {
  const [form, setForm] = useState<ZoneFormState>(() =>
    zone ? zoneToForm(zone) : emptyForm,
  );

  const updateForm = <Key extends keyof ZoneFormState>(
    key: Key,
    value: ZoneFormState[Key],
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
        aria-label="Close delivery zone form"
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
              {mode === "create" ? "Add Zone" : "Edit Zone"}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-[1.16] text-brand-ink">
              {mode === "create" ? "Create delivery zone" : form.nameEn}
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
            helper={mode === "edit" ? "Stable ID is read-only after creation." : undefined}
            label="Stable zone ID"
            onChange={(value) => updateForm("id", slugify(value))}
            value={form.id}
          />
          <TextField label="Slug" onChange={(value) => updateForm("slug", slugify(value))} value={form.slug} />
          <TextField label="Delivery charge" onChange={(value) => updateForm("deliveryCharge", value)} type="number" value={form.deliveryCharge} />
          <TextField label="Minimum order amount" onChange={(value) => updateForm("minimumOrderAmount", value)} type="number" value={form.minimumOrderAmount} />
          <TextField label="Estimated delivery EN" onChange={(value) => updateForm("estimatedDeliveryTimeEn", value)} value={form.estimatedDeliveryTimeEn} />
          <TextField label="Estimated delivery BN" onChange={(value) => updateForm("estimatedDeliveryTimeBn", value)} value={form.estimatedDeliveryTimeBn} />
          <TextField label="Free delivery above" onChange={(value) => updateForm("freeDeliveryAbove", value)} type="number" value={form.freeDeliveryAbove} />
          <TextField label="Sort order" onChange={(value) => updateForm("sortOrder", value)} type="number" value={form.sortOrder} />
          <div className="md:col-span-2">
            <CheckField
              checked={form.isActive}
              label="Active at checkout"
              onChange={(value) => updateForm("isActive", value)}
            />
          </div>
          <div className="sticky bottom-0 -mx-4 flex flex-col gap-3 border-t border-brand-line bg-white p-4 md:col-span-2 md:-mx-5 md:flex-row md:justify-end md:px-5">
            <Button onClick={onClose} type="button" variant="ghost">
              Cancel
            </Button>
            <Button disabled={isSaving} type="submit">
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {mode === "create" ? "Create Zone" : "Save Changes"}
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

function StatusPill({ zone }: { zone: AdminDeliveryZone }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-black leading-relaxed",
        zone.isArchived
          ? "bg-brand-ink/10 text-brand-muted"
          : zone.isActive
            ? "bg-brand-success/10 text-brand-success"
            : "bg-brand-cream text-brand-muted",
      )}
    >
      {zone.isArchived ? "Archived" : zone.isActive ? "Active" : "Inactive"}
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

function zoneToForm(zone: AdminDeliveryZone): ZoneFormState {
  return {
    nameEn: zone.name.en,
    nameBn: zone.name.bn,
    id: zone.id,
    slug: zone.slug,
    deliveryCharge: String(zone.deliveryCharge),
    estimatedDeliveryTimeEn: zone.estimatedDeliveryTime.en,
    estimatedDeliveryTimeBn: zone.estimatedDeliveryTime.bn,
    minimumOrderAmount: String(zone.minimumOrderAmount),
    freeDeliveryAbove: String(zone.freeDeliveryAbove),
    sortOrder: String(zone.sortOrder),
    isActive: zone.isActive,
  };
}

function toZoneInput(form: ZoneFormState): AdminDeliveryZoneInput {
  return {
    id: form.id || slugify(form.nameEn),
    slug: form.slug || slugify(form.nameEn),
    name: {
      en: form.nameEn,
      bn: form.nameBn,
    },
    deliveryCharge: Number(form.deliveryCharge),
    estimatedDeliveryTime: {
      en: form.estimatedDeliveryTimeEn,
      bn: form.estimatedDeliveryTimeBn,
    },
    minimumOrderAmount: Number(form.minimumOrderAmount),
    freeDeliveryAbove: Number(form.freeDeliveryAbove),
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
