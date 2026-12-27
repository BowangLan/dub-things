# dub-things

A searchable directory of University of Washington student software. Built with Next.js App Router, TypeScript, Tailwind CSS v4 and shadcn/ui.

## Run locally

Use Bun 1.4.5 and Node.js 22.13 or newer for tooling. No database service is needed.

```sh
bun install --frozen-lockfile
clerk auth login
clerk link --app app_3O4mSskk3g0bkOxkVgXUc4Of6Pw
clerk env pull
bun run dev
```

Open http://localhost:3000. For production, run `bun run build` and then `bun run start`.

## Authentication

The [Clerk CLI](https://clerk.com/docs/guides/development/clerk-cli) commands above require access to the dub-things development app. Run them once to populate the ignored `.env.local` with `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`. For a fork, link your own app instead.

Browsing stays public. Select **Sign in** to use Google or an email verification code. New users can sign up in the same dialog. Clerk stores accounts and sessions independently of the directory import. Use the avatar menu to manage your account or sign out.

For production, configure a Clerk production instance with email codes for verification and sign-in, passwords disabled, and [Google OAuth credentials](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google). Set the production keys before building and keep the secret key server-side.

## Directory admin

Open [/admin](http://localhost:3000/admin) after signing in. Set `ADMIN_EMAILS` in the server environment to a comma-separated list of verified primary Clerk emails. The list defaults to empty. Restart the server after changing it. For local development, add this line to `.env.local`

```dotenv
ADMIN_EMAILS=blan22020@gmail.com,admin+clerk_test@example.com
```

Use only real admin addresses in production. The fixed-code Clerk test account requires both a development server and Clerk test keys. Production builds deny it even with test keys. Keep the development server private and bind it to localhost with `bun run dev --hostname localhost`. Set `CLERK_ADMIN_TEST_EMAIL` to the test address to run the authenticated dashboard browser test against a local development server.

Admins can create and edit listings, assign teams, manage local users and memberships, change revoke codes, hide or restore projects, and permanently delete listings. Team members use Clerk IDs. Adding an ID here does not grant admin access or provision a Clerk login.

Saving a listing makes SQLite authoritative for that project ID. Reimports skip edited and deleted IDs. Hiding and restoring alone leave CSV updates enabled. Builder IDs and GitHub repositories are shared, so editing their details affects all linked listings. Back up the database before deploying or replacing storage.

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

Updates preserve omitted fields. Each supplied array (`people`, `repositories`, `links`) replaces that entire collection. Send an empty array to unlink all entries. Builder credits are separate text. People and repositories are shared by ID and GitHub path respectively. Changing them affects other unclaimed listings. The server rejects edits to records shared with claimed listings, but allows unlinking them from an unclaimed project. Teams, accounts and takedown codes have no management tools.

## Data

The 2026 snapshot is in [data/projects.csv](data/projects.csv). It includes the main collection and related entries marked Extra. Featured order follows the file. Scores, confidence, traction and repository activity are source observations, not live metrics. Dates retain their original precision and basis.

Edit the CSV, then run `bun run data` to refresh SQLite. Dev and build also run the import. Set `DIRECTORY_DB` to a persistent, writable SQLite path (default `data/projects.sqlite`) shared by the importer and server. Back up this file. Imports preserve users, teams, memberships, project associations and takedowns by project ID. IDs come from project names, so migrate the ID when renaming a project. Rows missing from the CSV stay hidden.

### Teams and takedowns

Use Clerk user IDs in `users.id`. Public builder credits in `people` are independent of accounts. Link users to teams through `team_members` and projects to teams through `project_teams`. Any team link makes a project claimed.

To set or rotate an unclaimed project's code, copy the ID from its URL and pipe the code to the script. For example, in Bash or Zsh run

```sh
read -rs code
printf '%s' "$code" | bun scripts/set-revoke-code.ts cona-uw-floor-plans
unset code
```

Use a long, random code unique to the project. Only its Argon2id hash is stored. Anyone with the code can open **Take down this project** on the project page without signing in. A successful submission sets `projects.revoked` to true and clears the code. This hides the listing from the site. The source CSV and Git history remain unchanged.

[The schema](data/schema.sql) supports many-to-many relationships between projects and people through project_people and between projects and GitHub repositories through project_repositories. Separate links retain source, profile and unavailable-code URLs. Use a space, vertical bar and space to separate links in the CSV. Only HTTPS links are accepted.

Builder credits remain intact. The importer also extracts names and handles, excluding generic credits and affiliations. A repeated name is merged only when the projects share a profile URL. This heuristic can split a builder or merge namesakes. Review the source links before drawing conclusions about identity. Profiles are associated with projects because credits and links have no reliable one-to-one ordering.

To add a new category, include its icon and colors in [components/marks.tsx](components/marks.tsx). New campus and format values appear automatically.

## Checks

```sh
bun test
bun run lint
bun run build
bunx playwright install chromium
bun run e2e
```

The browser tests run against the production build on port 3181 or reuse a server already listening there. Set CHROMIUM_PATH to use an existing Chromium executable.

The login tests use the Clerk development instance and require network access. To also exercise email verification, session persistence and sign-out, set `CLERK_SMOKE_EMAIL` to an existing [Clerk test address](https://clerk.com/docs/guides/development/testing/test-emails-and-phones) with the `+clerk_test` suffix.

## Submissions

[Submit a project](https://github.com/BowangLan/dub-things/issues/new?template=project.yml) or open an issue to correct an entry. Issues are public. Share only public information you have permission to include.

dub-things is independent of the University of Washington. Listings do not imply endorsement or verified enrollment.
