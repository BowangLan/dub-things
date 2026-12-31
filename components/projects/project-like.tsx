"use client";

import { Heart } from "lucide-react";
import { glass, play } from "@anaarsonist/ruido";
import { useProjectLike } from "./project-likes";
import { Button } from "@/components/ui/controls/button";
import type { Summary } from "@/lib/services/projects";
import { cn } from "@/lib/utils";

export function ProjectLike({
  project,
  compact = false,
  onSaved,
}: {
  project: Pick<Summary, "id" | "name" | "liked" | "likeCount">;
  compact?: boolean;
  onSaved?: (liked: boolean) => void;
}) {
  const { liked, count, pending, error, toggle } = useProjectLike(project);

  return (
    <>
      <Button
        type="button"
        variant={compact ? "ghost" : "outline"}
        className={cn(
          "relative z-10 tabular-nums disabled:opacity-100 disabled:pointer-events-auto disabled:cursor-progress aria-pressed:text-rose-600 dark:aria-pressed:text-rose-400",
          compact
            ? "-my-1 -mr-1.5 px-1.5 text-muted-foreground"
            : "min-h-11 gap-2 px-3.5 text-sm sm:min-h-10",
        )}
        aria-label={`Like ${project.name}, ${count} ${count === 1 ? "Like" : "Likes"}`}
        aria-pressed={liked}
        disabled={pending}
        onClick={() => {
          toggle(onSaved);
          play("tap", { theme: glass, emphasis: liked ? "subtle" : "normal" });
        }}
      >
        <Heart
          aria-hidden="true"
          className="fill-transparent transition-[fill,scale] duration-200 ease-(--ease-out) group-aria-pressed/button:fill-current motion-safe:group-aria-pressed/button:scale-115 motion-safe:group-active/button:scale-90"
        />
        {compact ? count : `${liked ? "Liked" : "Like"} ${count}`}
      </Button>
      {error && (
        <span className="basis-full text-xs text-destructive" role="alert">
          {error}
        </span>
      )}
    </>
  );
}
