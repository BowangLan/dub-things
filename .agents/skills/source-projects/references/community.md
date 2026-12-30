# Source And Reconcile People, Clubs, And Events

Use this pass for each shortlisted project and for requests to enrich existing listings. For research only, return a proposed mapping with evidence and unresolved matches. For ingestion, use the scripts below with the intended directory from the [README](../../../../README.md). These scripts access Turso directly. The project MCP tools cannot manage club and event relationships.

## Verify Each Relationship Separately

| Link | Useful public evidence |
| --- | --- |
| Project → person | Named project team, credited README, builder's portfolio naming the project |
| Person → club | Club officer page, member roster, builder's public role description |
| Person → event | Named participants on a submission page or event program |
| Project → event | Project entry in the event gallery, submission, or official results |

Follow the project credits to public portfolios, UW organization pages, Husky Search, club sites, event programs and Devpost submissions. Record the URL supporting each link. A club's sponsorship does not establish membership. A project appearing in a gallery does not establish that every contributor attended. The schema has no direct project-to-club link. Never invent a person to bridge that gap.

Keep people separate from Clerk users and teams. Check namesakes against public handles, linked projects and bios. Project-level profile links have no guaranteed mapping to individual people. Check club aliases against official domains, campus chapters and Husky Search slugs. Use edition-specific event names, dates and URLs when the evidence identifies an edition. Do not conflate annual events just because they share a homepage. Keep uncertain links out of the import.

## Verify Each Builder's Profiles

Inspect each named team member's card or byline, including the targets of social icons. Follow public cross-links from their confirmed profiles. Record the evidence for each assignment alongside the builder ID in your working notes. A matching name, repository owner, commit author or the order of links in a gallery cannot establish ownership alone. Treat legacy project `profile` links as leads and verify each separately.

Store one verified HTTPS URL per field on the corresponding `people` row. Omit unknown values or use `null`. Neither clears an existing link.

| Field | What To Store |
| --- | --- |
| `linkedin_url` | `https://www.linkedin.com/in/<slug>/` including the final slash. Use a personal profile with a 3–100 character slug. |
| `github_profile_url` | `https://github.com/<handle>` with no trailing slash. Use a 1–39 character login. Verify the account belongs to a person. |
| `website_url` | The builder's own homepage or portfolio, including personal GitHub Pages sites. Exclude product sites, club pages and shared galleries. |

For an existing builder, a `people` entry with `decision: "reuse"` can fill missing fields without creating another project relationship. Use the exact hosts and paths above. Both handles allow ASCII letters, digits and single interior hyphens. Remove tracking parameters and fragments before import. The importer rejects a GitHub or LinkedIn profile assigned to two IDs, even with `distinct`. Review shared websites individually. Keep conflicting or additional URLs in the report.

## Verify GitHub Accounts

Each builder can link to one GitHub account and each account to one builder. The matcher shows the stored `github_id` for review. Never supply it in an import. Use the verified GitHub profile URL. Sync resolves the account ID through GitHub, follows username changes by ID and never creates builders from commit authors.

For an authorized profile-only update run `GITHUB_TOKEN="$(gh auth token)" bun run github:sync --profiles-only --dry-run`. Review proposed links and conflicts, then remove `--dry-run` to apply. A normal repository sync includes this pass. Both modes cover the entire directory. Confirm the resulting `people.github_id` points to the intended `github_accounts.id` and review any unlinked profiles. Never force a match by name or contribution history.

Only `people` stores website and LinkedIn URLs. Sync can fill blanks from public GitHub data. Inspect uncertain sites separately to verify ownership before adding them manually. A public DNS result alone cannot establish portfolio ownership. Existing nonempty values take priority. Changing or clearing a GitHub handle detaches its ID. Recheck both other fields when correcting a mistaken identity.

## Prepare One Batch

Save a private JSON file outside the repo, for example `$work/community.json`. Arrays are optional. Declare each person, club and event once and reference its ID throughout. For matching alone, the first three arrays suffice. This example uses synthetic IDs from the test directory.

```json
{
  "people": [
    {"id":"example","name":"Example Builder","decision":"reuse"},
    {
      "id":"new-builder","name":"New Builder",
      "linkedin_url":"https://www.linkedin.com/in/new-builder/",
      "github_profile_url":"https://github.com/new-builder",
      "website_url":"https://new-builder.example.org"
    }
  ],
  "clubs": [
    {"id":"code","name":"Coding Club","decision":"reuse","husky_search_url":"https://huskysearch.fyi/clubs/code"}
  ],
  "events": [
    {"id":"expo-2026","name":"Campus Expo 2026","url":"https://example.org/expo/2026"}
  ],
  "project_people": [
    {"project":"sample-4","person":"new-builder","source":"https://example.org/team"}
  ],
  "person_clubs": [
    {"person":"example","club":"code","source":"https://example.org/roster"}
  ],
  "person_events": [
    {"person":"new-builder","event":"expo-2026","source":"https://example.org/expo/team"}
  ],
  "project_events": [
    {"project":"sample-4","event":"expo-2026","source":"https://example.org/expo/demo"}
  ]
}
```

## Match Before Publishing

```sh
scripts=.agents/skills/source-projects/scripts
bun "$scripts/match.ts" < "$work/community.json"
```

Review directory and within-batch hits by ID, normalized name, all three personal URLs, club or event website and club Husky Search URL. Public project IDs help disambiguate builders. Search alternate spellings and former names separately. Keep internal results private, especially records without a public project. If database access is unavailable, compare the public builder, club and event directories and report unresolved IDs.

- **Same entity** — Use `"decision":"reuse"` with the exact stored ID and name. Rewrite all references to this ID and combine duplicate declarations and links. Preserve original credit text separately.
- **Different entity despite a match** — Use a fresh ID and `"decision":"distinct"` only after corroborating the difference. Document why. Never bypass an unresolved collision.
- **No match** — Use a stable new ID and omit the decision (defaults to `create`). Each new record needs a sourced relationship. When two stored IDs appear to be duplicates, flag them for review. This importer merges incoming observations without deleting or redirecting existing IDs.

## Preview And Apply

For a new listing, resolve identities first, then create the authorized project through admin or MCP with credit text. Let this importer attach the builders, or mark any people already created by MCP as `reuse`. Use the actual project ID. Direct project links require a public, unclaimed listing. Shared affiliations can appear across every listing for that builder. Check that the requested scope covers those public changes.

```sh
bun "$scripts/ingest.ts" < "$work/community.json"
# Only for an authorized import after reviewing the target and preview
bun "$scripts/ingest.ts" --apply < "$work/community.json"
```

Review `changes` and `preserved`. Existing names, credits, non-null URLs and source links survive. Choose one strongest HTTPS source per pair. For `project_people.source`, use project credit evidence such as a team page or a specific portfolio case study. This becomes a project source link because `project_people` has no source column. Use a portfolio homepage as evidence only if it explicitly credits the builder for the project. Keep social profile URLs on the builder. The other three relationships store `source_url`. Keep additional evidence in the report. Check the [schema](../../../../lib/db/schema.ts) for storage details.

Application repeats the checks in a single transaction. Project creation is separate. After success or an uncertain response, rerun matching, switch confirmed creations to `reuse`, and preview again. Expect no outstanding changes after success. Read back all three URLs by person ID and check each against the verified assignment, especially on multi-builder projects. Verify public listings and report created, reused, preserved, and unresolved records. Clubs appear through public builders, and events through public builders or projects.
