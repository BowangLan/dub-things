import { isGitHubLogin } from "../profile-urls";
import { z } from "zod";
import { queryGitHub, type GitHubOptions } from "./client";

const count = z
  .object({ totalCount: z.int().nonnegative() })
  .transform((v) => v.totalCount);
const bot = z.object({ __typename: z.literal("Bot") });
const profile = z.object({
  id: z.string().min(1),
  login: z.string().refine(isGitHubLogin),
  avatarUrl: z.string(),
  name: z.string().nullable(),
  bio: z.string().nullable(),
  location: z.string().nullable(),
  followers: count,
  following: count,
  repositories: count,
  websiteUrl: z.string().nullable(),
  socialAccounts: z.object({ nodes: z.array(z.object({ url: z.string() })) }),
});
export type GitHubProfile = z.infer<typeof profile>;

const fields = `id login avatarUrl(size: 64) name bio location websiteUrl
  socialAccounts(first: 10) { nodes { url } }
  followers { totalCount } following { totalCount }
  repositories(privacy: PUBLIC, ownerAffiliations: [OWNER]) { totalCount }`;

// An existing identity must follow its node ID even if its old login is recycled.
export async function fetchAccounts(
  ids: string[],
  logins: string[],
  options: GitHubOptions,
) {
  const requests = [
    ...ids.map((id) => ({
      id,
      login: null,
      query: `node(id: ${JSON.stringify(id)}) { __typename ... on User { ${fields} } }`,
    })),
    ...logins.map((login) => ({
      id: null,
      login,
      query: `user(login: ${JSON.stringify(login)}) { ${fields} }`,
    })),
  ];
  const profiles = new Map<string, GitHubProfile>();
  const failures: { id: string; reason: string }[] = [];
  for (let i = 0; i < requests.length; i += 20) {
    const batch = requests.slice(i, i + 20);
    const { data, errors } = await queryGitHub(
      `query { ${batch.map((r, j) => `u${j}: ${r.query}`).join("\n")} }`,
      options,
    );
    for (const [j, { id, login }] of batch.entries()) {
      const key = "u" + j;
      const error = errors.find((e) => e.path?.[0] === key);
      if (!error && bot.safeParse(data[key]).success) continue;
      const parsed = profile.safeParse(data[key]);
      if (
        error ||
        !parsed.success ||
        (id && parsed.data.id !== id) ||
        (login && parsed.data.login.toLowerCase() !== login)
      ) {
        failures.push({
          id: "GitHub account " + (login ?? id),
          reason: error?.message ?? "Unavailable or mismatched public profile",
        });
        continue;
      }
      profiles.set(parsed.data.id, parsed.data);
    }
  }
  return { profiles, failures };
}
