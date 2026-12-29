import { createFileRoute } from "@tanstack/react-router";
import { projectPreview } from "@/lib/db/directory";
import { displayLabel } from "@/lib/utils";
import { shareImage } from "../public/share-image";
export const Route = createFileRoute("/projects/$id/opengraph-image")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const project = await projectPreview(params.id);
        if (!project) return new Response(null, { status: 404 });
        const campus = project.campus
          ? `UW ${project.campus}`
          : "University of Washington";
        return shareImage(
          project.name,
          `${displayLabel(project.category)} · ${campus}`,
          "Dub Things · Projects",
        );
      },
    },
  },
});
