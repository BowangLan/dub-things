"use client";

import NextLink from "next/link";
import { useState, type ComponentProps } from "react";
import { LinkFeedback } from "./link-feedback";

type Props = ComponentProps<typeof NextLink>;

export function Link({
  children,
  prefetch,
  ...props
}: Omit<Props, "prefetch"> & {
  prefetch?: Props["prefetch"] | "intent";
}) {
  const [active, setActive] = useState(false);
  // Long directories should only prefetch the entries a visitor approaches.
  const onIntent = prefetch === "intent" && !active;
  return (
    <NextLink
      {...props}
      prefetch={prefetch === "intent" ? (active ? null : false) : prefetch}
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
