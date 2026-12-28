"use client";

import { LoaderCircle } from "lucide-react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/controls/button";

export function RevokeButton() {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="destructive"
      disabled={pending}
      aria-busy={pending}
    >
      {pending && (
        <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
      )}
      Take Down Project
    </Button>
  );
}
