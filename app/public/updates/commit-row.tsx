import { GitCommitHorizontal, UserRound } from "lucide-react";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { Link } from "@/components/shared/navigation/link";
import type { Commit } from "@/lib/services/activity";
import { RelativeDate } from "../components/relative-date";
import { avatarUrl } from "@/lib/github/avatar";
import { ContributorLink } from "./contributor-link";

export function CommitRow({ commit }: { commit: Commit }) {
  const { login, avatar, message, date, repo, sha, id, name } = commit;
  return (
    <article className="flex items-start gap-3 py-4">
      {avatar ? (
        <img
          src={avatarUrl(avatar)}
          width={32}
          height={32}
          loading="lazy"
          alt=""
          className="shrink-0 rounded-full bg-muted"
        />
      ) : (
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
          <UserRound size={16} aria-hidden />
        </span>
      )}
      <div className="min-w-0 grow">
        <div className="flex items-baseline justify-between gap-2">
          {login ? (
            <ContributorLink
              className="text-sm font-semibold tracking-tight wrap-anywhere hover:text-primary"
              login={login}
              personId={commit.personId}
            >
              {login}
            </ContributorLink>
          ) : (
            <span className="text-sm font-medium text-muted-foreground">
              Unlinked Author
            </span>
          )}
          <RelativeDate value={date} />
        </div>
        <ExternalLink
          className="mt-1 line-clamp-2 text-sm/5 wrap-anywhere text-prose hover:text-primary"
          title={message}
          href={`https://github.com/${repo}/commit/${sha}`}
        >
          {message || sha.slice(0, 7)}
        </ExternalLink>
        <Link
          href={"/projects/" + id}
          title={repo}
          className="mt-1.5 flex w-fit max-w-full items-center gap-1.5 text-xs text-muted-foreground hover:text-primary"
        >
          <GitCommitHorizontal
            size={16}
            className="shrink-0 text-primary"
            aria-hidden
          />
          <span className="truncate">{name}</span>
        </Link>
      </div>
    </article>
  );
}
