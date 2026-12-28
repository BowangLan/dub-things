"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminAccess } from "./access";
import { manage, Invalid } from "@/lib/db/admin";
import { setRevokeCode } from "@/lib/db/revoke";

export async function updateRevokeCode(
  id: string,
  action: "generate" | "clear",
) {
  if (!(await adminAccess()))
    return { error: "Administrator access required." };
  if (typeof id !== "string" || !["generate", "clear"].includes(action))
    return { error: "Invalid revoke code request." };

  const code = action === "generate" ? randomBytes(4).toString("hex") : null;
  try {
    if (!(await setRevokeCode(id, code)))
      return {
        error:
          "Only published, unclaimed projects can have a revoke code. Refresh to check this project.",
      };
  } catch {
    return { error: "Could not update the revoke code. Try again." };
  }
  revalidatePath("/admin");
  revalidatePath("/projects/" + encodeURIComponent(id));
  return { code };
}

export async function submit(form: FormData) {
  if (!(await adminAccess())) return "Administrator access required.";
  let path: string;
  try {
    path = await manage(form);
  } catch (error) {
    if (error instanceof Invalid) return error.message;
    console.error(
      "Admin update failed",
      error instanceof Error ? error.name : "unknown",
    );
    return "Could not save. Check for duplicate IDs or missing records.";
  }
  revalidatePath("/", "layout");
  redirect(path + (path.includes("?") ? "&" : "?") + "saved=1");
}
