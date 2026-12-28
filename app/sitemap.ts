import type { MetadataRoute } from "next";
import { homeUpdated, privacy, site } from "@/lib/content";
import { servicePages } from "@/lib/service-pages";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: site.url, lastModified: homeUpdated },
    ...servicePages.map(({ path, updated }) => ({
      url: `${site.url}${path}`,
      lastModified: updated,
    })),
    { url: `${site.url}/privacy`, lastModified: privacy.updated },
  ];
}
