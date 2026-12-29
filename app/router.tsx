import { createRouter } from "@tanstack/react-router";
import { parseSearch, stringifySearch } from "@/lib/search-params";
import { PageSpinner } from "@/components/shared/navigation/page-spinner";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPendingComponent: PageSpinner,
    defaultPendingMs: 100,
    defaultPendingMinMs: 100,
    parseSearch,
    stringifySearch,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
