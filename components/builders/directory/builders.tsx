"use client";
import { useState } from "react";
import { SearchBox } from "@/components/shared/search-box";
import { BuilderLink } from "@/components/builders/links/builder-link";
import type { Builder } from "@/lib/builder-profiles";

export function Builders({ people }: { people: Builder[] }) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase().replace(/^@/, "");
  const matches = people.filter(
    (builder) =>
      builder.name.toLowerCase().includes(query) ||
      [builder.github_profile_url, builder.linkedin_url].some((url) =>
        url?.split("/").filter(Boolean).at(-1)?.toLowerCase().includes(query),
      ),
  );
  return (
    <div className="page-width min-h-screen py-12">
      <h1>Builders</h1>
      <SearchBox
        variant="builders"
        placeholder="Search by name or handle"
        aria-label="Search Builders"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
        {matches.length} {matches.length === 1 ? "builder" : "builders"}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {matches.map((b) => (
          <BuilderLink key={b.id} builder={b} />
        ))}
      </div>
    </div>
  );
}
