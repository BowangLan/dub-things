export function avatarUrl(url: string | null) {
  const id = url?.match(
    /^https:\/\/avatars\.githubusercontent\.com\/u\/(\d+)(?:\?|$)/,
  )?.[1];
  return id ? "/api/github-avatar/" + id : undefined;
}
