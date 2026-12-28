"use client";

import { useLinkStatus } from "next/link";
import { NavigationSpinner } from "./navigation-spinner";

export function LinkFeedback() {
  const { pending } = useLinkStatus();
  return pending ? <NavigationSpinner /> : null;
}
