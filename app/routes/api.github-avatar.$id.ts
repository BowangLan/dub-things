import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/github-avatar/$id")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        if (!/^\d{1,15}$/.test(params.id))
          return new Response(null, { status: 404 });
        const size =
          new URL(request.url).searchParams.get("size") === "224" ? 224 : 64;
        const response = await fetch(
          `https://avatars.githubusercontent.com/u/${params.id}?s=${size}`,
          {
            redirect: "error",
            signal: AbortSignal.timeout(5000),
          },
        );
        const type = response.headers.get("content-type") ?? "";
        if (!response.ok || !/^image\/(png|jpeg|webp|gif)$/.test(type))
          return new Response(null, { status: 404 });
        return new Response(response.body, {
          headers: {
            "Content-Type": type,
            "Cache-Control": "public, max-age=604800, s-maxage=604800",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
