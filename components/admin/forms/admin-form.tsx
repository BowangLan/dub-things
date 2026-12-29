"use client";
import { LoaderCircle } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import { useState, useTransition } from "react";
import { useServerFn } from "@tanstack/react-start";
import { submit } from "@/app/admin/actions";
import { Button } from "@/components/ui/controls/button";

export function AdminForm({
  action,
  id,
  label,
  children,
  danger = false,
  sticky = false,
}: {
  action: string;
  id?: string;
  label: string;
  children?: React.ReactNode;
  danger?: boolean | string;
  sticky?: boolean;
}) {
  const save = useServerFn(submit);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      method="post"
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (
          danger &&
          !window.confirm(
            typeof danger === "string"
              ? danger
              : label +
                  "? This action also removes associated memberships or links.",
          )
        )
          return;
        const form = new FormData(event.currentTarget);
        form.set("action", action);
        if (id) form.set("id", id);
        start(async () => setError(await save({ data: form })));
      }}
    >
      {children}
      <div
        className={
          sticky
            ? "sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t bg-background py-3"
            : "space-y-3"
        }
      >
        {error && (
          <p role="alert" className="mr-auto text-destructive">
            {error}
          </p>
        )}
        {sticky && (
          <Button asChild variant="ghost" size="lg">
            <Link href="/admin">Cancel</Link>
          </Button>
        )}
        <Button
          type="submit"
          disabled={pending}
          variant={danger ? "destructive" : "default"}
          className={sticky ? "h-10 px-5 text-sm" : undefined}
        >
          {pending && (
            <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          )}
          {pending ? "Saving…" : label}
        </Button>
      </div>
    </form>
  );
}
