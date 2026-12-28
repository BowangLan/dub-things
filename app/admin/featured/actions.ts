"use server";
import { revalidatePath } from "next/cache";
import { Invalid } from "@/lib/db/edit";
import { adminAccess } from "../access";
import { saveFeatures } from "./store";

export async function save(input: unknown) {
  const admin = await adminAccess();
  if (!admin) return "Administrator access required.";
  try {
    await saveFeatures(admin, input);
  } catch (error) {
    if (error instanceof Invalid) return error.message;
    console.error(
      "Feature update failed",
      error instanceof Error ? error.name : "unknown",
    );
    return "Could not save the schedule. Refresh and try again.";
  }
  revalidatePath("/", "layout");
  return "";
}
