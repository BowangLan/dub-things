"use client";

import { track, type LinkEvent } from "@/lib/analytics";
import type { ComponentProps } from "react";

export function ExternalLink({
  analytics,
  ...props
}: ComponentProps<"a"> & { analytics?: LinkEvent }) {
  return (
    <a
      {...props}
      onClick={(event) => {
        if (analytics) void track(...analytics);
        props.onClick?.(event);
      }}
      target="_blank"
      rel="noopener"
    />
  );
}
