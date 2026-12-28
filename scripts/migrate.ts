import type { Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { database } from "../lib/db/client";

export async function migrateDirectory(client: Client) {
  await migrate(drizzle(client), { migrationsFolder: "drizzle" });
}

if (import.meta.main) {
  const client = database();
  try {
    await migrateDirectory(client);
    console.log("Directory migrations are up to date.");
  } finally {
    client.close();
  }
}
