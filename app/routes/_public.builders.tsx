import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { likeViewer } from "@/lib/like-viewer";
import { builderPageSize, builderQueryLimit } from "@/lib/builder-pagination";
import { getBuilder } from "@/lib/services/projects";
import { BuilderDetail } from "../public/builders/builder-detail";
import { BuilderDirectory } from "../public/builders/builder-directory";
import { loadPage } from "../public/builders/pages";

const loadBuilder = createServerFn()
  .validator(z.string())
  .handler(async ({ data: person }) => {
    const builder = await getBuilder(person, await likeViewer());
    if (!builder) throw notFound();
    return builder;
  });

export const Route = createFileRoute("/_public/builders")({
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
  loaderDeps: ({ search }) => ({
    person: search.person,
    query: search.q ?? "",
    page: search.page ?? 1,
  }),
  // Retain directory pages for Back. Viewer-specific profiles use the default refresh policy.
  gcTime: 120_000,
  shouldReload: ({ deps }) => (deps.person ? undefined : false),
  loader: async ({ deps: { person, query, page }, abortController }) => {
    const signal = abortController.signal;
    if (person) return { builder: await loadBuilder({ data: person, signal }) };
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
  head: ({ loaderData }) => ({
    meta: [
      { title: (loaderData?.builder?.name ?? "Builders") + " · Dub Things" },
    ],
  }),
  component: Page,
});

function Page() {
  const data = Route.useLoaderData();
  if (data.builder) return <BuilderDetail builder={data.builder} />;
  return <BuilderDirectory {...data} />;
}
