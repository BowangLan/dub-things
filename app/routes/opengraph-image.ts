import { createFileRoute } from "@tanstack/react-router";
import { directoryTitle } from "@/lib/seo";
import { shareImage } from "../public/share-image";
export const Route = createFileRoute("/opengraph-image")({
  server: {
    handlers: {
      GET: () => {
        return shareImage(directoryTitle, "Seattle · Bothell · Tacoma");
      },
    },
  },
});
