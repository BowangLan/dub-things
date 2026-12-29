import { track } from "@/lib/analytics";
import { categories } from "../categories/categories";
import { allCampuses, allPlatforms, sorts } from "./filter-options";

const defaults = {
  category: categories[0],
  campus: allCampuses,
  platform: allPlatforms,
  sort: sorts[0],
  view: "grid",
};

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
  void track("directory_reset", { scope: "filters" });
}

export function changeFilter(key: keyof typeof defaults | "q", value: string) {
  const next = new URLSearchParams(window.location.search);
  const previous = next.get(key);
  if (value) next.set(key, value);
  else next.delete(key);
  if (key !== "view") next.delete("page");
  replaceParams(next);

  if (key === "q") return;
  const selected = value || defaults[key];
  if (selected === (previous || defaults[key])) return;
  if (key === "view") {
    void track("directory_view", { view: value === "list" ? "list" : "grid" });
  } else if (key === "sort") {
    void track("directory_sort", { sort: selected });
  } else {
    void track("directory_filter", { filter: key, value: selected });
  }
}
