"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { BuilderLink } from "@/components/builders/links/builder-link";

export function Builders({
  people,
}: {
  people: { id: string; name: string }[];
}) {
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const matches = people.filter((b) => b.name.toLowerCase().includes(query));
  return (
    <div className="wrap py-12 min-h-screen">
      <h1>Builders</h1>
      <div className="searchbox glass-surface my-6">
        <Search size={18} />
        <input
          placeholder="Search by name or handle"
          aria-label="Search Builders"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
        {matches.length} {matches.length === 1 ? "builder" : "builders"}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {matches.map((b) => (
          <BuilderLink key={b.id} id={b.id} name={b.name} />
        ))}
      </div>
    </div>
  );
}
