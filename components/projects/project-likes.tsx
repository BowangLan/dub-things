import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMatch } from "@tanstack/react-router";
import { saveLike } from "@/app/public/projects/like";
import type { Summary } from "@/lib/services/projects";

type Likes = Pick<Summary, "liked" | "likeCount">;
type Change = Likes & { settledAt?: number; error?: string };

function useLikeChanges() {
  const [changes, setChanges] = useState(new Map<string, Change>());
  const queue = useRef(Promise.resolve());

  function toggle(
    projectId: string,
    current: Likes,
    onSaved?: (liked: boolean) => void,
  ) {
    function update(change: Change) {
      setChanges((previous) => new Map(previous).set(projectId, change));
    }

    const { liked, likeCount } = current;
    const next = !liked;
    update({
      liked: next,
      likeCount: likeCount + (next ? 1 : -1),
    });

    // The first anonymous save sets the cookie needed by subsequent writes.
    queue.current = queue.current.then(async () => {
      const result = await saveLike({ data: { projectId, liked: next } }).catch(
        () => "Couldn’t save your like. Please try again.",
      );
      if (typeof result === "string") {
        update({ liked, likeCount, error: result, settledAt: Date.now() });
        return;
      }
      update({ ...result, settledAt: Date.now() });
      onSaved?.(result.liked);
    });
  }
  return { changes, toggle };
}

const LikeContext = createContext<ReturnType<typeof useLikeChanges> | null>(
  null,
);

export function ProjectLikes({ children }: { children: ReactNode }) {
  return <LikeContext value={useLikeChanges()}>{children}</LikeContext>;
}

export function useProjectLike(project: Likes & { id: string }) {
  const { changes, toggle } = useContext(LikeContext)!;
  // Keep changes across filters and cached routes until a newer loader takes over.
  const loadedAt = useMatch({
    strict: false,
    select: (match) => match.updatedAt,
  });
  const entry = changes.get(project.id);
  const change =
    entry?.settledAt && entry.settledAt < loadedAt ? undefined : entry;
  const current = change ?? project;
  return {
    liked: current.liked,
    count: current.likeCount,
    pending: change !== undefined && change.settledAt === undefined,
    error: change?.error,
    toggle: (onSaved?: (liked: boolean) => void) =>
      toggle(project.id, current, onSaved),
  };
}
