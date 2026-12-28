"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { updateDashboard } from "@/lib/db/dashboard";
import { Invalid } from "@/lib/db/edit";
import { dashboardUser } from "./access";

export async function submit(form: FormData) {
  const user = await dashboardUser();
  if (!user) return "Sign in with a verified email address to continue.";
  let path: string;
  try {
    path = await updateDashboard(user, form);
  } catch (error) {
    if (error instanceof Invalid) return error.message;
    console.error(
      "Dashboard update failed",
      error instanceof Error ? error.name : "unknown",
    );
    return "Couldn’t save your changes. Please try again.";
  }
  revalidatePath("/", "layout");
  redirect(path + (path.includes("?") ? "&" : "?") + "saved=1");
}
