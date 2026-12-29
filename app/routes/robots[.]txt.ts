import { createFileRoute } from "@tanstack/react-router";
import { homeUrl } from "@/lib/seo";
export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          "User-agent: *\nAllow: /\nSitemap: " + homeUrl + "sitemap.xml\n",
        ),
    },
  },
});
