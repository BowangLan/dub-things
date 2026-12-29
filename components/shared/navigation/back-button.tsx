"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "@tanstack/react-router";

export function BackButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => router.history.back()}
      className="mb-3 inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-primary hover:underline sm:mb-7 sm:min-h-0"
    >
      <ArrowLeft size={16} /> Back
    </button>
  );
}
