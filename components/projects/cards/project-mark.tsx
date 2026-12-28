import type { Summary } from "@/lib/services/projects";
import { resolveSprite, spriteCells, spritePaths } from "./sprite";

export function ProjectMark({ p }: { p: Pick<Summary, "id" | "category"> }) {
  const { rows, palette, background } = resolveSprite(p);
  return (
    <div
      className="grid size-10 shrink-0 place-items-center"
      style={{ background }}
    >
      <svg
        width="24"
        height="24"
        shapeRendering="crispEdges"
        viewBox="0 0 16 16"
        aria-hidden
      >
        {spritePaths(spriteCells(rows), palette).map((path) => (
          <path key={path.fill} {...path} />
        ))}
      </svg>
    </div>
  );
}
