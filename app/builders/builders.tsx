"use client";
import Link from "next/link";
import { useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
export function Builders({
  people,
}: {
  people: { id: string; name: string }[];
}) {
  const [q, setQ] = useState("");
  const matches = people.filter((b) =>
    b.name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <div className="wrap py-12 min-h-screen">
      <h1>Builders</h1>
      <div className="searchbox my-6">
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
          <Link
            className="builder-link flex items-center justify-between gap-2 border bg-card p-4 text-sm font-medium wrap-anywhere hover:border-primary hover:text-primary"
            key={b.id}
            href={"/builders?person=" + b.id}
          >
            {b.name}
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </div>
    </div>
  );
}
