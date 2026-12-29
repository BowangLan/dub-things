"use client";

import { useEffect, useRef } from "react";

export function useProjectSearch() {
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function focus(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        document.activeElement === document.body
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    }
    document.addEventListener("keydown", focus);
    const input = search.current;
    input?.setAttribute("aria-keyshortcuts", "/");
    return () => {
      document.removeEventListener("keydown", focus);
      input?.removeAttribute("aria-keyshortcuts");
    };
  }, []);
  return search;
}
