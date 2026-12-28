export function changeFilter(key: string, value: string) {
  const next = new URLSearchParams(window.location.search);
  if (value) next.set(key, value);
  else next.delete(key);
  if (key !== "view") next.delete("page");
  window.history.replaceState(null, "", next.size ? "?" + next : "/");
}
