# Import A User-Provided Project List

Use this procedure when the user supplies a shortlist, CSV, JSON file, table, or list of candidate projects to verify or ingest into Dub Things. Keep all working files in a temporary directory outside the checkout (`work=$(mktemp -d)`) and delete them when finished.

## 1. Inspect The Input And Target Database

Read the entire input list before writing anything. Respect any decision or status column (for example, ingest `Keep` rows and exclude rejected or hold rows unless told otherwise).

Confirm the target Turso database (`TURSO_DATABASE_URL`) matches the requested environment before mutating it. Read table counts and recent listings first to verify you are connected to the intended directory. Note that `vercel env pull` redacts sensitive variables as `[SENSITIVE]`; verify credentials from `.env.local` or the configured environment rather than overwriting them.

## 2. Deduplicate Against The Directory

Build `$work/leads.json` with each candidate's project name and project-specific HTTPS URLs (live deployment or homepage, canonical GitHub repository root, dedicated showcase or Devpost page, and store links). Omit shared gallery pages and builder profiles.

```sh
scripts=.agents/skills/source-projects/scripts
bun "$scripts/check.ts" --directory < "$work/leads.json"
```

Partition every row into one of three buckets:

- **No match** — Candidate for a new unclaimed listing.
- **Public match (`directory:ID`)** — Never create a duplicate listing. Inspect the existing row's `projects`, `project_teams`, `project_people`, `project_repositories`, `links`, and `project_events` records. If unclaimed, apply only missing additive data (such as an unlinked canonical repository, missing teammates, event links, or showcase source URLs) while preserving existing names, descriptions, credits, URLs, and prior evidence. Leave claimed listings untouched unless explicitly authorized.
- **Nonpublic match (`nonpublic`)** — Withhold the row. Never recreate a removed or unpublished listing or disclose hidden details.

## 3. Enrich And Map Fields To The Schema

Inspect primary sources for each row before mapping fields: query GitHub metadata and READMEs (for example via `gh api`) and check live deployment page metadata when READMEs are sparse. If a showcase host returns an anti-bot or access block, do not bypass it; rely on accessible APIs, repositories, and the supplied evidence.

Adjust incoming columns to exact directory values from [schema.ts](../../../../lib/db/schema.ts), [mcp.ts](../../../../lib/mcp.ts), and [admin.ts](../../../../lib/db/admin.ts):

| Field | Mapping rule |
| --- | --- |
| `id` | Unique URL-safe slug matching `/^[a-zA-Z0-9_-]+$/`; verify against all existing `projects.id` values. |
| `name` | Preserve brand and original casing; drop parenthetical showcase taglines when the product's own README or site uses the shorter name. |
| `category` | Exact value from [project-categories.ts](../../../../lib/project-categories.ts). |
| `platforms` | Nonempty array of exact values from [project-platforms.ts](../../../../lib/project-platforms.ts) matching where people use the product. Inspect repo contents for browser extensions, MCP servers, CLIs, native mobile apps, and SMS/iMessage integrations rather than assuming `Web` alone. |
| `campus` | Exact value from [project-campuses.ts](../../../../lib/project-campuses.ts) (`Bothell`, `Seattle`, `Tacoma`) only when specific campus origin is supported by evidence. Leave `null` when evidence only establishes generic UW affiliation or a `@uw.edu` commit email. |
| `description` | One concise, grounded sentence stating what the product does. |
| `credits` | Preserve public builder names, handles, and spelling from the source list. |
| `url` | Verified HTTPS live deployment or primary product URL, or `null` if unavailable. |
| `date_shown` / `date_basis` | Supported date and event, such as the repository's UTC creation date (`YYYY-MM-DD`) with `Repo created`, or the showcase date when no repo date applies. |
| `evidence_type` | `Demo or listing` when a working deployment or showcase page is verified; `Source only` for code alone. |
| `scope`, `evidence_group`, `traction`, `confidence`, `score`, `source_order` | Leave `scope`, `evidence_group`, `traction`, and `confidence` empty (`""`), set `score` to `0`, and omit `source_order` so new listings append sequentially. |
| `repositories` | Canonical `https://github.com/owner/repo` roots (`license` omitted when `"NOASSERTION"` or null). Keep secondary forks in `links` as `source` rather than duplicating repositories. |
| `links` | Store verified HTTPS project evidence (Devpost or showcase submission, UW affiliation proof, additional sources) with `kind: "source"`. Keep personal profile URLs on `people`. |

## 4. Reconcile People, Clubs, And Events

Build `$work/community.json` covering all new listings and any additive links for existing unclaimed matches, then follow [the community sourcing procedure](community.md).

- Run `bun "$scripts/match.ts" < "$work/community.json"` to catch ID, normalized name, URL, and Husky Search collisions.
- For each person, include their verified `linkedin_url`, `github_profile_url` and `website_url` (personal site or portfolio) when available. Check legacy project profile links and repository contributors for possible aliases. Verify the assignment to that builder independently before reusing an ID or attaching a URL.
- Confirm every namesake match against shared handles, repositories, or public bios before setting `"decision": "reuse"` with the exact stored `id` and `name`. If a common name cannot be confirmed as the same person or corroborated as distinct, keep it in `projects.credits`, omit the person link from the import, and report it as an unresolved collision.
- Reuse existing edition-specific events (such as `dubhacks-2026`). Create a club only when builder membership or role is directly evidenced, and verify any `husky_search_url` (`https://huskysearch.fyi/clubs/<slug>`) before storing it. Use URL-safe ASCII slugs for `people.id` while preserving non-ASCII display names in `people.name`.

## 5. Apply Writes, Sync GitHub, And Verify

1. **Create new projects** via MCP `create_project` or `manage(form, "unclaimed")` (`action = "create"`). Omit `builders` during project creation so `ingest.ts` attaches all people, clubs, and events in one validated transaction.
2. **Add missing repositories on existing unclaimed matches** via MCP `update_project` or `manage(form, "unclaimed")` (`action = "save"`) passing only `repos`, so existing scalar fields, builders, and links stay untouched.
3. **Preview and apply community links:**
   ```sh
   bun "$scripts/ingest.ts" < "$work/community.json"
   bun "$scripts/ingest.ts" --apply < "$work/community.json"
   ```
4. **Confirm idempotency:** Switch newly created people, clubs, and events in the manifest to `"decision": "reuse"` and re-run the `ingest.ts` preview; expect `changes: []`.
5. **Sync GitHub Accounts And Stats:** Run `GITHUB_TOKEN="$(gh auth token)" bun run github:sync` so every newly linked repository gets `latest_commit_at`, `default_branch`, `primary_language`, `archived`, and `github_synced_at`. Follow [account verification](community.md#verify-github-accounts) for each builder with a GitHub URL, including builders without tracked commits.
6. **Read back and report:** Query every created and updated listing to confirm `revoked = 0`, `source_order IS NOT NULL`, valid nonempty `platforms`, linked repositories/people/events/sources, and zero unsynced repositories. Check the three profile URL fields against the verified builder IDs. Delete temporary files and report created, updated, reused, preserved, and unresolved records.
