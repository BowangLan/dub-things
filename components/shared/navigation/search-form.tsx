"use client";

import { type ReactNode, useTransition } from "react";
import { useRouter } from "@tanstack/react-router";

export function SearchForm({
  action,
  onSearch,
  children,
  className,
}: {
  onSearch?: () => void;
  action: "/projects" | "/admin";
  children: ReactNode;
  className: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <form
      role="search"
      action={action}
      className={className}
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        const params = new URLSearchParams();
        for (const [key, value] of new FormData(event.currentTarget)) {
          if (typeof value === "string") params.append(key, value);
        }
        if (params.get("q")?.trim()) onSearch?.();
        startTransition(() => router.navigate({ href: action + "?" + params }));
      }}
    >
      {children}
    </form>
  );
}
