import { motion, useReducedMotion } from "motion/react";

export function Selection({ group }: { group: "nav" | "category" | "view" }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className={`pointer-events-none absolute -z-1 [:focus-visible>&]:transform-none! ${
        group === "nav"
          ? "inset-x-0 -bottom-0.5 h-0.5 bg-current"
          : "selection-fill inset-0 bg-accent"
      }`}
      layoutId={reduce ? undefined : group}
      transition={{ duration: 0.2, ease: [0.77, 0, 0.175, 1] }}
    />
  );
}
