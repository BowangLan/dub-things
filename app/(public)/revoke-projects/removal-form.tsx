"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/controls/button";
import { Input } from "@/components/ui/controls/input";
import { Textarea } from "@/components/ui/controls/textarea";

type Result = { success?: boolean; error?: string };

export function RemovalForm({
  requesting,
  submitAction,
}: {
  requesting: boolean;
  submitAction: (form: FormData) => Promise<Result>;
}) {
  const [state, action, pending] = useActionState<
    Result & { fields?: FormData },
    FormData
  >(async (_, form) => {
    const result = await submitAction(form);
    return result.error && requesting ? { ...result, fields: form } : result;
  }, {});
  if (state.success)
    return (
      <p role="status">
        Your request is in review. If approved, an admin will send a revoke code
        to your contact email. The project stays listed until you use the code.
      </p>
    );

  const inputClass = "mt-1.5 h-11 text-base md:text-sm";
  return (
    <form action={action} className="space-y-5 text-sm leading-relaxed">
      {requesting ? (
        <>
          <p>
            Want this project removed from Dub Things? Share how we can reach
            you below. Our team will review your request and email you a revoke
            code once it’s approved. You can then use that code to take the
            listing down.
          </p>
          <label className="block font-medium">
            Name
            <Input
              className={inputClass}
              name="name"
              autoComplete="name"
              defaultValue={String(state.fields?.get("name") ?? "")}
              maxLength={120}
              required
            />
          </label>
          <label className="block font-medium">
            Contact Email
            <Input
              className={inputClass}
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={String(state.fields?.get("email") ?? "")}
              maxLength={254}
              required
            />
          </label>
          <label className="block font-medium">
            Additional Information (Optional)
            <Textarea
              className="mt-1.5 min-h-28 text-base md:text-sm"
              name="additional_info"
              defaultValue={String(state.fields?.get("additional_info") ?? "")}
              maxLength={2000}
              placeholder="Anything you can provide to verify your identity or ownership, or anything else you’d like us to know."
            />
          </label>
        </>
      ) : (
        <>
          <p>
            Enter the code you received from an admin. This will immediately
            hide the project from the public directory.
          </p>
          <label className="block font-medium">
            Revoke Code
            <Input
              className={inputClass}
              name="code"
              type="password"
              autoComplete="off"
              maxLength={256}
              required
            />
          </label>
        </>
      )}
      {state.error && (
        <p role="alert" className="text-destructive">
          {state.error}
        </p>
      )}
      <Button
        className="h-11 px-5 text-sm"
        type="submit"
        variant={requesting ? "default" : "destructive"}
        disabled={pending}
        aria-busy={pending}
      >
        {requesting
          ? pending
            ? "Submitting…"
            : "Submit Request"
          : pending
            ? "Taking Down…"
            : "Take Down Project"}
      </Button>
    </form>
  );
}
