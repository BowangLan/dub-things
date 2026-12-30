import { createFileRoute, redirect } from "@tanstack/react-router";
import { builderPageSize, builderQueryLimit } from "@/lib/builder-pagination";
import { BuilderDirectory } from "../public/builders/builder-directory";
import { loadPage } from "../public/builders/pages";

export const Route = createFileRoute("/_public/builders/")({
  validateSearch: (search): { person?: string; q?: string; page?: number } => {
    const page = Number(search.page);
    return {
      person: typeof search.person === "string" ? search.person : undefined,
      q:
        typeof search.q === "string"
          ? search.q.slice(0, builderQueryLimit).trim()
          : undefined,
      page:
        Number.isSafeInteger(page * builderPageSize) &&
        Number.isInteger(page) &&
        page > 1
          ? page
          : undefined,
    };
  },
  beforeLoad: ({ search }) => {
    if (search.person) {
      throw redirect({
        to: "/builders/$id",
        params: { id: search.person },
        statusCode: 301,
        replace: true,
      });
    }
  },
  loaderDeps: ({ search }) => ({
    query: search.q ?? "",
    page: search.page ?? 1,
  }),
  // Retain directory pages for Back.
  gcTime: 120_000,
  shouldReload: false,
  loader: async ({ deps: { query, page }, abortController }) => {
    const signal = abortController.signal;
    const initial = await loadPage({
      data: { query, offset: (page - 1) * builderPageSize },
      signal,
    });
    if (page > 1 && !initial.people.length) {
      throw redirect({
        to: "/builders",
        search: { q: query || undefined },
        replace: true,
      });
    }
    return { initial, query, page };
  },
  head: () => ({ meta: [{ title: "Builders · Dub Things" }] }),
  component: Page,
});

function Page() {
  return <BuilderDirectory {...Route.useLoaderData()} />;
}
