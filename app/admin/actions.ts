import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import * as handlers from "./actions.server";
export const submit = createServerFn({ method: "POST" })
  .validator(z.instanceof(FormData))
  .handler(({ data }) => handlers.submit(data));
export const reviewRevokeRequest = createServerFn({ method: "POST" })
  .validator(
    z.object({ id: z.string(), decision: z.enum(["accept", "decline"]) }),
  )
  .handler(({ data }) => handlers.reviewRevokeRequest(data.id, data.decision));
export const updateRevokeCode = createServerFn({ method: "POST" })
  .validator(
    z.object({ id: z.string(), action: z.enum(["generate", "clear"]) }),
  )
  .handler(({ data }) => handlers.updateRevokeCode(data.id, data.action));
