import type { MetadataRoute } from "next";
import { site } from "@/lib/content";

/** Only a preview stays out of search results. A missing variable must never hide the live site. */
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${site.url}/sitemap.xml` };
}
