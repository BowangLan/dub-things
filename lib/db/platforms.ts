import type { Row } from "@libsql/client";
import { z } from "zod";
import { projectPlatforms } from "../project-platforms";
import { check } from "./edit";

export const platformSelection = z
  .array(z.enum(projectPlatforms))
  .min(1)
  .refine((values) => new Set(values).size === values.length);

export function selectedPlatforms(form: FormData) {
  const selection = platformSelection.safeParse(form.getAll("platforms"));
  check(selection.success, "Choose one or more platforms from the list.");
  return JSON.stringify(
    projectPlatforms.filter((p) => selection.data.includes(p)),
  );
}

// Raw libSQL queries bypass Drizzle's JSON column decoder.
export function decodePlatforms<T extends { platforms: string } | Row>({
  platforms,
  ...row
}: T) {
  return {
    ...row,
    platforms: platformSelection.parse(JSON.parse(String(platforms))),
  };
}
