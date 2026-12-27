"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminAccess } from "./access";
import { manage, Invalid } from "@/lib/db/admin";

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
