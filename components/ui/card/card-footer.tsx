import type * as React from "react";
import { cn } from "@/lib/utils";

export function CardFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-none border-t p-(--card-spacing)",
        className,
      )}
      {...props}
    />
  );
}
