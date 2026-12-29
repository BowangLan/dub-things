type ProjectClick = {
  project: string;
  source: "featured" | "recent" | "updated" | "starred" | "grid" | "list";
};

export type LinkEvent =
  | ["project_open" | "project_visit" | "project_github", ProjectClick]
  | ["home_total", { destination: string }]
  | ["home_view_all", { sort: string }]
  | ["home_category", { category: string }];

type AnalyticsEvent =
  | LinkEvent
  | ["project_like" | "project_unlike", ProjectClick]
  | ["project_search", { source: "home" | "directory" }]
  | [
      "directory_filter",
      { filter: "category" | "campus" | "platform"; value: string },
    ]
  | ["directory_sort", { sort: string }]
  | ["directory_view", { view: "grid" | "list" }]
  | ["directory_reset", { scope: "search" | "filters" | "all" }]
  | ["directory_more", { page: number; trigger: "scroll" | "button" }]
  | ["submit_project_click", { source: "home" | "directory" }];

declare global {
  interface Window {
    umami?: { track: (...event: AnalyticsEvent) => Promise<void> };
  }
}

// Umami's data attributes intercept internal links and force a document navigation.
export async function track(...event: AnalyticsEvent) {
  try {
    await window.umami?.track(...event);
  } catch {
    // Analytics is optional and must never interrupt navigation.
  }
}
