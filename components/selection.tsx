import { motion, useReducedMotion } from "motion/react";

export function Selection({ group }: { group: "nav" | "category" | "view" }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className="selection"
      layoutId={reduce ? undefined : group}
      transition={{ duration: 0.2, ease: [0.77, 0, 0.175, 1] }}
    />
  );
}
