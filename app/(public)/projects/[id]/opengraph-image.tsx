import { notFound } from "next/navigation";
import { connection } from "next/server";
import { projectPreview } from "@/lib/db/directory";
import { displayLabel } from "@/lib/utils";
import { shareImage } from "../../share-image";

export { size } from "../../share-image";
export const alt = "UW Student Project · dub-things";
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const project = await projectPreview((await params).id);
  if (!project) notFound();
  const campus = project.campus
    ? `UW ${project.campus}`
    : "University of Washington";
  return shareImage(
    project.name,
    `${displayLabel(project.category)} · ${campus}`,
    "UW Student Project",
  );
}
