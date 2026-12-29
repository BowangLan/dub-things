import { auth } from "@clerk/tanstack-react-start/server";
import { createHash, createHmac } from "node:crypto";
import ipaddr from "ipaddr.js";
import { getCookie } from "@tanstack/react-start/server";
import { cache } from "react";
import { z } from "zod";
import type { Liker } from "./db/likes";

export const likeCookie = "dub-likes";

export function anonymousLiker(token: string): Liker {
  return {
    userId: null,
    anonymousId: createHash("sha256").update(token).digest("hex"),
  };
}

export const likeViewer = cache(async (): Promise<Liker | undefined> => {
  const { userId } = await auth();
  if (userId) return { userId, anonymousId: null };
  const token = getCookie(likeCookie);
  if (token && z.uuidv4().safeParse(token).success)
    return anonymousLiker(token);
});

export function likeNetwork(headers: Headers) {
  // Only trust the platform's own header. Share one fallback budget elsewhere.
  const address =
    process.env.VERCEL === "1" && headers.get("x-vercel-forwarded-for");
  if (!address || !ipaddr.isValid(address)) return "unknown";
  // Use the full IPv4 address or the IPv6 /64, including mapped IPv4 clients.
  const prefix = ipaddr.process(address).toByteArray().slice(0, 8);
  return createHmac("sha256", process.env.CLERK_SECRET_KEY!)
    .update("like-network:")
    .update(Buffer.from(prefix))
    .digest("hex");
}
