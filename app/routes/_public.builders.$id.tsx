import { createFileRoute, notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { likeViewer } from "@/lib/like-viewer";
import { builderUrl } from "@/lib/seo";
import { getBuilder } from "@/lib/services/projects";
import { BuilderDetail } from "../public/builders/builder-detail";

const loadBuilder = createServerFn()
  .validator(z.string())
  .handler(async ({ data: person }) => {
    const builder = await getBuilder(person, await likeViewer());
    if (!builder) throw notFound();
    return builder;
  });

export const Route = createFileRoute("/_public/builders/$id")({
  loader: ({ params, abortController }) =>
    loadBuilder({ data: params.id, signal: abortController.signal }),
  head: ({ loaderData }) =>
    loaderData
      ? {
          links: [{ rel: "canonical", href: builderUrl(loaderData.id) }],
          meta: [{ title: loaderData.name + " · Dub Things" }],
        }
      : {},
  component: BuilderPage,
});

function BuilderPage() {
  return <BuilderDetail builder={Route.useLoaderData()} />;
}
