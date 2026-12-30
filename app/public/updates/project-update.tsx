import { avatarUrl } from "./avatar";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, GitCommitHorizontal } from "lucide-react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Link } from "@/components/shared/navigation/link";
import type { Update } from "@/lib/services/activity";
import { RelativeDate } from "../components/relative-date";

const time = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Los_Angeles",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

export function ProjectUpdate({ project }: { project: Update }) {
  const { id, name, latest, count, more } = project;
  const [expanded, setExpanded] = useState(false);
  const repoUrl = "https://github.com/" + latest.repo;
  return (
    <article className="flex gap-3 border-b py-5 last:border-0 sm:gap-4">
      <ProjectMark p={project} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-base/5 font-semibold tracking-tight sm:text-lg/5">
            <Link
              href={"/projects/" + id}
              prefetch="intent"
              className="hover:text-primary"
            >
              {name}
            </Link>
          </h3>
          <time
            dateTime={latest.date}
            className="shrink-0 text-xs text-muted-foreground tabular-nums"
          >
            {time.format(new Date(latest.date))}
          </time>
        </div>
        <ExternalLink
          href={repoUrl}
          className="mt-1 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground hover:text-primary hover:underline"
        >
          <span className="truncate">{latest.repo}</span>
          <ArrowUpRight size={13} className="shrink-0" aria-hidden />
        </ExternalLink>
        {latest.sha && (
          <ExternalLink
            href={repoUrl + "/commit/" + latest.sha}
            className="mt-2 flex items-start gap-2 text-sm/5.5 wrap-anywhere text-prose hover:text-primary"
          >
            <GitCommitHorizontal
              size={18}
              className="mt-0.5 shrink-0 text-primary"
              aria-hidden
            />
            {latest.message || latest.sha.slice(0, 7)}
          </ExternalLink>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 empty:hidden text-xs text-muted-foreground">
          {latest.login && (
            <ExternalLink
              href={"https://github.com/" + latest.login}
              className="flex min-w-0 items-center gap-1.5 wrap-anywhere hover:text-primary"
            >
              <img
                alt=""
                width={18}
                height={18}
                loading="lazy"
                className="rounded-full bg-muted"
                src={avatarUrl(latest.avatar)}
              />
              {latest.login}
            </ExternalLink>
          )}
          {more.length > 0 && (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
              className="group flex items-center gap-1 font-medium text-primary hover:underline"
            >
              {count.toLocaleString("en-US")}{" "}
              {count === 1 ? "Commit" : "Commits"}{" "}
              <span className="max-sm:sr-only">In 30 Days</span>
              <ChevronDown
                size={14}
                className="shrink-0 group-aria-expanded:rotate-180"
              />
            </button>
          )}
        </div>
        {expanded && (
          <div className="text-xs text-muted-foreground">
            <ol className="mt-2 border-l pl-3">
              {more.map((c) => (
                <li key={c.sha} className="py-2">
                  <ExternalLink
                    href={`https://github.com/${c.repo}/commit/${c.sha}`}
                    className="block text-sm wrap-anywhere text-prose hover:text-primary"
                  >
                    {c.message || c.sha.slice(0, 7)}
                  </ExternalLink>
                  <div className="mt-1 flex flex-wrap gap-x-3 wrap-anywhere">
                    {c.login}
                    <RelativeDate value={c.date} />
                  </div>
                </li>
              ))}
            </ol>
            <ExternalLink
              className="mt-2 inline-flex items-center gap-1 font-medium text-primary hover:underline"
              href={repoUrl + "/commits"}
            >
              View Repository History <ArrowUpRight size={13} />
            </ExternalLink>
          </div>
        )}
      </div>
    </article>
  );
}
