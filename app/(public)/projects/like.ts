"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { setProjectLike } from "@/lib/db/likes";
import {
  anonymousLiker,
  likeCookie,
  likeNetwork,
  likeViewer,
} from "@/lib/like-viewer";

export async function saveLike(projectId: string, liked: boolean) {
  if (
    typeof projectId !== "string" ||
    !projectId ||
    projectId.length > 256 ||
    typeof liked !== "boolean"
  )
    return "Invalid project like.";

  const viewer = await likeViewer();
  const token = crypto.randomUUID();
  const result = await setProjectLike(
    projectId,
    liked,
    viewer ?? anonymousLiker(token),
    likeNetwork(await headers()),
  );
  if (result === "limited") return "Too many likes. Please try again later.";
  if (result === "missing") return "This project is no longer available.";

  if (!viewer && liked) {
    (await cookies()).set(likeCookie, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
    });
  }
  revalidatePath("/projects", "layout");
  revalidatePath("/builders");
}
