import { clubs, type Club } from "../references/clubs";

async function request(url: string) {
  const response = await fetch(url, {
    headers: { "User-Agent": "dub-things-sourcing" },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

// Extract public text and navigation without executing site code or
// automatically following links supplied by a page.
export async function extract(page: Response) {
  if (
    /^(application\/json|text\/plain)\b/i.test(
      page.headers.get("content-type") ?? "",
    )
  )
    return { text: await page.text(), links: [] };
  const links = new Set<string>();
  const chunks: string[] = [];
  const rewritten = new HTMLRewriter()
    .on("script, style, template, svg", {
      element(el) {
        el.remove();
      },
    })
    .on("a[href]", {
      element(el) {
        const link = URL.parse(el.getAttribute("href")!, page.url);
        if (link?.protocol === "https:") links.add(link.href);
      },
    })
    .transform(page);
  await new HTMLRewriter()
    .on("body", {
      text(chunk) {
        chunks.push(chunk.text);
        if (chunk.lastInTextNode) chunks.push(" ");
      },
    })
    .transform(rewritten)
    .text();
  return {
    text: chunks.join("").replace(/\s+/g, " ").trim(),
    links: [...links],
  };
}

export function sourceUrls(club: Club) {
  return [
    club.website,
    ...(typeof club.gallery === "object" ? club.gallery.urls : []),
    ...(club.eventGalleries ?? []),
    ...(club.pages ?? []).map((path) => new URL(path, club.website).href),
  ];
}

async function readPage(url: string) {
  try {
    const page = await request(url);
    const content = await extract(page);
    return { url, resolved: page.url, ...content };
  } catch (error) {
    return { url, error: String(error) };
  }
}

export async function repositories(org: string, since: string, get = request) {
  const repos = [];
  for (let page = 1; ; page++) {
    const url = `https://api.github.com/orgs/${org}/repos?type=public&sort=pushed&direction=desc&per_page=100&page=${page}`;
    try {
      const response = await get(url);
      const rows = await response.json();
      for (const repo of rows) {
        if (repo.pushed_at?.slice(0, 10) < since) return { repos };
        repos.push({
          name: repo.name,
          urls: [repo.html_url],
          description: repo.description,
          repositoryCreated: repo.created_at,
          pushed: repo.pushed_at,
          archived: repo.archived,
          fork: repo.fork,
        });
      }
      if (!response.headers.get("link")?.includes('rel="next"'))
        return { repos };
    } catch (error) {
      return { repos, url, error: String(error) };
    }
  }
}

if (import.meta.main) {
  const [since, ...extra] = Bun.argv.slice(2);
  if (
    !/^\d{4}-\d\d-\d\d$/.test(since) ||
    !Number.isFinite(Date.parse(since)) ||
    new Date(since).toISOString().slice(0, 10) !== since ||
    extra.length
  )
    throw new Error("Usage: bun clubs.ts YYYY-MM-DD");

  const queue = [...clubs];
  // One JSON line per club, including failures and manual Instagram follow-ups.
  async function worker() {
    for (let club; (club = queue.shift());) {
      const pages = [];
      for (const url of sourceUrls(club)) {
        pages.push(await readPage(url));
      }
      const github = club.github && (await repositories(club.github, since));
      const instagram =
        club.instagram && `https://www.instagram.com/${club.instagram}/`;
      console.log(
        JSON.stringify({
          name: club.name,
          campus: club.campus,
          instagram,
          gallery: club.gallery,
          eventGalleries: club.eventGalleries,
          pages,
          github,
        }),
      );
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker));
}
