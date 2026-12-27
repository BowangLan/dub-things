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

## Data

The 2026 snapshot is in [data/projects.csv](data/projects.csv). It includes the main collection and related entries marked Extra. Featured order follows the file. Scores, confidence, traction and repository activity are source observations, not live metrics. Dates retain their original precision and basis.

Edit the CSV, then run `bun run data` to regenerate the local SQLite database. Dev and build also run the import. Drizzle maps the SQL schema in `lib/db/schema.ts`. The project service loads the snapshot once per server process. Restart dev or rebuild production after changing the CSV. Keep persistent user data outside this replaceable database.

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
