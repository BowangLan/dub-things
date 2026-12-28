import { LoaderCircle } from "lucide-react";

export function PageSpinner() {
  return (
    <div
      role="status"
      className="flex min-h-[80vh] justify-center pt-20 text-primary"
    >
      <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
