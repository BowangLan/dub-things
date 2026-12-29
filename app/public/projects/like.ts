import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import * as handlers from "./like.server";
export const saveLike = createServerFn({ method: "POST" })
  .validator(z.object({ projectId: z.string(), liked: z.boolean() }))
  .handler(({ data }) => handlers.saveLike(data.projectId, data.liked));
