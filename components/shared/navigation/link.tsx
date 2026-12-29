"use client";

import { track, type LinkEvent } from "@/lib/analytics";
import NextLink from "next/link";
import { useState, type ComponentProps } from "react";
import { LinkFeedback } from "./link-feedback";

type Props = ComponentProps<typeof NextLink>;

export function Link({
  children,
  prefetch,
  analytics,
  ...props
}: Omit<Props, "prefetch"> & {
  analytics?: LinkEvent;
  prefetch?: Props["prefetch"] | "intent";
}) {
  const [active, setActive] = useState(false);
  // Long directories should only prefetch the entries a visitor approaches.
  const onIntent = prefetch === "intent" && !active;
  return (
    <NextLink
      {...props}
      prefetch={prefetch === "intent" ? (active ? null : false) : prefetch}
      onClick={(event) => {
        if (analytics) void track(...analytics);
        props.onClick?.(event);
      }}
      onMouseEnter={(event) => {
        if (onIntent) setActive(true);
        props.onMouseEnter?.(event);
      }}
      onFocus={(event) => {
        if (onIntent) setActive(true);
        props.onFocus?.(event);
      }}
    >
      {children}
      <LinkFeedback />
    </NextLink>
  );
}
