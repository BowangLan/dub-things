import { Directory } from "@/components/projects/directory/directory";
import { listProjects } from "@/lib/services/projects";
import {
  directoryDescription,
  directoryTitle,
  homeUrl,
  JsonLd,
  pageMetadata,
} from "@/lib/seo";
import { connection } from "next/server";

export const metadata = pageMetadata(
  homeUrl,
  directoryTitle,
  directoryDescription,
);

export default async function Home() {
  await connection();
  return (
    <>
      <JsonLd
        data={{
          "@type": "WebSite",
          name: "dub-things",
          url: homeUrl,
          description: directoryDescription,
          hasPart: {
            "@type": "CollectionPage",
            name: directoryTitle,
            url: homeUrl,
          },
        }}
      />
      <Directory projects={await listProjects()} />
    </>
  );
}
