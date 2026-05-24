import { CheckoutPage } from "@/components/checkout/checkout-page";
import { getCheckoutConfig } from "@/lib/checkout/get-checkout-config";
import { getSiteSettings } from "@/lib/settings/get-site-settings";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [checkoutConfig, settings] = await Promise.all([
    getCheckoutConfig(),
    getSiteSettings(),
  ]);

  return (
    <CheckoutPage
      deliveryZones={checkoutConfig.deliveryZones}
      settings={settings}
    />
  );
}
