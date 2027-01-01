import type { MetadataRoute } from "next";
import { addresses, SITE } from "@/content/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return addresses.map((address) => ({ url: new URL(address, SITE).href }));
}
