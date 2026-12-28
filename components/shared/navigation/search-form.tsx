"use client";

import { type ReactNode, useTransition } from "react";
import { useRouter } from "next/navigation";
import { NavigationSpinner } from "./navigation-spinner";

export function SearchForm({
  action,
  children,
  className,
}: {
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
        startTransition(() => router.push(action + "?" + params));
      }}
    >
      {children}
      {pending && <NavigationSpinner />}
    </form>
  );
}
