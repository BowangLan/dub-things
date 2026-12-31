import { getRequestHeaders, setCookie } from "@tanstack/react-start/server";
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
    likeNetwork(getRequestHeaders()),
  );
  if (result === "limited") return "Too many likes. Please try again later.";
  if (result === "missing") return "This project is no longer available.";

  if (!viewer && liked) {
    setCookie(likeCookie, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 365 * 24 * 60 * 60,
      path: "/",
    });
  }
  return result;
}
