import { createFileRoute } from "@tanstack/react-router";
import { shareImage } from "../public/share-image";
export const Route = createFileRoute("/projects/opengraph-image")({
  server: {
    handlers: {
      GET: () => {
        return shareImage("Project Directory", "UW Student Projects");
      },
    },
  },
});
