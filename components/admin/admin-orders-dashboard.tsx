"use client";

/**
 * Admin orders dashboard.
 * Handles Firebase Auth session state, order filtering/search, order detail
 * modal state, and server-action status updates for operations staff.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  LogOut,
  PackageCheck,
  Search,
  X,
} from "lucide-react";
import {
  getAdminOrderById,
  getAdminOrders,
  updateOrderAndPaymentStatus,
  updateOrderStatus,
  updatePaymentStatus,
  verifyAdminAccess,
} from "@/app/actions/admin-orders";
import { AdminHeader } from "@/components/admin/admin-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SafeImage } from "@/components/ui/safe-image";
import { Section } from "@/components/ui/section";
import { firebaseAuth } from "@/lib/firebase/client";
import { useI18n } from "@/lib/i18n/provider";
import { fadeUp, staggerContainer } from "@/lib/motion/variants";
import { formatPrice } from "@/lib/utils/format-price";
import { cn } from "@/lib/utils/cn";
import type { AdminOrder, OrderStatus, PaymentStatus } from "@/types/order";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";

type AuthState = "checking" | "signedOut" | "verifying" | "authorized" | "unauthorized";
type OrderFilter =
  | "all"
  | "pending"
  | "payment_submitted"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

const orderStatuses: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const paymentStatuses: PaymentStatus[] = [
  "pending",
  "payment_submitted",
  "payment_verified",
  "failed",
  "refunded",
];

const filters: OrderFilter[] = [
  "all",
  "pending",
  "payment_submitted",
  "confirmed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export function AdminOrdersDashboard() {
  const { dictionary, locale } = useI18n();
  const copy = dictionary.adminPage;

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  const [authState, setAuthState] = useState<AuthState>("checking");
  const [user, setUser] = useState<User | null>(null);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState("");

  // ---------------------------------------------------------------------------
  // Event handlers
  // ---------------------------------------------------------------------------
  const loadOrders = useCallback(
    async (currentUser: User | null = user) => {
      if (!currentUser) {
        return;
      }

      setIsLoadingOrders(true);
      setOrdersError("");

      try {
        const idToken = await currentUser.getIdToken(true);
        const result = await getAdminOrders(idToken);

        if (!result.success) {
          setOrdersError(result.error);
          return;
        }

        setOrders(result.orders);
        setSelectedOrder((currentSelected) =>
          currentSelected
            ? result.orders.find(
                (order) => order.orderId === currentSelected.orderId,
              ) ?? currentSelected
            : null,
        );
      } catch {
        setOrdersError(copy.errors.load);
      } finally {
        setIsLoadingOrders(false);
      }
    },
    [copy.errors.load, user],
  );

  useEffect(() => {
    return onAuthStateChanged(firebaseAuth, async (currentUser) => {
      setUser(currentUser);
      setLoginError("");
      setOrdersError("");
      setFeedback("");

      if (!currentUser) {
        setAuthState("signedOut");
        setAdminEmail("");
        setOrders([]);
        setSelectedOrder(null);
        return;
      }

      setAuthState("verifying");

      try {
        const idToken = await currentUser.getIdToken();
        const access = await verifyAdminAccess(idToken);

        if (!access.success) {
          setAuthState("unauthorized");
          setAdminEmail(access.email ?? currentUser.email ?? "");
          setLoginError(access.error);
          return;
        }

        setAuthState("authorized");
        setAdminEmail(access.email);
        await loadOrders(currentUser);
      } catch {
        setAuthState("unauthorized");
        setLoginError(copy.errors.session);
      }
    });
  }, [copy.errors.session, loadOrders]);

  const stats = useMemo(() => getOrderStats(orders), [orders]);

  const filteredOrders = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesFilter =
        filter === "all" ||
        order.orderStatus === filter ||
        order.paymentStatus === filter;
      const matchesSearch =
        !normalizedQuery ||
        order.orderNumber.toLowerCase().includes(normalizedQuery) ||
        order.customerPhone.toLowerCase().includes(normalizedQuery) ||
        order.customerName.toLowerCase().includes(normalizedQuery);

      return matchesFilter && matchesSearch;
    });
  }, [filter, orders, searchQuery]);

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
      setLoginError(copy.errors.login);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut(firebaseAuth);
  };

  const openOrder = async (orderId: string) => {
    if (!user) {
      return;
    }

    setOrdersError("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await getAdminOrderById(idToken, orderId);

      if (!result.success) {
        setOrdersError(result.error);
        return;
      }

      setSelectedOrder(result.order);
    } catch {
      setOrdersError(copy.errors.detail);
    }
  };

  const handleOrderStatusUpdate = async (
    orderId: string,
    status: OrderStatus,
  ) => {
    if (!user) {
      return;
    }

    setUpdatingStatus(`order-${status}`);
    setFeedback("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await updateOrderStatus(idToken, orderId, status);
      handleStatusResult(result, copy.feedback.orderUpdated);
    } catch {
      setFeedback(copy.errors.update);
    } finally {
      setUpdatingStatus("");
    }
  };

  const handlePaymentStatusUpdate = async (
    orderId: string,
    status: PaymentStatus,
  ) => {
    if (!user) {
      return;
    }

    setUpdatingStatus(`payment-${status}`);
    setFeedback("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await updatePaymentStatus(idToken, orderId, status);
      handleStatusResult(result, copy.feedback.paymentUpdated);
    } catch {
      setFeedback(copy.errors.update);
    } finally {
      setUpdatingStatus("");
    }
  };

  const handleVerifyAndConfirm = async (orderId: string) => {
    if (!user) {
      return;
    }

    setUpdatingStatus("verify-confirm");
    setFeedback("");

    try {
      const idToken = await user.getIdToken(true);
      const result = await updateOrderAndPaymentStatus(idToken, orderId, {
        paymentStatus: "payment_verified",
        orderStatus: "confirmed",
      });
      handleStatusResult(result, copy.feedback.bothUpdated);
    } catch {
      setFeedback(copy.errors.update);
    } finally {
      setUpdatingStatus("");
    }
  };

  const handleStatusResult = (
    result:
      | Awaited<ReturnType<typeof updateOrderStatus>>
      | Awaited<ReturnType<typeof updatePaymentStatus>>,
    successMessage: string,
  ) => {
    if (!result.success) {
      setFeedback(result.error);
      return;
    }

    setOrders((currentOrders) =>
      currentOrders.map((order) =>
        order.orderId === result.order.orderId ? result.order : order,
      ),
    );
    setSelectedOrder(result.order);
    setFeedback(successMessage);
  };

  if (authState === "checking" || authState === "verifying") {
    return (
      <Section className="py-12">
        <Card className="mx-auto flex max-w-xl items-center gap-3 p-6">
          <Loader2 className="h-5 w-5 animate-spin text-brand-red" />
          <p className="font-bold leading-7 text-brand-muted">
            {authState === "checking"
              ? copy.loading.checking
              : copy.loading.verifying}
          </p>
        </Card>
      </Section>
    );
  }

  if (authState === "signedOut") {
    return (
      <AdminLogin
        copy={copy}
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
            {copy.unauthorized.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-brand-muted">
            {copy.unauthorized.text}
          </p>
          {adminEmail ? (
            <p className="mt-3 rounded-lg bg-brand-cream p-3 text-sm font-bold leading-6 text-brand-ink">
              {adminEmail}
            </p>
          ) : null}
          <Button className="mt-5" onClick={handleLogout} type="button">
            <LogOut className="h-5 w-5" />
            {copy.logout}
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
          eyebrow={copy.eyebrow}
          logoutLabel={copy.logout}
          onLogout={handleLogout}
          subtitle={copy.subtitle}
          title={copy.title}
        />

        <motion.div
          className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
          variants={fadeUp}
        >
          <StatCard label={copy.stats.total} value={stats.total.toString()} />
          <StatCard label={copy.stats.pending} value={stats.pending.toString()} />
          <StatCard
            label={copy.stats.paymentSubmitted}
            value={stats.paymentSubmitted.toString()}
          />
          <StatCard label={copy.stats.active} value={stats.active.toString()} />
          <StatCard
            label={copy.stats.todayRevenue}
            value={formatPrice(stats.todayRevenue, locale)}
          />
        </motion.div>

        <motion.div className="mt-6 grid gap-4 lg:grid-cols-[1fr_24rem]" variants={fadeUp}>
          <Card className="overflow-hidden">
            <div className="border-b border-brand-line bg-white p-4">
              <div className="grid gap-3 lg:grid-cols-[1fr_auto]">
                <label className="relative">
                  <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                  <input
                    className="h-12 w-full rounded-lg border border-brand-line bg-brand-cream pl-11 pr-4 text-sm font-bold leading-relaxed text-brand-ink outline-none transition placeholder:text-brand-muted/70 focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={copy.searchPlaceholder}
                    value={searchQuery}
                  />
                </label>
                <Button
                  disabled={isLoadingOrders}
                  onClick={() => loadOrders()}
                  type="button"
                  variant="secondary"
                >
                  {isLoadingOrders ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : null}
                  {copy.refresh}
                </Button>
              </div>
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
                {filters.map((filterId) => (
                  <button
                    className={cn(
                      "shrink-0 rounded-full border px-4 py-2 text-sm font-black leading-relaxed transition",
                      filter === filterId
                        ? "border-brand-red bg-brand-red text-white"
                        : "border-brand-line bg-white text-brand-ink hover:border-brand-red/40",
                    )}
                    key={filterId}
                    onClick={() => setFilter(filterId)}
                    type="button"
                  >
                    {copy.filters[filterId]}
                  </button>
                ))}
              </div>
            </div>

            {ordersError ? (
              <FeedbackMessage tone="error" value={ordersError} />
            ) : null}
            {feedback ? <FeedbackMessage value={feedback} /> : null}

            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[58rem] text-left">
                <thead className="bg-brand-cream text-xs font-black uppercase leading-relaxed text-brand-muted">
                  <tr>
                    <th className="px-4 py-3">{copy.table.order}</th>
                    <th className="px-4 py-3">{copy.table.customer}</th>
                    <th className="px-4 py-3">{copy.table.payment}</th>
                    <th className="px-4 py-3">{copy.table.orderStatus}</th>
                    <th className="px-4 py-3">{copy.table.total}</th>
                    <th className="px-4 py-3">{copy.table.created}</th>
                    <th className="px-4 py-3">{copy.table.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-line">
                  {filteredOrders.map((order) => (
                    <tr className="align-top" key={order.orderId}>
                      <td className="px-4 py-4">
                        <p className="font-black leading-snug text-brand-ink">
                          {order.orderNumber}
                        </p>
                        <p className="mt-1 text-xs font-bold leading-5 text-brand-muted">
                          {order.customerPhone}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-black leading-snug text-brand-ink">
                          {order.customerName}
                        </p>
                        <p className="mt-1 text-xs font-bold leading-5 text-brand-muted">
                          {order.deliveryZoneName}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge label={copy.paymentMethods[order.paymentMethod]} />
                        <div className="mt-2">
                          <StatusBadge
                            label={copy.paymentStatuses[order.paymentStatus]}
                            status={order.paymentStatus}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge
                          label={copy.orderStatuses[order.orderStatus]}
                          status={order.orderStatus}
                        />
                      </td>
                      <td className="px-4 py-4 font-black leading-snug text-brand-red">
                        {formatPrice(order.total, locale)}
                      </td>
                      <td className="px-4 py-4 text-sm font-bold leading-6 text-brand-muted">
                        {formatDateTime(order.createdAt, locale)}
                      </td>
                      <td className="px-4 py-4">
                        <Button
                          onClick={() => openOrder(order.orderId)}
                          size="sm"
                          type="button"
                        >
                          <Eye className="h-4 w-4" />
                          {copy.viewDetails}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-4 lg:hidden">
              {filteredOrders.map((order) => (
                <OrderMobileCard
                  copy={copy}
                  key={order.orderId}
                  locale={locale}
                  onOpen={() => openOrder(order.orderId)}
                  order={order}
                />
              ))}
            </div>

            {!isLoadingOrders && !filteredOrders.length ? (
              <div className="p-8 text-center">
                <PackageCheck className="mx-auto h-12 w-12 text-brand-orange" />
                <h2 className="mt-4 text-2xl font-black leading-[1.16] text-brand-ink">
                  {copy.empty.title}
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-brand-muted">
                  {copy.empty.text}
                </p>
              </div>
            ) : null}
          </Card>

          <Card className="hidden h-fit p-5 lg:block">
            <h2 className="text-xl font-black leading-snug text-brand-ink">
              {copy.workflow.title}
            </h2>
            <div className="mt-4 grid gap-3">
              {copy.workflow.steps.map((step, index) => (
                <div
                  className="rounded-lg bg-brand-cream p-4"
                  key={step.title}
                >
                  <p className="text-xs font-black uppercase leading-relaxed text-brand-orange">
                    {copy.workflow.step} {index + 1}
                  </p>
                  <h3 className="mt-1 font-black leading-snug text-brand-ink">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm leading-7 text-brand-muted">
                    {step.text}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </motion.div>
      </motion.div>

      {selectedOrder ? (
        <OrderDetailPanel
          copy={copy}
          isUpdating={updatingStatus}
          locale={locale}
          onClose={() => setSelectedOrder(null)}
          onConfirmBoth={handleVerifyAndConfirm}
          onOrderStatusChange={handleOrderStatusUpdate}
          onPaymentStatusChange={handlePaymentStatusUpdate}
          order={selectedOrder}
        />
      ) : null}
    </Section>
  );
}

function AdminLogin({
  copy,
  email,
  error,
  isSigningIn,
  onEmailChange,
  onLogin,
  onPasswordChange,
  password,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["adminPage"];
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
            {copy.login.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-black leading-[1.12]">
            {copy.login.title}
          </h1>
          <p className="mt-3 text-sm leading-7 text-white/70">
            {copy.login.subtitle}
          </p>
        </div>
        <form
          className="grid gap-4 p-6"
          onSubmit={(event) => {
            event.preventDefault();
            onLogin();
          }}
        >
          <label className="grid gap-2">
            <span className="text-sm font-black leading-relaxed text-brand-ink">
              {copy.login.email}
            </span>
            <input
              className="h-12 rounded-lg border border-brand-line bg-brand-cream px-4 text-sm font-bold leading-relaxed outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
              onChange={(event) => onEmailChange(event.target.value)}
              placeholder="owner@example.com"
              type="email"
              value={email}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-black leading-relaxed text-brand-ink">
              {copy.login.password}
            </span>
            <input
              className="h-12 rounded-lg border border-brand-line bg-brand-cream px-4 text-sm font-bold leading-relaxed outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
              onChange={(event) => onPasswordChange(event.target.value)}
              placeholder="********"
              type="password"
              value={password}
            />
          </label>
          {error ? <FeedbackMessage tone="error" value={error} /> : null}
          <Button disabled={isSigningIn} size="lg" type="submit">
            {isSigningIn ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {isSigningIn ? copy.login.signingIn : copy.login.button}
          </Button>
        </form>
      </Card>
    </Section>
  );
}

function OrderDetailPanel({
  copy,
  isUpdating,
  locale,
  onClose,
  onConfirmBoth,
  onOrderStatusChange,
  onPaymentStatusChange,
  order,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["adminPage"];
  isUpdating: string;
  locale: ReturnType<typeof useI18n>["locale"];
  onClose: () => void;
  onConfirmBoth: (orderId: string) => void;
  onOrderStatusChange: (orderId: string, status: OrderStatus) => void;
  onPaymentStatusChange: (orderId: string, status: PaymentStatus) => void;
  order: AdminOrder;
}) {
  const isManualPayment =
    order.paymentMethod === "bkash" || order.paymentMethod === "nagad";

  return (
    <div className="fixed inset-0 z-[80] bg-brand-ink/60 p-3 backdrop-blur-sm md:p-6">
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className="ml-auto flex h-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-soft"
        initial={{ opacity: 0, y: 24 }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-brand-line bg-brand-cream p-4 md:p-5">
          <div>
            <p className="text-sm font-black uppercase leading-relaxed text-brand-orange">
              {copy.detail.title}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-[1.16] text-brand-ink md:text-3xl">
              {order.orderNumber}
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

        <div className="grid gap-5 overflow-y-auto p-4 md:p-5">
          {isManualPayment ? (
            <div className="rounded-lg border border-brand-yellow/60 bg-brand-yellow/20 p-4">
              <p className="text-xs font-black uppercase leading-relaxed text-brand-orange">
                {copy.manualPayment.title}
              </p>
              <h3 className="mt-2 text-xl font-black leading-snug text-brand-ink">
                {copy.manualPayment.heading}
              </h3>
              <div className="mt-3 grid gap-2 text-sm leading-7 text-brand-muted">
                {copy.manualPayment.steps.map((step) => (
                  <p key={step}>{step}</p>
                ))}
              </div>
              <p className="mt-4 rounded-lg bg-white p-3 text-sm font-black leading-7 text-brand-ink">
                {copy.detail.transactionId}:{" "}
                <span className="text-brand-red">
                  {order.transactionId || copy.detail.none}
                </span>
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Button
                  disabled={Boolean(isUpdating)}
                  onClick={() =>
                    onPaymentStatusChange(order.orderId, "payment_verified")
                  }
                  type="button"
                >
                  {isUpdating === "payment-payment_verified" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5" />
                  )}
                  {copy.manualPayment.markVerified}
                </Button>
                <Button
                  disabled={Boolean(isUpdating)}
                  onClick={() => onConfirmBoth(order.orderId)}
                  type="button"
                  variant="secondary"
                >
                  {isUpdating === "verify-confirm" ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : null}
                  {copy.manualPayment.verifyAndConfirm}
                </Button>
              </div>
            </div>
          ) : null}

          <div className="grid gap-3 md:grid-cols-2">
            <DetailTile label={copy.detail.customerName} value={order.customerName} />
            <DetailTile label={copy.detail.phone} value={order.customerPhone} />
            <DetailTile
              label={copy.detail.email}
              value={order.customerEmail || copy.detail.none}
            />
            <DetailTile
              label={copy.detail.created}
              value={formatDateTime(order.createdAt, locale)}
            />
            <DetailTile
              className="md:col-span-2"
              label={copy.detail.deliveryAddress}
              value={order.deliveryAddress}
            />
            <DetailTile
              label={copy.detail.deliveryZone}
              value={order.deliveryZoneName}
            />
            <DetailTile
              label={copy.detail.estimatedDelivery}
              value={order.estimatedDeliveryTime}
            />
            <DetailTile
              className="md:col-span-2"
              label={copy.detail.orderNote}
              value={order.orderNote || copy.detail.none}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <StatusControl
              disabled={Boolean(isUpdating)}
              label={copy.detail.paymentStatus}
              onChange={(status) => onPaymentStatusChange(order.orderId, status)}
              options={paymentStatuses}
              statusLabels={copy.paymentStatuses}
              value={order.paymentStatus}
            />
            <StatusControl
              disabled={Boolean(isUpdating)}
              label={copy.detail.orderStatus}
              onChange={(status) => onOrderStatusChange(order.orderId, status)}
              options={orderStatuses}
              statusLabels={copy.orderStatuses}
              value={order.orderStatus}
            />
          </div>

          <div>
            <h3 className="text-xl font-black leading-snug text-brand-ink">
              {copy.detail.items}
            </h3>
            <div className="mt-3 grid gap-3">
              {order.items.map((item, index) => (
                <AdminOrderItem
                  copy={copy}
                  item={item}
                  key={`${item.foodId}-${index}`}
                  locale={locale}
                />
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-brand-cream p-4">
            <SummaryRow
              label={copy.detail.subtotal}
              value={formatPrice(order.subtotal, locale)}
            />
            <SummaryRow
              label={copy.detail.deliveryCharge}
              value={formatPrice(order.deliveryCharge, locale)}
            />
            <SummaryRow
              label={copy.detail.discount}
              value={`- ${formatPrice(order.discountAmount, locale)}`}
            />
            <SummaryRow
              label={copy.detail.total}
              strong
              value={formatPrice(order.total, locale)}
            />
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function OrderMobileCard({
  copy,
  locale,
  onOpen,
  order,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["adminPage"];
  locale: ReturnType<typeof useI18n>["locale"];
  onOpen: () => void;
  order: AdminOrder;
}) {
  return (
    <div className="rounded-lg border border-brand-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-black leading-snug text-brand-ink">
            {order.orderNumber}
          </h3>
          <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
            {order.customerName} · {order.customerPhone}
          </p>
        </div>
        <p className="font-black leading-snug text-brand-red">
          {formatPrice(order.total, locale)}
        </p>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <StatusBadge
          label={copy.orderStatuses[order.orderStatus]}
          status={order.orderStatus}
        />
        <StatusBadge
          label={copy.paymentStatuses[order.paymentStatus]}
          status={order.paymentStatus}
        />
      </div>
      <Button className="mt-4 w-full" onClick={onOpen} type="button">
        <Eye className="h-4 w-4" />
        {copy.viewDetails}
      </Button>
    </div>
  );
}

function AdminOrderItem({
  copy,
  item,
  locale,
}: {
  copy: ReturnType<typeof useI18n>["dictionary"]["adminPage"];
  item: AdminOrder["items"][number];
  locale: ReturnType<typeof useI18n>["locale"];
}) {
  return (
    <div className="grid grid-cols-[5rem_1fr] gap-3 rounded-lg border border-brand-line bg-white p-3">
      <SafeImage
        alt={item.name}
        className="h-20 rounded-lg"
        placeholderClassName="[&_span]:hidden"
        sizes="5rem"
        src={item.image}
      />
      <div>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="font-black leading-snug text-brand-ink">
              {item.name}
            </h4>
            <p className="mt-1 text-sm font-bold leading-6 text-brand-muted">
              {copy.detail.qty}: {item.quantity}
            </p>
          </div>
          <p className="shrink-0 text-sm font-black leading-6 text-brand-red">
            {formatPrice(item.itemTotal, locale)}
          </p>
        </div>
        <div className="mt-2 space-y-1 text-xs leading-5 text-brand-muted">
          {item.selectedSpiceLevel ? (
            <OptionText
              label={copy.detail.spice}
              value={item.selectedSpiceLevel.name}
            />
          ) : null}
          <OptionList
            label={copy.detail.addons}
            none={copy.detail.none}
            options={item.selectedAddons}
          />
          <OptionList
            label={copy.detail.toppings}
            none={copy.detail.none}
            options={item.selectedToppings}
          />
          {item.selectedComboOption ? (
            <OptionText
              label={copy.detail.combo}
              value={item.selectedComboOption.name}
            />
          ) : null}
          {item.includedItems?.length ? (
            <OptionText
              label={copy.detail.includedItems}
              value={item.includedItems.join(", ")}
            />
          ) : null}
          {item.customerNote ? (
            <OptionText label={copy.detail.itemNote} value={item.customerNote} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function StatusControl<TStatus extends OrderStatus | PaymentStatus>({
  disabled,
  label,
  onChange,
  options,
  statusLabels,
  value,
}: {
  disabled: boolean;
  label: string;
  onChange: (value: TStatus) => void;
  options: TStatus[];
  statusLabels: Record<TStatus, string>;
  value: TStatus;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-sm font-black leading-relaxed text-brand-ink">
        {label}
      </span>
      <select
        className="h-12 rounded-lg border border-brand-line bg-white px-4 text-sm font-black leading-relaxed text-brand-ink outline-none focus:border-brand-red focus:ring-4 focus:ring-brand-red/10"
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as TStatus)}
        value={value}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {statusLabels[option]}
          </option>
        ))}
      </select>
    </label>
  );
}

function DetailTile({
  className,
  label,
  value,
}: {
  className?: string;
  label: string;
  value: string;
}) {
  return (
    <div className={cn("rounded-lg bg-brand-cream p-4", className)}>
      <p className="text-xs font-black uppercase leading-relaxed text-brand-muted">
        {label}
      </p>
      <p className="mt-1 font-black leading-snug text-brand-ink">{value}</p>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-black uppercase leading-relaxed text-brand-muted">
        {label}
      </p>
      <p className="mt-2 text-2xl font-black leading-tight text-brand-ink">
        {value}
      </p>
    </Card>
  );
}

function StatusBadge({
  label,
  status,
}: {
  label: string;
  status?: OrderStatus | PaymentStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-black leading-relaxed",
        status === "delivered" || status === "payment_verified"
          ? "bg-brand-success/10 text-brand-success"
          : status === "cancelled" || status === "failed"
            ? "bg-brand-red/10 text-brand-red"
            : status === "payment_submitted" || status === "preparing"
              ? "bg-brand-yellow/30 text-brand-ink"
              : "bg-brand-cream text-brand-muted",
      )}
    >
      {label}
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

function SummaryRow({
  label,
  strong = false,
  value,
}: {
  label: string;
  strong?: boolean;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-brand-line py-2 text-sm font-bold leading-6 last:border-b-0">
      <span className={strong ? "text-brand-ink" : "text-brand-muted"}>
        {label}
      </span>
      <span
        className={
          strong
            ? "text-xl font-black leading-tight text-brand-red"
            : "text-brand-ink"
        }
      >
        {value}
      </span>
    </div>
  );
}

function OptionText({ label, value }: { label: string; value: string }) {
  return (
    <p>
      <span className="font-black text-brand-ink">{label}: </span>
      {value}
    </p>
  );
}

function OptionList({
  label,
  none,
  options,
}: {
  label: string;
  none: string;
  options: AdminOrder["items"][number]["selectedAddons"];
}) {
  return (
    <p>
      <span className="font-black text-brand-ink">{label}: </span>
      {options.length ? options.map((option) => option.name).join(", ") : none}
    </p>
  );
}

function getOrderStats(orders: AdminOrder[]) {
  const todayKey = new Date().toDateString();

  return {
    total: orders.length,
    pending: orders.filter((order) => order.orderStatus === "pending").length,
    paymentSubmitted: orders.filter(
      (order) => order.paymentStatus === "payment_submitted",
    ).length,
    active: orders.filter(
      (order) =>
        order.orderStatus === "preparing" ||
        order.orderStatus === "out_for_delivery",
    ).length,
    todayRevenue: orders
      .filter((order) => {
        if (!order.createdAt) {
          return false;
        }

        return new Date(order.createdAt).toDateString() === todayKey;
      })
      .reduce((sum, order) => sum + order.total, 0),
  };
}

function formatDateTime(
  value: string | null,
  locale: ReturnType<typeof useI18n>["locale"],
) {
  if (!value) {
    return "-";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
