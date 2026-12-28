import type * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  as: Component = "div",
  className,
  size = "default",
  ...props
}: React.ComponentProps<"div"> & {
  as?: "div" | "article" | "section";
  size?: "default" | "sm";
}) {
  return (
    <Component
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-none bg-card py-(--card-spacing) text-xs/relaxed text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-none *:[img:last-child]:rounded-none",
        className,
      )}
      {...props}
    />
  );
}
