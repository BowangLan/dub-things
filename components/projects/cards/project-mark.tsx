import type { Summary } from "@/lib/services/projects";
import { cn } from "@/lib/utils";
import {
  resolveSprite,
  spriteCells,
  spritePaths,
  type MarkVariant,
} from "./sprite";

export function ProjectMark({
  p,
  large = false,
  variant = "default",
}: {
  p: Pick<Summary, "id" | "category">;
  large?: boolean;
  variant?: MarkVariant;
}) {
  const { rows, palette, background } = resolveSprite(p);
  const art = (
    <svg
      className={cn("shrink-0", large ? "size-8 sm:size-12" : "size-6")}
      shapeRendering="crispEdges"
      viewBox="0 0 16 16"
      aria-hidden
    >
      {spritePaths(spriteCells(rows), palette).map((path) => (
        <path key={path.fill} {...path} />
      ))}
    </svg>
  );
  if (variant === "bare") return art;
  return (
    <div
      className={cn(
        "grid shrink-0 place-items-center",
        large ? "size-12 sm:size-20" : "size-10",
      )}
      style={{ background }}
    >
      {art}
    </div>
  );
}
