import type { Metadata } from "next";
import { CartProvider } from "@/components/cart/cart-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { I18nProvider } from "@/lib/i18n/provider";
import { getSiteSettings } from "@/lib/settings/get-site-settings";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const siteUrl = getSiteUrl();

  return {
    metadataBase: siteUrl,
    title: {
      default: settings.seo.siteTitle || settings.restaurantName,
      template: `%s | ${settings.restaurantName}`,
    },
    description: settings.seo.siteDescription,
    keywords: settings.seo.keywords,
    alternates: {
      canonical: "/",
    },
    openGraph: {
      title: settings.seo.siteTitle || settings.restaurantName,
      description: settings.seo.siteDescription,
      siteName: settings.restaurantName,
      type: "website",
      url: siteUrl,
    },
    robots: {
      follow: true,
      index: true,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();

  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body className="font-sans antialiased" suppressHydrationWarning>
        <I18nProvider>
          <CartProvider>
            <div className="flex min-h-screen flex-col">
              <SiteHeader settings={settings} />
              <main className="flex-1">{children}</main>
              <SiteFooter settings={settings} />
            </div>
          </CartProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

function getSiteUrl() {
  const value = process.env.NEXT_PUBLIC_SITE_URL?.trim();

  if (!value) {
    return new URL("http://localhost:3000");
  }

  try {
    return new URL(value);
  } catch {
    return new URL("http://localhost:3000");
  }
}
