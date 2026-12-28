import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { publicProjectIds } from "@/lib/db/directory";
import { directoryUrl, homeUrl, projectUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const projects = await publicProjectIds();
  return [
    { url: homeUrl },
    { url: directoryUrl },
    ...projects.map(({ id }) => ({ url: projectUrl(id) })),
  ];
}
