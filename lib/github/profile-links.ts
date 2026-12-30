import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import { socialProfiles } from "../profile-urls";
import { validatePersonLinks } from "../db/person-links";
import type { GitHubProfile } from "./accounts";

function profileUrl(raw: string) {
  const value = raw.trim();
  if (!value || /[\s\\]/.test(value)) return;
  try {
    const url = new URL(
      /^[a-z][\w+.-]*:/i.test(value) ? value : "https://" + value,
    );
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port
    )
      return;
    url.protocol = "https:";
    return url;
  } catch {
    return;
  }
}

export function profileLinks({
  websiteUrl,
  socialAccounts,
}: Pick<GitHubProfile, "websiteUrl" | "socialAccounts">) {
  const linkedin = new Set<string>();
  const website = profileUrl(websiteUrl ?? "");
  // Extract the slug before URL parsing can collapse dot segments or backslashes.
  for (const raw of [websiteUrl, ...socialAccounts.nodes.map((n) => n.url)]) {
    const slug =
      /^(?:https?:\/\/)?(?:(?:www|[a-z]{2})\.)?linkedin\.com\/in\/([a-z0-9-]+)\/?(?:[?#][^\s\\]*)?$/i.exec(
        raw?.trim() ?? "",
      )?.[1];
    if (!slug) continue;
    const canonical = "https://www.linkedin.com/in/" + slug.toLowerCase() + "/";
    if (socialProfiles.linkedin_url.valid(canonical)) linkedin.add(canonical);
  }
  const linkedin_url = linkedin.size === 1 ? [...linkedin][0] : null;
  let website_url = null;
  if (
    website &&
    /\.[a-z]{2,}$/i.test(website.hostname) &&
    !/(^|\.)(localhost|local|internal|linkedin\.com|lnkd\.in|github\.com|twitter\.com|x\.com|instagram\.com|facebook\.com|youtube\.com|t\.co|bit\.ly|devpost\.com|dl\.acm\.org)$/i.test(
      website.hostname,
    ) &&
    !/\/(?:doi\/|projects?\.html)/i.test(website.pathname)
  ) {
    website_url = website.href;
  }
  validatePersonLinks({ linkedin_url, website_url });
  return { linkedin_url, website_url };
}

// Never request a user-supplied web page from the sync server.
export async function publicHost(hostname: string) {
  try {
    const addresses = await lookup(hostname, { all: true });
    return (
      addresses.length > 0 &&
      addresses.every(
        ({ address }) => ipaddr.process(address).range() === "unicast",
      )
    );
  } catch {
    return false;
  }
}
