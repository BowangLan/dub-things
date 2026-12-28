<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI copy

Always capitalize the first letter of every word in action labels, titles, tags, and category labels, including short words such as “To” and “And”. Apply this to buttons, action links, menu items, headings, and their accessible labels. Examples include “Submit Project”, “Switch To Dark Mode”, “Credits And Corrections”, and “Courses & Registration”. Preserve the original casing of brand names, acronyms, and user-provided names.

## Git workflow

Unless the user specifies otherwise, work directly on `main`, then commit your changes and push to `origin/main` as soon as you finish each task.

## Agent skills

### Issue tracker

Track tickets and specs in [GitHub Issues](https://github.com/BowangLan/dub-things/issues). See [issue tracker conventions](docs/agents/issue-tracker.md).

### Domain docs

The directory uses a single glossary at `GLOSSARY.md` and architecture decision records in `docs/adr/`. See [domain docs](docs/agents/domain.md).

### Project sourcing

Use [source-projects](.agents/skills/source-projects/SKILL.md) to source UW student software, ingest user-provided project lists, and reconcile builders, clubs, events, and their links in Dub Things.
