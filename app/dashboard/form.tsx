"use client";
import { LoaderCircle } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/controls/button";
import { useServerFn } from "@tanstack/react-start";
import { submit } from "./actions";

export function DashboardForm({
  action,
  label,
  fields,
  confirm,
  secondary,
  children,
}: {
  action: string;
  label: string;
  fields?: Record<string, string>;
  confirm?: string;
  secondary?: boolean;
  children?: React.ReactNode;
}) {
  const save = useServerFn(submit);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="min-w-0 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const form = new FormData(event.currentTarget);
        for (const [key, value] of Object.entries(fields ?? {}))
          form.set(key, value);
        form.set("action", action);
        setError("");
        start(async () => {
          setError(await save({ data: form }));
        });
      }}
    >
      {children}
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className="min-h-11 px-4 text-sm sm:min-h-10"
        variant={confirm ? "destructive" : secondary ? "outline" : "default"}
        disabled={pending}
      >
        {pending && (
          <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
        )}
        {pending ? "Saving…" : label}
      </Button>
    </form>
  );
}
