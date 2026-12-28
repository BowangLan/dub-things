import { likeViewer } from "@/lib/like-viewer";
import { connection } from "next/server";
import { Directory } from "@/components/projects/directory/directory";
import { listProjects } from "@/lib/services/projects";
import {
  directoryDescription,
  directoryUrl,
  homeUrl,
  JsonLd,
  pageMetadata,
} from "@/lib/seo";

const title = "Project Directory";

export const metadata = pageMetadata(directoryUrl, title, directoryDescription);

export default async function Projects() {
  await connection();
  return (
    <>
      <JsonLd
        data={{
          "@type": "CollectionPage",
          name: title,
          url: directoryUrl,
          description: directoryDescription,
          isPartOf: { "@type": "WebSite", name: "Dub Things", url: homeUrl },
        }}
      />
      <Directory projects={await listProjects(await likeViewer())} />
    </>
  );
}
