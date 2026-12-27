import Link from "next/link";
import { ArrowUpRight, Globe, Smartphone, Puzzle, Monitor } from "lucide-react";
import type { Summary } from "@/lib/services/projects";
import { Mark, Tag } from "./marks";
import { Github } from "./github";

export function Card({ p }: { p: Summary }) {
  const Platform = /web/i.test(p.format)
    ? Globe
    : /mobile|iOS/i.test(p.format)
      ? Smartphone
      : p.format === "Chrome"
        ? Puzzle
        : Monitor;
  return (
    <article className="card">
      <div className="flex min-w-0 items-center gap-3">
        <Mark p={p} />
        <div className="min-w-0 flex-1">
          <h3>
            <Link href={"/projects/" + p.id} prefetch={false}>
              {p.name}
            </Link>
          </h3>
          <p
            className="mt-1 truncate text-[13px] text-muted-foreground"
            title={p.credits}
          >
            {p.credits}
          </p>
        </div>
        <ArrowUpRight
          size={18}
          className="shrink-0 self-start text-[#898792]"
        />
      </div>
      <p className="description">{p.description}</p>
      <div className="meta flex flex-wrap items-center gap-2">
        <Tag category={p.category} />
        <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          <Platform size={14} />
          {p.format}
        </span>
        {p.repo && (
          <a
            className="relative z-10 text-[#565361] hover:text-primary"
            aria-label={p.name + " on GitHub"}
            href={p.repo}
          >
            <Github />
          </a>
        )}
      </div>
    </article>
  );
}
