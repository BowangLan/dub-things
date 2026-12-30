import { and, eq, isNotNull, isNull, sql } from "drizzle-orm";
import { activityStatements } from "./activity-sync";
import { database, orm } from "./client";
import { unclaimed } from "./directory";
import { z } from "zod";
import { projects, revokeRequests } from "./schema";

function eligible(id: string) {
  return and(
    eq(projects.id, id),
    isNotNull(projects.source_order),
    eq(projects.revoked, false),
    unclaimed,
  );
}

function hashCode(code: string) {
  return Bun.password.hash(code, {
    algorithm: "argon2id",
    memoryCost: 32768,
    timeCost: 3,
  });
}

const requestFields = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().max(254).toLowerCase().pipe(z.email()),
  additional_info: z.string().trim().max(2000),
});

export async function requestRevoke(projectId: string, form: FormData) {
  const fields = requestFields.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    additional_info: form.get("additional_info") ?? "",
  });
  if (!fields.success)
    return {
      error:
        "Check your name and email and keep additional information to 2,000 characters or fewer.",
    };

  return orm().transaction(async (tx) => {
    const project = await tx
      .select({ id: projects.id })
      .from(projects)
      .where(eligible(projectId))
      .get();
    if (!project)
      return { error: "This project is no longer available for removal." };
    // Never reveal whether someone has already requested removal at this address.
    await tx
      .insert(revokeRequests)
      .values({
        id: crypto.randomUUID(),
        project_id: project.id,
        ...fields.data,
      })
      .onConflictDoNothing();
    return { success: true };
  });
}

function pendingForProject(projectId: string) {
  return and(
    eq(revokeRequests.project_id, projectId),
    isNull(revokeRequests.resolution),
  );
}

export async function resolveRevokeRequest(id: string, code: string | null) {
  const hash = code === null ? null : await hashCode(code);
  return orm().transaction(async (tx) => {
    const request = await tx
      .select()
      .from(revokeRequests)
      .where(and(eq(revokeRequests.id, id), isNull(revokeRequests.resolution)))
      .get();
    if (!request) return false;
    if (hash === null) {
      await tx
        .update(revokeRequests)
        .set({ resolution: "declined", resolved_at: sql`unixepoch()` })
        .where(eq(revokeRequests.id, id));
      return true;
    }
    const project = await tx
      .update(projects)
      .set({ revoke_code_hash: hash })
      .where(eligible(request.project_id))
      .returning({ id: projects.id })
      .get();
    if (!project) return false;
    // Only one code can be active. Close competing requests in the same transaction.
    await tx
      .update(revokeRequests)
      .set({
        resolution: sql`CASE WHEN ${revokeRequests.id} = ${id} THEN 'accepted' ELSE 'closed' END`,
        resolved_at: sql`unixepoch()`,
      })
      .where(pendingForProject(project.id));
    return true;
  });
}

export async function setRevokeCode(id: string, code: string | null) {
  if (code !== null && (!code.trim() || code.length > 256)) return false;
  const hash = code === null ? null : await hashCode(code);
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
  const revoked = await db.transaction(async (tx) => {
    const project = await tx
      .update(projects)
      .set({ revoked: true, revoke_code_hash: null })
      .where(and(eligible(id), eq(projects.revoke_code_hash, hash)))
      .returning({ id: projects.id })
      .get();
    if (!project) return false;
    await tx
      .update(revokeRequests)
      .set({ resolution: "closed", resolved_at: sql`unixepoch()` })
      .where(pendingForProject(id));
    return true;
  });
  if (revoked) {
    const client = database();
    const { rows } = await client.execute(
      "SELECT synced_at FROM activity_summary WHERE stats IS NULL",
    );
    if (rows[0]?.synced_at)
      await client.batch(
        activityStatements(String(rows[0].synced_at)),
        "write",
      );
  }
  return revoked;
}
