# Dub Things

A searchable directory of University of Washington student software. Built with TanStack Start, TanStack Router, Vite, TypeScript, Tailwind CSS v4 and shadcn/ui.

## Run locally

Use Bun 1.4.5 and Node.js 22.22 or newer for tooling. Configure your own Turso database using the instructions below.

```sh
bun install --frozen-lockfile
clerk auth login
clerk link
clerk env pull
# Add the Turso settings to .env.local before starting.
bun run dev
```

Open http://localhost:3000 for the overview or [/projects](http://localhost:3000/projects) to search and filter the full directory. For production, run `bun run build` and then `bun run start`.

## Routing And Deployment

File routes live in `app/routes`. Vite regenerates `app/routeTree.gen.ts` during development and builds. Commit the generated tree when routes change. Keep database access and authorization inside server functions or HTTP handlers. The shared document and providers live in `app/routes/__root.tsx`.

Nitro builds the local Node server in `.output/server` and uses its Vercel preset on Vercel. Set `PORT` to override port 3000. The pre-migration Next.js application is archived on branch `v2`.

## Authentication

When the [Clerk CLI](https://clerk.com/docs/guides/development/clerk-cli) prompts you to choose an application, select your own development app. Run `clerk env pull` to save `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in the ignored `.env.local` file.

Existing deployments can keep `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` until they switch to the Vite variable. Rebuild after changing the publishable key.

Browsing stays public. Select **Sign in** to use Google or an email verification code. New users can sign up in the same dialog. Clerk stores accounts and sessions independently of the directory. Use the avatar menu to manage your account or sign out.

For production, configure a Clerk production instance with email codes for verification and sign-in, passwords disabled, and [Google OAuth credentials](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google). Set the production keys before building and keep the secret key server-side.

### Project Likes

Use the heart on a project card or detail page to like or unlike a public project. Signed-in likes use the Clerk user ID across devices. Anonymous likes use a random, HTTP-only browser cookie that lasts one year. The database stores a hash of the cookie. Signing in keeps the two identities separate. Deleting a project or a synced user removes its associated likes.

Turso enforces rolling limits of 20 changes per minute per account or browser and 60 per minute per network, including retries and unlikes. Anonymous like requests also have a limit of 10 per project per network per hour. The next request clears attempts older than an hour. On Vercel the server hashes the platform-provided IPv4 address or IPv6 /64 with a key. Outside Vercel or without a valid platform address, all visitors share one network budget.

### My Dashboard

Open **My Dashboard** in the account menu with a verified primary email. A team creator becomes its owner. Owners can rename the team, invite or remove members, transfer ownership, and delete a team with no linked projects. Members can leave at any time. Transferring ownership cancels outstanding invitations and claims.

Invitations appear in the recipient’s [dashboard](http://localhost:3000/dashboard) for seven days. Share the dashboard address with them directly. The app does not send invitation emails.

Choose **Claim Project** on an unclaimed listing and provide evidence for admin review. Owners can track or withdraw claims from the dashboard. After approval, all team members can edit the published listing and its GitHub repository links. Shared builder profiles, repository statistics, visibility, and team assignments remain under admin control. Choose **Submit Project** and select a team to manage the listing after approval. If you don’t belong to a team, choose **Create Team** first. You can create a team of one. Track or withdraw your submission in **My Submissions**. The UW connection note and email stay private.

### Clerk User Sync

In the matching Clerk instance, add a [webhook endpoint](https://clerk.com/docs/guides/development/webhooks/syncing) at `https://<your-host>/api/webhooks/clerk` and subscribe to `user.created`, `user.updated` and `user.deleted`. Set the endpoint's signing secret as `CLERK_WEBHOOK_SIGNING_SECRET` on the server and redeploy. Use a separate development endpoint, secret and database for local testing.

The endpoint verifies each delivery before writing to Turso. Creation and updates add missing Clerk IDs to `users`. Deletion removes the ID and its team memberships together. Public builder credits, teams and projects stay intact. Existing accounts sync on their next update or when you replay their creation event.

## Directory admin

Open [/admin](http://localhost:3000/admin) after signing in. Set `ADMIN_EMAILS` in the server environment to a comma-separated list of verified primary Clerk emails. The list defaults to empty. Restart the server after changing it. For local development, replace `owner@example.org` with your verified email in this `.env.local` example.

```dotenv
ADMIN_EMAILS=owner@example.org,admin+clerk_test@example.com
```

Use only real admin addresses in production. The fixed-code Clerk test account requires both a development server and Clerk test keys. Production builds deny it even with test keys. Keep the development server private and bind it to localhost with `bun run dev --hostname localhost`. Set `CLERK_ADMIN_TEST_EMAIL` to the test address to run the authenticated dashboard browser test against a local development server.

Admins can create and edit listings, assign teams, manage local users and memberships, change revoke codes, hide or restore projects, and permanently delete listings. Team members use Clerk IDs. Adding an ID here does not grant admin access or provision a Clerk login.

Use **Teams & Users** to assign an owner ID from the team’s members. Existing teams start without a designated owner. If an owner deletes their account, appoint a replacement here. Review ownership evidence under **Claims**. Approval links the team, clears the revoke code and closes competing requests.

In **Builders And Credits**, use **Add Builder** to link a person by ID. Enter verified LinkedIn, GitHub profile and personal website or portfolio URLs in their own fields. When linking an existing builder, leave the URLs blank to retain their saved links. To clear a saved link, erase it on an existing row. **Unlink Builder** removes only the association with this project.

Changes are saved directly to Turso. Builder IDs and GitHub repositories are shared, so editing their details affects all linked listings. Back up the database before deploying or replacing storage.

## MCP server

Connect a Streamable HTTP client to `/mcp` on the same deployment as the directory. Use a stable public HTTPS URL (an HTTPS tunnel works for development). Set these server variables alongside the Clerk keys, then restart the server.

```dotenv
MCP_RESOURCE_URL=https://directory.example.org/mcp
ADMIN_EMAILS=owner@example.org
```

Replace the examples with your exact endpoint (no trailing slash) and verified primary email. Register that endpoint on the matching Clerk instance using the [Clerk MCP setup guide](https://clerk.com/docs/guides/ai/mcp/build-mcp-server) or run the following in the linked checkout. Use `--instance prod` for production.

```sh
clerk agents mcp configure https://directory.example.org/mcp
clerk agents mcp check https://directory.example.org/mcp
```

Add the URL to your MCP client, select OAuth, and sign in as an admin. The public discovery document at `/.well-known/oauth-protected-resource/mcp` advertises Clerk and the `profile` scope. Each request requires a Clerk OAuth bearer token issued for this exact resource and a verified primary email in `ADMIN_EMAILS`. Browser sessions alone give no MCP access. Missing resource configuration disables the endpoint.

Use `list_projects` to search by ID, name or builder, then `get_project` to inspect a listing. Both include hidden unclaimed listings. Use `create_project`, `update_project`, `set_project_visibility` and `delete_project` to manage them. Deletion requires the ID twice. Visibility changes clear takedown codes.

Updates preserve omitted fields. Each supplied array (`people`, `repositories`, `links`) replaces that entire collection. Send an empty array to unlink all entries. Each item in `people` requires `id` and `name`. Omit any of `linkedin_url`, `github_profile_url` or `website_url` to retain the person’s saved URL, or send `null` to clear it. Builder credits are separate text. People and repositories are shared by ID and GitHub path respectively. Changing them affects other unclaimed listings. The server rejects edits to records shared with claimed listings, but allows unlinking them from an unclaimed project. Teams, accounts and takedown codes have no management tools.

## Data

The directory reads live data from Turso. Set the following server-side variables in the ignored `.env.local` file and in the deployment environment. Use separate credentials for forks and test deployments.

```dotenv
TURSO_DATABASE_URL=libsql://your-database.turso.io
TURSO_AUTH_TOKEN=your-database-token
```

Run `bun run db:migrate` against the intended database before starting the app or deploying a schema change. The first migration creates the directory tables on an empty database. On a database already using the original directory schema, it leaves those tables and their data in place and records the baseline in `__drizzle_migrations`. Subsequent runs apply only pending migrations.

To change the schema, edit [lib/db/schema.ts](lib/db/schema.ts) and run `bun run db:generate --name=describe_change`. Review the generated SQL before applying it. Drizzle Kit omits SQLite's `STRICT` option, so add `STRICT` to any new or rebuilt directory tables. Run `bun test` and commit the SQL and metadata in [drizzle](drizzle/) alongside the schema change.

Use the admin dashboard or the MCP tools to add listings. Development and production builds never seed or overwrite the database. Do not commit database exports or credentials. Featured Projects shows scheduled public listings for the current Pacific date in slot order. The section stays hidden on days without placements. Recent Projects follows `date_shown`. Recently Updated ranks each project once by the newest `latest_commit_at` across its linked repositories, omitting projects without a known commit from the homepage list. Scores, confidence, traction and repository activity are source observations.

### Featured Projects

Open **Featured Projects** in the [admin dashboard](/admin?tab=featured) to manage the calendar. Start with **Auto-Fill** to preview the next 90 days. Adjust the inclusive dates, days per rotation and minimum gap before saving. Use **Skip** to exclude a project from this preview and recalculate the proposed schedule. Auto-fill keeps existing placements and rotates through eligible projects before repeating. A gap can remain open when no project qualifies. The migration creates an empty schedule.

Members of a managing team can select **Apply For Homepage Placement** under a project in **My Dashboard**. They can add a note to reviewers and track the decision and scheduled dates from the project row. Only one request per project can be pending. The team can withdraw it until review. **Accept** opens the same scheduler as **Schedule Project**. Choose the next consecutive opening, specify a slot and dates, or replace all or part of a booking. Confirmation saves the placements and accepts the request together. Removing a placement later preserves the decision.

Each row in `featured_projects` represents a project on one calendar day. The admin calendar groups consecutive days in the same slot. Select a booking to move, resize, replace or remove its remaining days. The admin scheduler owns the slot limit. Revoked and unpublished projects are excluded from the calendar, recommendations and homepage.

Recommendations give 70% weight to the latest listing edit or repository commit and 30% to the highest star count across linked repositories. Activity falls to half its initial weight after 30 days. Stars use a logarithmic scale capped at 999 stars. Missing signals contribute zero. The migration starts tracking listing edits without marking existing projects as newly updated.

### Refresh GitHub Repository Stats

Run `bun run db:migrate` once for the target database. Set `GITHUB_TOKEN` or `GH_TOKEN` in the server environment or ignored `.env.local` to a token with read access to public repositories. You can also use an authenticated GitHub CLI session for one run with `GITHUB_TOKEN="$(gh auth token)" bun run github:sync`.

```sh
bun run github:sync --dry-run
bun run github:sync
bun run github:sync --full
bun run github:sync --profiles-only --dry-run
bun run github:sync --profiles-only
```

After applying migration 0018, run the profile-only preview and sync once to link existing builders. The migration renames `github_contributors` to `github_accounts` in place and keeps a read-only compatibility view. Existing commit references, activity and curated links survive. The nullable unique foreign key `people.github_id` enforces one builder per GitHub account and one account per builder. Unmatched authors stay outside the directory.

Every sync refreshes public GitHub profiles via GraphQL, including builders without tracked commits and accounts whose repositories have not changed. It stores the account ID, login, avatar URL, name, bio, location, follower and following counts, public repository count and profile sync time. Linked accounts follow GitHub renames by ID. Changing or clearing the handle manually detaches the old ID. The next sync checks any new handle. The app uses verified links for builder avatars, public contribution charts and links from Recent Commits and Rankings. The charts count commits in public directory repositories only.

Sync fills missing `people.linkedin_url` and `people.website_url` from GitHub's public social accounts and website field. It preserves existing URLs, so clearing a field can allow it to be filled again. It accepts individual LinkedIn profiles and checks that supplied HTTPS website hostnames resolve to public addresses. It does not visit the sites. Review bare domains, HTTP links, failed DNS checks and ownership conflicts in the preview. Syncing with `--profiles-only` leaves repository observations and the activity cutoff unchanged.

The preview queries GitHub and prints the proposed values without writing to Turso. The normal repository sync reads every row in `repositories` once, including unlinked repositories. It updates `stars`, `forks`, `default_branch`, `primary_language`, `archived`, and `github_synced_at`. The UTC timestamp in `latest_commit_at` comes from the commit at the tip of the default branch. Empty repositories have no commit time. License, creation date, URLs and project links stay unchanged.

Run the sync at least once per Seattle calendar day to collect star and fork observations. The first run imports the available history of each public repository’s default branch. Later runs check the tip SHA and refresh history only for changed branches. Use `--full` to refresh every history, including GitHub account associations on older commits. Each history follows a fixed tip during pagination.

The sync stores commit headlines, timestamps and GitHub author IDs by SHA. It stores logins and avatar URLs separately. Repository links track which commits remain on the current branch. A force-push preserves archived commits and removes them from current activity. Same-day syncs replace that day’s star and fork counts. Days without observations stay unknown. Star growth compares snapshots exactly 7 or 30 days apart and requires both snapshots for every repository linked to a project.

The sync publishes [Latest Updates](/updates) and the rankings in one transaction. The directory counts each commit once across all public projects, and once per linked project. Contributor counts include only linked GitHub users with non-bot logins. The 7, 30 and 90 day windows and the 365-day chart end on the Seattle date of the last sync. Edits to listing visibility and repository links invalidate affected results. The app rebuilds them on the write path. After direct SQL edits to listings or repository links, rerun the sync.

Recent Commits returns 12 distinct commits per page using a cursor over timestamp and SHA. Search matches authors, messages, repositories and project names. The charts compare each period with the preceding period of equal length. Rankings show the top ten by commit count, their active days and how many projects or contributors each worked with. Server processes cache pages for five minutes and check the database revision before reuse. Rankings and previews remain in Turso between syncs. Public avatar responses allow seven days of browser and CDN caching.

A skipped repository keeps its previous values, including its last successful sync time. The command reports skips and exits nonzero so scheduled callers can detect incomplete runs. GitHub request failures and rate limits abort the run before any writes. Database failures may leave staged commit records, which the next sync can safely reuse. Rerun the same command after resolving the error.

To reuse the sync from another server-side entry point, call `syncGitHub(client, { token, dryRun })` from `lib/services/sync-github.ts`. The GitHub client and queries live in `lib/github/`, and database operations live in `lib/db/repositories.ts`.

### Clubs and events

The [Clubs](http://localhost:3000/clubs) and [Events](http://localhost:3000/events) pages show connections to public builders and listings. Each club or event has a stable ID, a name and an optional HTTPS URL. Clubs also have an optional `husky_search_url` for a verified [Husky Search](https://huskysearch.fyi/clubs) club detail page. Leave it null when no match is confirmed. Give each edition of a recurring event its own ID.

Maintain these relationships directly in Turso. Each pair is unique. Record an HTTPS evidence link in `source_url` so readers can check the connection from the builder or project page.

| Table | Relationship |
| --- | --- |
| `person_clubs` | A builder's current or past affiliation with a student organization |
| `person_events` | A builder's documented participation in an event |
| `project_events` | A project built for or presented at an event |

Verify each relationship independently. A project credit alone does not establish event participation, and attending a club event does not establish membership. Deleting a project removes its event links and preserves the events and builder affiliations.

### Teams and takedowns

Use Clerk user IDs in `users.id`. Public builder credits in `people` are independent of accounts. Link users to teams through `team_members` and projects to teams through `project_teams`. Any team link makes a project claimed.

Anyone can select **Request Removal** beside **Claim Project** on a published, unclaimed project without signing in. The request form at `/revoke-projects?projectId=example-project&request=1` collects a name, contact email and optional additional information. The `revoke_requests` table keeps one pending request per project and email address.

In **Directory Admin**, open **Revoke Requests** and verify the requester’s connection to the project. **Decline Request** closes just that request. **Accept Request** generates a code, replaces any active code and automatically closes other pending requests for the project. Use **Copy Message** and email the instructions to the requester before leaving the page. Email delivery is manual. Approval leaves the listing public until the code is redeemed.

**Request History** shows accepted, declined and automatically closed requests, newest first. Expand a request to see the requester’s details and submission time. History excludes codes and survives hiding or restoring a listing. Permanently deleting the project also deletes its request history.

To issue a code directly, open a published, unclaimed project in **Directory Admin** and select **Generate Revoke Code**. Copy the eight-character hexadecimal code before leaving the page. It takes effect immediately and replaces any previous code. **Clear Code** disables it without taking down the listing.

To set a custom code from the command line, copy the ID from the project URL and pipe the code to the script. For example, in Bash or Zsh run

```sh
read -rs code
printf '%s' "$code" | bun scripts/set-revoke-code.ts example-project
unset code
```

Use a long, random value for custom codes. Only the Argon2id hash is stored. Anyone with the code can open `/revoke-projects?projectId=example-project` with the corresponding project ID and select **Take Down Project** without signing in. A successful submission sets `projects.revoked` to true and clears the code. This hides the listing from the site.

The directory links projects to people through `project_people` and to GitHub repositories through `project_repositories`. Use HTTPS for all links. Keep the original credit text when linking individual builders. Use distinct IDs for people who share a name.

Store each verified public profile on the correct row in `people`. Leave unverified fields null. A LinkedIn or GitHub profile can belong to only one person.

| Field | Expected URL |
| --- | --- |
| `linkedin_url` | `https://www.linkedin.com/in/example/` with the trailing slash and a 3–100 character slug |
| `github_profile_url` | `https://github.com/example` with no trailing slash and a 1–39 character login |
| `website_url` | The builder’s own website or portfolio |

Enter GitHub and LinkedIn URLs exactly as shown. Use ASCII letters and digits with optional single hyphens between groups. Omit query strings and fragments. GitHub sync can extract a canonical LinkedIn URL from a public social link with tracking parameters. A valid format alone cannot establish ownership.

Keep project sites on `projects.url` and GitHub repositories in `repositories`. Project `links` retain sources, unavailable-code URLs, organization profiles and profiles with unresolved ownership. Never infer ownership from the order of credits and links.

To add a new category, include its icon and colors in [components/projects/categories/categories.ts](components/projects/categories/categories.ts).

Choose one or more platforms where people use the project. A browser game uses Web. A native phone app with a separate browser app uses Mobile and Web. Leave out marketing sites, languages, genres and planned releases. Messaging covers Discord, SMS and iMessage.

The [platform registry](lib/project-platforms.ts) supplies labels and icons to the directory and editors, and the allowed values to server validation. MCP accepts a nonempty `platforms` array. Omit it on update to keep the current selection. Both database tables store JSON arrays. When changing the options, migrate the `platform_options` view and any affected rows. Tests compare the view to the registry.

Campus is optional. Choose Bothell, Seattle or Tacoma based on where the project started. Leave it blank if the origin is unknown. Those listings appear under All Campuses only. The directory filter, admin editor and MCP tools use [the same campus list](lib/project-campuses.ts). The database enforces it too. MCP updates can set `campus` to `null` to clear it or omit it to keep the current value.

The campus migration corrects reviewed listings by ID and clears any remaining `UW`, `Tri-campus` or blank values. Other invalid values stop the migration for review.

## Checks

```sh
bun test
bun run lint
bun run typecheck
bun run build
bunx playwright install chromium
bun run e2e
```

Tests use synthetic records. Unit tests run in memory. Browser tests start the production build on port 3181 with a disposable database. Set CHROMIUM_PATH to use an existing Chromium executable.

The login tests use the Clerk development instance and require network access. To also exercise email verification, session persistence and sign-out, set `CLERK_SMOKE_EMAIL` to an existing [Clerk test address](https://clerk.com/docs/guides/development/testing/test-emails-and-phones) with the `+clerk_test` suffix.

## Submissions

[Submit A Project](https://dubthings.fyi/dashboard?submit=1) or open an issue to correct an entry. Issues are public. Share only public information you have permission to include.

Dub Things is independent of the University of Washington. Listings do not imply endorsement or verified enrollment.
