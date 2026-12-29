import { createServerFn } from "@tanstack/react-start";
import type { Change } from "./schedule";
import * as handlers from "./actions.server";
export const save = createServerFn({ method: "POST" })
  .validator(
    (input: { deny: string } | { change: Change; expected: string }) => input,
  )
  .handler(({ data }) => handlers.save(data));
