import type { MetadataRoute } from "next";
import { homeUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: homeUrl + "sitemap.xml",
  };
}
