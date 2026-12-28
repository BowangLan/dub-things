function replaceParams(next: URLSearchParams) {
  window.history.replaceState(
    null,
    "",
    next.size ? "?" + next : window.location.pathname,
  );
}

export function resetFilters() {
  const next = new URLSearchParams(window.location.search);
  for (const key of ["category", "campus", "platform", "sort", "page"]) {
    next.delete(key);
  }
  replaceParams(next);
}

export function changeFilter(key: string, value: string) {
  const next = new URLSearchParams(window.location.search);
  if (value) next.set(key, value);
  else next.delete(key);
  if (key !== "view") next.delete("page");
  replaceParams(next);
}
