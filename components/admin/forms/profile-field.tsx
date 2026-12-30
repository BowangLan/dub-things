"use client";

import { useState } from "react";
import { socialProfiles } from "@/lib/profile-urls";
import { Input } from "@/components/ui/controls/input";

export function ProfileField({
  label,
  field,
  index,
  initial,
}: {
  label: string;
  field: keyof typeof socialProfiles | "website_url";
  index: number;
  initial?: string | null;
}) {
  const format = field === "website_url" ? null : socialProfiles[field];
  const [value, setValue] = useState(initial ?? "");
  return (
    <label className="block min-w-0 font-medium">
      {label}
      <Input
        type="url"
        autoComplete="off"
        placeholder={format?.example}
        className="mt-1.5 font-normal"
        name={
          value.trim() === (initial ?? "") ? undefined : `${field}.${index}`
        }
        value={value}
        onChange={({ currentTarget }) => {
          const next = currentTarget.value;
          currentTarget.setCustomValidity(
            next && format && !format.valid(next) ? format.message : "",
          );
          setValue(next);
        }}
      />
    </label>
  );
}
