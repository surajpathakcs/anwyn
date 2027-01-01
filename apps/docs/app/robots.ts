import type { MetadataRoute } from "next";
import { SITE } from "@/content/seo";

/** Everyone may read everything, AI assistants too. What shouldn't be found says so itself, in next.config.ts. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
