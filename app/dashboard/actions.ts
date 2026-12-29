import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import * as handlers from "./actions.server";
export const submit = createServerFn({ method: "POST" })
  .validator(z.instanceof(FormData))
  .handler(({ data }) => handlers.submit(data));
