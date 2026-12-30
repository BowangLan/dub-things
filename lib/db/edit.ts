import type { InStatement, InValue, Row } from "@libsql/client";
import { activityStatements } from "./activity-sync";
import { database } from "./client";

// Keep permission checks and the resulting writes in the same transaction.
export async function edit(
  prepare: (
    getRow: (sql: string, ...args: InValue[]) => Promise<Row | undefined>,
    run: (sql: string, ...args: InValue[]) => void,
  ) => Promise<string>,
) {
  const tx = await database().transaction("write");
  try {
    const statements: InStatement[] = [];
    const path = await prepare(
      async (sql, ...args) => (await tx.execute({ sql, args })).rows[0],
      (sql, ...args) => {
        statements.push({ sql, args });
      },
    );
    // Only listing changes that invalidate a published snapshot need a refresh.
    const results = await tx.batch([
      ...statements,
      "SELECT synced_at FROM activity_summary WHERE stats IS NULL",
    ]);
    const synced = results.at(-1)?.rows[0]?.synced_at;
    if (synced) await tx.batch(activityStatements(String(synced)));
    await tx.commit();
    return path;
  } finally {
    tx.close();
  }
}

export class Invalid extends Error {}
export function check(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Invalid(message);
}
export function url(value: string) {
  check(
    /^https:\/\//i.test(value) &&
      URL.canParse(value) &&
      !new URL(value).username &&
      !new URL(value).password &&
      !/\s/.test(value),
    "Use valid HTTPS links without credentials.",
  );
  return value;
}
