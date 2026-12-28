import type { adminData } from "@/lib/db/admin";

export type AdminData = Awaited<ReturnType<typeof adminData>>;
export const panel = "border bg-card p-5 sm:p-7 space-y-5";
