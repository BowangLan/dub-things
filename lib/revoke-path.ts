export function revokePath(id: string, mode: "request" | "code" = "code") {
  const path = `/revoke-projects?projectId=${encodeURIComponent(id)}`;
  return mode === "request" ? path + "&request=1" : path;
}
