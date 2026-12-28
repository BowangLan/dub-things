import { and, eq, isNotNull } from "drizzle-orm";
import { orm } from "./client";
import { unclaimed } from "./directory";
import { projects } from "./schema";

function eligible(id: string) {
  return and(
    eq(projects.id, id),
    isNotNull(projects.source_order),
    eq(projects.revoked, false),
    unclaimed,
  );
}

export async function setRevokeCode(id: string, code: string | null) {
  if (code !== null && (!code.trim() || code.length > 256)) return false;
  const hash =
    code === null
      ? null
      : await Bun.password.hash(code, {
          algorithm: "argon2id",
          memoryCost: 32768,
          timeCost: 3,
        });
  const db = orm();
  return (
    (await db
      .update(projects)
      .set({ revoke_code_hash: hash })
      .where(eligible(id))
      .returning({ id: projects.id })
      .get()) !== undefined
  );
}

export async function revokeProject(id: string, code: string) {
  if (!code.trim() || code.length > 256) return false;
  const db = orm();
  const hash = (
    await db
      .select({ hash: projects.revoke_code_hash })
      .from(projects)
      .where(eligible(id))
      .get()
  )?.hash;
  if (!hash || !(await Bun.password.verify(code, hash))) return false;
  // A team may have claimed the project or the code may have changed during verification.
  return (
    (await db
      .update(projects)
      .set({ revoked: true, revoke_code_hash: null })
      .where(and(eligible(id), eq(projects.revoke_code_hash, hash)))
      .returning({ id: projects.id })
      .get()) !== undefined
  );
}
