"use client";

import { animate } from "motion/mini";
import { usePathname, useSearchParams } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

export function PageEntrance() {
  const path = usePathname();
  const params = useSearchParams();
  const person = path === "/builders" ? params.get("person") : null;
  const page = person ? path + "?person=" + person : path;
  const previous = useRef(page);

  useLayoutEffect(() => {
    if (previous.current === page) return;
    previous.current = page;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const entrance = animate(
      "main",
      {
        opacity: [0, 1],
        ...(!reduce && { transform: ["translateY(6px)", "none"] }),
      },
      { duration: 0.2, ease: [0.23, 1, 0.32, 1] },
    );
    return () => entrance.cancel();
  }, [page]);

  return null;
}
