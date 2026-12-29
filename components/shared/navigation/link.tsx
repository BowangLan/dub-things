import { Link as RouterLink } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { homeUrl } from "@/lib/seo";
import { track, type LinkEvent } from "@/lib/analytics";

export function Link({
  href,
  prefetch,
  analytics,
  onClick,
  ...props
}: ComponentProps<"a"> & {
  href: string;
  analytics?: LinkEvent;
  prefetch?: false | "intent";
}) {
  const { pathname, searchParams, hash } = new URL(href, homeUrl);
  return (
    <RouterLink
      {...props}
      to={pathname}
      search={Object.fromEntries(searchParams)}
      hash={hash.slice(1)}
      preload={prefetch}
      onClick={(event) => {
        if (analytics) void track(...analytics);
        onClick?.(event);
      }}
    />
  );
}
