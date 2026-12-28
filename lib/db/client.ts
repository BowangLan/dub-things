import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

let client: Client | undefined;

export function database() {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;
    if (!url || (!url.startsWith("file:") && !authToken))
      throw new Error("Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.");
    client = createClient({
      url: url.replace(/^libsql:/, "https:"),
      authToken,
    });
  }
  return client;
}

export function orm() {
  return drizzle(database());
}
