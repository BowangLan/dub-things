"use client";

import { LoaderCircle } from "lucide-react";
import { createPortal } from "react-dom";

// Keep feedback visible outside stretched links, scroll containers and sticky toolbars.
export function NavigationSpinner() {
  return createPortal(
    <div
      role="status"
      className="pointer-events-none fixed top-[calc(var(--nav-height)+0.75rem)] left-1/2 z-50 -translate-x-1/2 rounded-full border bg-card p-2 text-primary shadow-md"
    >
      <LoaderCircle
        aria-hidden
        size={20}
        className="motion-safe:animate-spin"
      />
      <span className="sr-only">Loading…</span>
    </div>,
    document.body,
  );
}
