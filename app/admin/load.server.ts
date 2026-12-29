import { notFound } from "@tanstack/react-router";
import { adminAccess } from "./access";
import { featureData } from "./featured/store";
import { adminData, revokeRequestHistory } from "@/lib/db/admin";

export async function loadAdmin(params: Record<string, string>) {
  if (!(await adminAccess())) return null;
  const { edit, tab, create } = params;
  const data = await adminData(edit, tab === "teams" && !edit && !create);
  if (edit && !data.project) throw notFound();
  return {
    data,
    params,
    features: tab === "featured" ? await featureData() : null,
    history: tab === "revoke-requests" ? await revokeRequestHistory() : [],
  };
}
