import { HomePage } from "@/components/home/home-page";
import { getHomepageContent } from "@/lib/homepage/get-homepage-content";
import { getSiteSettings } from "@/lib/settings/get-site-settings";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [settings, homepageContent] = await Promise.all([
    getSiteSettings(),
    getHomepageContent(),
  ]);

  return <HomePage homepageContent={homepageContent} settings={settings} />;
}
