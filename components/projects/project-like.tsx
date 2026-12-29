"use client";

import { Heart } from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import { useOptimistic, useState, useTransition } from "react";
import { saveLike } from "@/app/public/projects/like";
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
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [liked, setLiked] = useOptimistic(project.liked);
  const [error, setError] = useState<string>();
  const count = project.likeCount + Number(liked) - Number(project.liked);

  function toggle() {
    setError(undefined);
    startTransition(async () => {
      setLiked(!liked);
      try {
        const message = await saveLike({
          data: { projectId: project.id, liked: !liked },
        });
        if (message) setError(message);
        else {
          onSaved?.(!liked);
          await router.invalidate();
        }
      } catch {
        setError("Couldn’t save your like. Please try again.");
      }
    });
  }

  return (
    <>
      <Button
        type="button"
        variant={compact ? "ghost" : "outline"}
        className={cn(
          "relative z-10 tabular-nums aria-pressed:text-rose-600 dark:aria-pressed:text-rose-400",
          compact
            ? "-my-1 -mr-1.5 px-1.5 text-muted-foreground"
            : "min-h-11 gap-2 px-3.5 text-sm sm:min-h-10",
        )}
        aria-label={`Like ${project.name}, ${count} ${count === 1 ? "Like" : "Likes"}`}
        aria-pressed={liked}
        disabled={pending}
        onClick={toggle}
      >
        <Heart aria-hidden="true" fill={liked ? "currentColor" : "none"} />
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
