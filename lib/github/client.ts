import { z } from "zod";

export type GitHubOptions = {
  token: string;
  request?: (url: string, init: RequestInit) => Promise<Response>;
};

const responseSchema = z.object({
  data: z.record(z.string(), z.unknown()).nullish(),
  errors: z
    .array(
      z.object({
        message: z.string(),
        path: z.array(z.union([z.string(), z.number()])).nullish(),
        type: z.string().optional(),
      }),
    )
    .default([]),
});

export async function queryGitHub(
  query: string,
  { token, request = fetch }: GitHubOptions,
) {
  const response = await request("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "dub-things",
    },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}`);
  const { data, errors } = responseSchema.parse(await response.json());
  const fatal = errors.find(
    (error) => !error.path?.length || error.type === "RATE_LIMITED",
  );
  if (fatal || !data)
    throw new Error(fatal?.message ?? "No data returned by GitHub");

  return { data, errors };
}
