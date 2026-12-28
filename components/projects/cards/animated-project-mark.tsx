import "./animated-project-mark.css";
import type { CSSProperties } from "react";
import type { Summary } from "@/lib/services/projects";
import { cn } from "@/lib/utils";
import { projectPatterns } from "./project-patterns";
import { categoryLoops, projectLoops } from "./sprite-loops";
import {
  resolveSprite,
  spriteCells,
  spritePaths,
  type MarkVariant,
  type SpriteCell,
} from "./sprite";

const GROUPS = 11;

// Pixels land in scattered groups, from the bottom of the sprite to the top.
function landingGroup(x: number, y: number) {
  const scatter = ((x * 7 + y * 13) % 11) / 2;
  return Math.floor(((15 - y + scatter) / 21) * GROUPS);
}

export function AnimatedProjectMark({
  p,
  variant = "default",
}: {
  p: Pick<Summary, "id" | "category">;
  variant?: MarkVariant;
}) {
  const { rows, palette, background } = resolveSprite(p);
  const loop = projectPatterns.has(p.id)
    ? projectLoops[p.id]
    : categoryLoops[p.category];
  const steps = (loop?.sequence ?? [0]).map((frame) => {
    const changes = frame ? loop?.frames[frame - 1] : undefined;
    return rows.map((row, y) => changes?.[y] ?? row);
  });

  // Squares that never change are drawn once. The rest are laid out side by
  // side, one 16-square step after another, and the strip slides past.
  const still: SpriteCell[] = [];
  const moving: SpriteCell[] = [];
  for (const [x, y, letter] of spriteCells(rows)) {
    if (steps.every((step) => step[y][x] === letter))
      still.push([x, y, letter]);
    else
      steps.forEach((step, i) => moving.push([x + i * 16, y, step[y][x]]));
  }

  const layer = (cells: SpriteCell[]) =>
    Array.from({ length: GROUPS }, (_, group) => (
      <g
        key={group}
        className="animated-sprite-pixels"
        style={{ "--sprite-group": group } as CSSProperties}
      >
        {spritePaths(
          cells.filter(([x, y]) => landingGroup(x % 16, y) === group),
          palette,
        ).map((path) => (
          <path key={path.fill} {...path} />
        ))}
      </g>
    ));

  const bare = variant === "bare";
  const art = (
    <svg
      className={cn(
        "animated-sprite size-8 shrink-0 overflow-hidden sm:size-12",
        bare && "sm:row-span-2",
      )}
      shapeRendering="crispEdges"
      viewBox="0 0 16 16"
      aria-hidden
    >
      {layer(still)}
      <g
        className="animated-sprite-strip"
        style={
          {
            "--sprite-steps": steps.length,
            "--sprite-step": `${loop?.stepMs ?? 0}ms`,
          } as CSSProperties
        }
      >
        {layer(moving)}
      </g>
    </svg>
  );
  if (bare) return art;
  return (
    <div
      className="grid size-12 place-items-center sm:row-span-2 sm:size-20"
      style={{ background }}
    >
      {art}
    </div>
  );
}
