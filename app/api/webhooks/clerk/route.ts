import type { NextRequest } from "next/server";
import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { database } from "@/lib/db/client";

export async function POST(request: NextRequest) {
  const signingSecret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
  if (!signingSecret) return new Response(null, { status: 503 });

  let event;
  try {
    event = await verifyWebhook(request, { signingSecret });
  } catch {
    return new Response(null, { status: 400 });
  }

  switch (event.type) {
    case "user.created":
    case "user.updated":
    case "user.deleted": {
      const id = event.data?.id;
      if (typeof id !== "string" || !id.trim())
        return new Response(null, { status: 400 });

      if (event.type === "user.deleted") {
        await database().batch(
          [
            { sql: "DELETE FROM team_members WHERE user_id = ?", args: [id] },
            { sql: "DELETE FROM users WHERE id = ?", args: [id] },
          ],
          "write",
        );
      } else {
        await database().execute({
          sql: "INSERT INTO users (id) VALUES (?) ON CONFLICT(id) DO NOTHING",
          args: [id],
        });
      }
    }
  }

  return new Response(null, { status: 204 });
}
