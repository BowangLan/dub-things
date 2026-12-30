import type { Client, InStatement } from "@libsql/client";
import type { GitHubProfile } from "../github/accounts";
import type { RepositoryStats } from "../github/repositories";
import { profileLinks, publicHost } from "../github/profile-links";
import { githubLogin, socialProfiles } from "../profile-urls";
import { drizzle } from "drizzle-orm/libsql";
import { githubAccounts, people } from "./schema";

const linkedinKey = (url: string) =>
  url.toLowerCase().replace("https://www.", "https://").replace(/\/$/, "");

export async function accountTargets(db: Client, results: RepositoryStats[]) {
  const orm = drizzle(db);
  const [accounts, builders] = await orm.batch([
    orm
      .select({ id: githubAccounts.id, login: githubAccounts.login })
      .from(githubAccounts),
    orm.select().from(people),
  ]);
  const identities = new Map(accounts.map(({ id, login }) => [id, login]));
  for (const repo of results)
    for (const { author } of repo.commits)
      if (author && !identities.has(author.id))
        identities.set(author.id, author.login);
  const known = new Map<string, string>();
  const ids: string[] = [];
  for (const [id, login] of identities) {
    if (login.endsWith("[bot]")) continue;
    ids.push(id);
    known.set(login.toLowerCase(), id);
  }
  const persons = builders.map((p) => ({
    ...p,
    login: p.github_profile_url ? githubLogin(p.github_profile_url) : null,
  }));
  const logins = persons.flatMap(({ github_id, login }) => {
    return !github_id && login && !known.has(login) ? [login] : [];
  });
  return { ids, logins, known, persons };
}

type Change = {
  person: string;
  oldUrl: string;
  oldId: string | null;
  github_id: string;
  github_profile_url: string;
  website_url: string | null;
  linkedin_url: string | null;
};
export type AccountPlan = {
  accounts: Omit<GitHubProfile, "websiteUrl" | "socialAccounts">[];
  changes: Change[];
  conflicts: string[];
  review: { person: string; website: string }[];
};

export async function planAccounts(
  { known, persons }: Awaited<ReturnType<typeof accountTargets>>,
  profiles: Map<string, GitHubProfile>,
  checkHost = publicHost,
): Promise<AccountPlan> {
  const byLogin = new Map(
    [...profiles.values()].map((p) => [p.login.toLowerCase(), p]),
  );
  const owners = new Map(
    persons.filter((p) => p.github_id).map((p) => [p.github_id, p.id]),
  );
  const urls = new Map(
    persons.flatMap((p) => (p.login ? [[p.login, p.id] as const] : [])),
  );
  const linkedin = new Set(
    persons.flatMap((p) =>
      p.linkedin_url ? [linkedinKey(p.linkedin_url)] : [],
    ),
  );
  const changes: Change[] = [];
  const conflicts: string[] = [];
  for (const p of persons) {
    const { login } = p;
    if (
      (p.github_profile_url != null && !login) ||
      (p.linkedin_url != null &&
        !socialProfiles.linkedin_url.valid(p.linkedin_url))
    ) {
      conflicts.push(p.id + ": Invalid stored profile URL");
      continue;
    }
    if (!p.github_profile_url || !login) continue;
    const id = p.github_id ?? known.get(login);
    const profile = id ? profiles.get(id) : byLogin.get(login);
    if (!profile) continue;
    const current = profile.login.toLowerCase();
    const owner = owners.get(profile.id),
      claimed = urls.get(current);
    if (
      (!p.github_id && login !== current) ||
      (owner && owner !== p.id) ||
      (claimed && claimed !== p.id)
    ) {
      conflicts.push(p.id + ": GitHub identity needs review");
      continue;
    }
    const links = profileLinks(profile);
    const github_profile_url =
      login === current
        ? p.github_profile_url
        : "https://github.com/" + profile.login;
    const website_url = p.website_url ? null : links.website_url;
    const linkedin_url = p.linkedin_url ? null : links.linkedin_url;
    if (
      !p.github_id ||
      github_profile_url !== p.github_profile_url ||
      website_url ||
      linkedin_url
    )
      changes.push({
        person: p.id,
        oldUrl: p.github_profile_url,
        oldId: p.github_id,
        github_id: profile.id,
        github_profile_url,
        website_url,
        linkedin_url,
      });
  }
  const proposed = new Set<string>();
  for (const c of changes)
    if (c.linkedin_url) {
      const key = linkedinKey(c.linkedin_url);
      if (proposed.has(key)) linkedin.add(key);
      proposed.add(key);
    }
  for (const c of changes)
    if (c.linkedin_url && linkedin.has(linkedinKey(c.linkedin_url))) {
      conflicts.push(c.person + ": LinkedIn identity needs review");
      c.linkedin_url = null;
    }
  const review: AccountPlan["review"] = [];
  await Promise.all(
    changes.map(async (c) => {
      if (!c.website_url) return;
      const supplied = profiles.get(c.github_id)?.websiteUrl?.trim();
      if (
        !supplied?.toLowerCase().startsWith("https://") ||
        !(await checkHost(new URL(c.website_url).hostname))
      ) {
        review.push({ person: c.person, website: c.website_url });
        c.website_url = null;
      }
    }),
  );
  const accounts = [...profiles.values()].map((p) => ({
    id: p.id,
    login: p.login,
    avatarUrl: p.avatarUrl,
    name: p.name,
    bio: p.bio,
    location: p.location,
    followers: p.followers,
    following: p.following,
    repositories: p.repositories,
  }));
  return {
    accounts,
    changes: changes.filter(
      (c) =>
        c.github_id !== c.oldId ||
        c.github_profile_url !== c.oldUrl ||
        c.website_url ||
        c.linkedin_url,
    ),
    conflicts,
    review,
  };
}

export function accountStatements(
  plan: AccountPlan,
  synced: string,
): InStatement[] {
  return [
    {
      sql: `INSERT INTO github_accounts(id,login,avatar_url,name,bio,location,followers,following,public_repos,profile_synced_at)
      SELECT value->>'$.id',value->>'$.login',value->>'$.avatarUrl',value->>'$.name',value->>'$.bio',
        value->>'$.location',value->>'$.followers',value->>'$.following',value->>'$.repositories',?
      FROM json_each(?) WHERE true ON CONFLICT(id) DO UPDATE SET
      login=excluded.login,avatar_url=excluded.avatar_url,name=excluded.name,bio=excluded.bio,
      location=excluded.location,followers=excluded.followers,following=excluded.following,
      public_repos=excluded.public_repos,profile_synced_at=excluded.profile_synced_at`,
      args: [synced, JSON.stringify(plan.accounts)],
    },
    // Don't reattach an account or overwrite a manual edit made during the network requests.
    {
      sql: `UPDATE people AS p SET github_id=j.value->>'$.github_id',github_profile_url=j.value->>'$.github_profile_url',
      website_url=coalesce(p.website_url,j.value->>'$.website_url'),
      linkedin_url=coalesce(p.linkedin_url,j.value->>'$.linkedin_url')
      FROM json_each(?) j WHERE p.id=j.value->>'$.person'
      AND p.github_id IS (j.value->>'$.oldId') AND p.github_profile_url=j.value->>'$.oldUrl'`,
      args: [JSON.stringify(plan.changes)],
    },
  ];
}
