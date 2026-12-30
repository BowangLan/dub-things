import { createFileRoute } from "@tanstack/react-router";
import { publicProjectIds } from "@/lib/db/directory";
import { directoryUrl, homeUrl, projectUrl } from "@/lib/seo";
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const projects = await publicProjectIds();
        const urls = [
          homeUrl,
          directoryUrl,
          homeUrl + "updates",
          ...projects.map(({ id }) => projectUrl(id)),
        ];
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((url) => `<url><loc>${url}</loc></url>`).join("")}</urlset>`,
          { headers: { "Content-Type": "application/xml" } },
        );
      },
    },
  },
});
