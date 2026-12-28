"use client";
import { useState, useTransition } from "react";
import { submit } from "@/app/admin/actions";
import { Button } from "@/components/ui/controls/button";

export function AdminForm({
  action,
  id,
  label,
  children,
  danger = false,
}: {
  action: string;
  id?: string;
  label: string;
  children?: React.ReactNode;
  danger?: boolean;
}) {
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
            label +
              "? This action also removes associated memberships or links.",
          )
        )
          return;
        const form = new FormData(event.currentTarget);
        const secret = event.currentTarget.querySelector<HTMLInputElement>(
          "input[type=password]",
        );
        if (secret) secret.value = "";
        form.set("action", action);
        if (id) form.set("id", id);
        start(async () => setError(await submit(form)));
      }}
    >
      {children}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button disabled={pending} variant={danger ? "destructive" : "default"}>
        {pending ? "Saving…" : label}
      </Button>
    </form>
  );
}
