import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { builderQueryLimit } from "@/lib/builder-pagination";
import { listBuilderPage } from "@/lib/services/projects";

export const loadPage = createServerFn()
  .validator(
    z.object({
      query: z.string().max(builderQueryLimit),
      offset: z.int().nonnegative(),
    }),
  )
  .handler(({ data }) => listBuilderPage(data));

export type BuilderPage = Awaited<ReturnType<typeof loadPage>>;
