"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminAccess } from "./access";
import { manage, Invalid } from "@/lib/db/admin";
import { resolveRevokeRequest, setRevokeCode } from "@/lib/db/revoke";

function generateCode() {
  return randomBytes(4).toString("hex");
}

export async function reviewRevokeRequest(
  id: string,
  decision: "accept" | "decline",
) {
  if (!(await adminAccess()))
    return { error: "Administrator access required." };
  if (typeof id !== "string" || !["accept", "decline"].includes(decision))
    return { error: "Invalid revoke request." };
  const code = decision === "accept" ? generateCode() : null;
  try {
    if (!(await resolveRevokeRequest(id, code)))
      return {
        error:
          "This request is no longer available. Refresh to check the queue.",
      };
  } catch {
    return { error: "Could not review the request. Please try again." };
  }
  revalidatePath("/admin");
  return { code };
}

export async function updateRevokeCode(
  id: string,
  action: "generate" | "clear",
) {
  if (!(await adminAccess()))
    return { error: "Administrator access required." };
  if (typeof id !== "string" || !["generate", "clear"].includes(action))
    return { error: "Invalid revoke code request." };

  const code = action === "generate" ? generateCode() : null;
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
