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

## Prepare One Batch

Save a private JSON file outside the repo, for example `$work/community.json`. Arrays are optional. Declare each person, club and event once and reference its ID throughout. For matching alone, the first three arrays suffice. This example uses synthetic IDs from the test directory.

```json
{
  "people": [
    {"id":"example","name":"Example Builder","decision":"reuse"},
    {"id":"new-builder","name":"New Builder"}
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

Review directory and within-batch hits by ID, normalized name, website, and club Husky Search URL. Public project IDs help disambiguate builders. Search alternate spellings and former names separately, and cross-check repository contributors and supplied profile URLs against existing `links` (`kind = 'profile'`) to catch returning builders stored under a handle or partial name. Keep internal results private, especially records without a public project. If database access is unavailable, compare the public builder, club and event directories and report unresolved IDs.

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

Review `changes` and `preserved`. Existing names, credits, non-null URLs and source links survive. Omit unknown URLs. Choose one strongest HTTPS source per pair. Builder evidence goes into the project's source links because `project_people` has no source column. The other three relationships store `source_url`. Keep additional evidence in the report. Check the [schema](../../../../lib/db/schema.ts) for storage details.

Application repeats the checks in a single transaction. Project creation is separate. After success or an uncertain response, rerun matching, switch confirmed creations to `reuse`, and preview again. Expect no outstanding changes after success. Verify public listings and report created, reused, preserved, and unresolved records. Clubs appear through public builders, and events through public builders or projects.
