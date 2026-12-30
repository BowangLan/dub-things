import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { ProjectMark } from "@/components/projects/cards/project-mark";
import { Link } from "@/components/shared/navigation/link";
import type { ActivityStats, Period } from "@/lib/services/activity";
import { avatarUrl } from "@/lib/github/avatar";
import { ContributorLink } from "./contributor-link";

export function Rankings({
  stats,
  period,
}: {
  stats: ActivityStats;
  period: Period;
}) {
  const [projects, setProjects] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const rankings = stats.windows[period];
  const rows = projects ? rankings.topProjects : rankings.contributors;
  const name = projects ? "Project" : "Contributor";
  return (
    <section aria-label="Rankings">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">Rankings</h2>
        <div role="group" aria-label="Rank By" className="flex gap-1">
          {["Contributors", "Projects"].map((label, index) => (
            <button
              key={label}
              aria-pressed={projects === (index === 1)}
              onClick={() => {
                setProjects(index === 1);
                setExpanded(false);
              }}
              className="px-2 py-1.5 text-xs font-medium text-muted-foreground hover:text-primary aria-pressed:bg-accent aria-pressed:text-accent-foreground sm:px-3 sm:text-sm"
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <table className="mt-3 w-full table-fixed text-right text-sm tabular-nums">
        <caption className="sr-only">
          Most Active {name}s By Commits In The Past {period} Days
        </caption>
        <thead className="border-b text-xs text-muted-foreground">
          <tr className="[&>th]:py-2.5 [&>th]:font-medium">
            <th className="w-7 text-left sm:w-9" scope="col">
              #
            </th>
            <th className="text-left" scope="col">
              {name}
            </th>
            <th scope="col" className="hidden w-[18%] sm:table-cell">
              {projects ? "Contributors" : "Projects"}
            </th>
            <th scope="col" className="w-14 sm:w-[18%]">
              <span className="hidden sm:inline">Active </span>Days
            </th>
            <th scope="col" className="w-17 sm:w-[20%]">
              Commits
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.slice(0, expanded ? 10 : 5).map((item, i) => (
            <tr key={"login" in item ? item.login : item.id}>
              <td className="text-left text-xs text-muted-foreground">
                {i + 1}
              </td>
              <th scope="row" className="py-3 text-left font-medium">
                {"login" in item ? (
                  <ContributorLink
                    login={item.login}
                    personId={item.personId}
                    className="flex items-center gap-2 wrap-anywhere hover:text-primary sm:gap-3"
                  >
                    <img
                      src={avatarUrl(item.avatar)}
                      alt=""
                      width={28}
                      height={28}
                      loading="lazy"
                      className="shrink-0 rounded-full bg-muted"
                    />
                    {item.login}
                  </ContributorLink>
                ) : (
                  <Link
                    href={"/projects/" + item.id}
                    className="flex items-center gap-2 wrap-anywhere hover:text-primary sm:gap-3"
                  >
                    <ProjectMark p={item} variant="bare" />
                    {item.name}
                  </Link>
                )}
              </th>
              <td className="hidden text-prose sm:table-cell">
                {"login" in item ? item.projects : item.people}
              </td>
              <td className="text-prose">{item.days}</td>
              <td className="font-semibold">
                {item.count.toLocaleString("en-US")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="py-4 text-sm text-muted-foreground">
          No {name.toLowerCase()}s recorded in this period.
        </p>
      )}
      {rows.length > 5 && (
        <button
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="group flex w-full items-center justify-center gap-1 border-t py-3 text-sm font-medium text-primary hover:underline"
        >
          {expanded ? "Show Less" : "Show More " + name + "s"}{" "}
          <ChevronDown size={15} className="group-aria-expanded:rotate-180" />
        </button>
      )}
    </section>
  );
}
