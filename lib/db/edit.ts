import type { InStatement, InValue, Row } from "@libsql/client";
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
    await tx.batch(statements);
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
