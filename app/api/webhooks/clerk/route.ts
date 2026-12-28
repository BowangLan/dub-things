import type { NextRequest } from "next/server";
import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { database } from "@/lib/db/client";

type ClerkUserPayload = {
  id?: unknown;
  first_name?: string | null;
  last_name?: string | null;
  username?: string | null;
  primary_email_address_id?: string | null;
  email_addresses?: Array<{
    id?: string | null;
    email_address?: string | null;
  }> | null;
};

function extractUserProfile(data: ClerkUserPayload) {
  const fullName = [data.first_name, data.last_name]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean)
    .join(" ");
  const username =
    typeof data.username === "string" ? data.username.trim() : "";
  const name = fullName || username || null;

  const emails = Array.isArray(data.email_addresses)
    ? data.email_addresses
    : [];
  const primary =
    emails.find((entry) => entry?.id === data.primary_email_address_id) ??
    emails[0];
  const email =
    typeof primary?.email_address === "string"
      ? primary.email_address.trim().toLowerCase() || null
      : null;

  return { name, email };
}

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
        const { name, email } = extractUserProfile(
          event.data as ClerkUserPayload,
        );
        await database().execute({
          sql: "INSERT INTO users (id, name, email) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name, email = excluded.email",
          args: [id, name, email],
        });
      }
    }
  }

  return new Response(null, { status: 204 });
}
