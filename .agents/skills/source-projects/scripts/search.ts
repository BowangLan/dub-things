// One public GitHub search page per call. No credentials or project code needed.
import { z } from "zod";

const pageSchema = z.object({
  total_count: z.number(),
  incomplete_results: z.boolean(),
  items: z.array(
    z.object({
      name: z.string(),
      html_url: z.url(),
      description: z.string().nullable(),
      homepage: z.string().nullable(),
      created_at: z.string(),
      archived: z.boolean(),
      private: z.literal(false),
    }),
  ),
});

export async function search(
  query: string,
  page: number,
  request: (url: URL, init: RequestInit) => Promise<Response> = fetch,
) {
  const url = new URL("https://api.github.com/search/repositories");
  url.search = new URLSearchParams({
    q: query,
    page: String(page),
    per_page: "25",
  }).toString();
  const response = await request(url, {
    headers: { "User-Agent": "dub-things-sourcing" },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok)
    throw new Error(
      `GitHub search returned HTTP ${response.status}. Check the query or rate limit.`,
    );
  const data = pageSchema.parse(await response.json());
  return {
    total: data.total_count,
    incomplete: data.incomplete_results,
    leads: data.items.map((repo) => ({
      name: repo.name,
      urls: [repo.html_url],
      homepage: repo.homepage,
      description: repo.description,
      repositoryCreated: repo.created_at,
      archived: repo.archived,
    })),
  };
}

if (import.meta.main) {
  const [query, rawPage = "1", ...extra] = Bun.argv.slice(2);
  const page = Number(rawPage);
  if (
    !query?.trim() ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 40 ||
    extra.length
  )
    throw new Error(
      'Usage: bun search.ts "GitHub repository query" [page 1-40]',
    );
  const { total, incomplete, leads } = await search(query, page);
  console.error(
    `Page ${page}, ${leads.length} of ${total} results${incomplete ? " (incomplete search)" : ""}`,
  );
  console.log(JSON.stringify(leads, null, 2));
}
