"use client";

import { useRouter } from "@tanstack/react-router";
import { useState, useTransition } from "react";
import { Check, Copy, KeyRound, LoaderCircle } from "lucide-react";
import { updateRevokeCode } from "@/app/admin/actions";
import { revokeMessage } from "../revoke-message";
import { Button } from "@/components/ui/controls/button";

export function RevokeCode({
  id,
  project,
  hasCode,
}: {
  id: string;
  project: string;
  hasCode: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState<string | null>(null);
  const [copied, setCopied] = useState<"code" | "message" | null>(null);
  const [manual, setManual] = useState(false);
  const message = code ? revokeMessage(id, project, code, "editor") : "";
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function update(action: "generate" | "clear") {
    if (action === "clear" && !window.confirm("Clear the current revoke code?"))
      return;
    setError("");
    setCopied(null);
    setManual(false);
    start(async () => {
      try {
        const result = await updateRevokeCode({ data: { id, action } });
        if (result.error) setError(result.error);
        else {
          setCode(result.code ?? null);
          await router.invalidate();
        }
      } catch {
        setError(
          "Could not confirm the change. Refresh to check the code status.",
        );
      }
    });
  }

  async function copy(target: "code" | "message") {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(target === "code" ? code : message);
      setCopied(target);
      setManual(false);
      setError("");
    } catch {
      setCopied(null);
      setManual(target === "message");
      setError(`Select the ${target} and copy it manually.`);
    }
  }

  return (
    <section className="space-y-3 border bg-card p-5 group-has-[input[name=team]:checked]/access:hidden">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2">
          <KeyRound size={18} className="text-primary" />
          Revoke Code
        </h2>
        {hasCode && (
          <button
            type="button"
            className="text-xs font-medium text-destructive hover:underline"
            disabled={pending}
            onClick={() => update("clear")}
          >
            Clear Code
          </button>
        )}
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Anyone with this code can take down the public listing without signing
        in.
      </p>
      <div role="status" className="empty:hidden">
        {pending ? (
          <p className="text-muted-foreground">
            <LoaderCircle
              aria-hidden
              className="inline motion-safe:animate-spin"
            />{" "}
            Updating revoke code…
          </p>
        ) : code ? (
          <>
            <div className="flex items-center justify-between gap-2 border border-primary/30 bg-accent px-3 py-2">
              <code className="select-all text-xl tracking-widest text-accent-foreground">
                {code}
              </code>
              <Button
                type="button"
                variant="ghost"
                onClick={() => copy("code")}
                disabled={pending}
              >
                {copied === "code" ? <Check /> : <Copy />}
                {copied === "code" ? "Copied" : "Copy"}
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              className="mt-2 h-10 w-full text-sm"
              onClick={() => copy("message")}
            >
              {copied === "message" ? <Check /> : <Copy />}
              {copied === "message" ? "Message Copied" : "Copy Message"}
            </Button>
            {manual && (
              <p className="mt-2 text-sm whitespace-pre-wrap wrap-anywhere select-all">
                {message}
              </p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
              Copy the code or message now. It won’t be shown again after you
              leave or reload.
            </p>
          </>
        ) : hasCode ? (
          <p className="text-sm font-medium">A code is active.</p>
        ) : null}
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        className="h-10 w-full text-sm text-primary"
        disabled={pending}
        onClick={() => update("generate")}
      >
        Generate Revoke Code
      </Button>
      {hasCode && (
        <p className="text-xs leading-relaxed text-muted-foreground">
          Generating a new code immediately replaces the current one.
        </p>
      )}
    </section>
  );
}
