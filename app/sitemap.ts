import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();
  const publicRoutes = ["/", "/menu", "/cart", "/checkout", "/track-order"];

  return publicRoutes.map((route) => ({
    changeFrequency: route === "/" ? "weekly" : "daily" as const,
    lastModified: now,
    priority: route === "/" ? 1 : 0.8,
    url: `${siteUrl}${route}`,
  }));
}

function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}
