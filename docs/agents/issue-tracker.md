# GitHub Issues

Track tickets and specs in [BowangLan/dub-things](https://github.com/BowangLan/dub-things/issues). Use `gh` from this checkout. Before filing the first issue in a session, check `gh repo view --json nameWithOwner`. If the target differs, confirm it with the user before filing.

## Working with issues

- Publish a ticket or spec with `gh issue create --title "..." --body-file -` and pass Markdown on stdin. Reserve the “Submit a project” form for directory submissions.
- Fetch a ticket with `gh issue view <n> --json number,title,body,labels,comments`.
- List tickets with `gh issue list --state open`. Filter with `--label` as needed.
- Change labels with `gh issue edit <n> --add-label "..."` or `--remove-label "..."`.
- Explain the resolution with `gh issue comment <n> --body "..."` before running `gh issue close <n>` so the comment survives even if the issue is already closed.

## Relationships

- Create a child with `gh issue create --parent <parent>` or link an existing one with `gh issue edit <parent> --add-sub-issue <child>`.
- Add a blocker with `gh issue edit <child> --add-blocked-by <blocker>`. Check the open blocker count with `gh api repos/{owner}/{repo}/issues/<n> --jq .issue_dependencies_summary.blocked_by`.
- If native relationships are unavailable, start the child body with `Part of #<parent>` and `Blocked by: #<blocker>` as applicable. List children in the parent's task list. Work can start when all blockers are closed.

## Pull requests

**PRs as a request surface: no.**

Issues and pull requests share numbers. Check which kind a bare reference identifies before acting.
