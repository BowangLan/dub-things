"use client";

import { useState } from "react";
import { Input } from "@/components/ui/controls/input";

export function ProfileField({
  label,
  name,
  initial,
}: {
  label: string;
  name: string;
  initial?: string | null;
}) {
  const [value, setValue] = useState(initial ?? "");
  return (
    <label className="block min-w-0 font-medium">
      {label}
      <Input
        type="url"
        autoComplete="off"
        className="mt-1.5 font-normal"
        name={value.trim() === (initial ?? "") ? undefined : name}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
    </label>
  );
}
