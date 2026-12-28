"use client";

import { ArrowRight, Search } from "lucide-react";
import { SearchForm } from "@/components/shared/navigation/search-form";
import { useProjectSearch } from "@/components/projects/directory/use-project-search";

export function HomeSearch() {
  const search = useProjectSearch();
  return (
    <SearchForm
      action="/projects"
      className="search-box group frosted-glass flex h-11 w-full min-w-0 items-center gap-3 border pl-3.5 text-muted-foreground focus-within:border-primary focus-within:outline focus-within:outline-search-outline max-lg:max-w-[480px]"
    >
      <Search size={19} />
      <input
        ref={search}
        name="q"
        aria-label="Search Projects"
        placeholder="Search projects or builders…"
        enterKeyHint="search"
        aria-keyshortcuts="/"
        className="peer min-w-0 flex-1 text-sm text-foreground outline-none placeholder:text-muted-foreground compact:text-base compact:placeholder:text-sm max-[360px]:placeholder:text-xs"
      />
      <kbd
        aria-hidden
        className="mr-3 hidden border border-foreground/20 px-2 font-sans text-sm pointer-fine:peer-placeholder-shown:group-not-focus-within:block"
      >
        /
      </kbd>
      <button
        className="grid h-full w-12 shrink-0 place-items-center bg-primary text-primary-foreground hover:bg-primary/85 pointer-fine:peer-placeholder-shown:group-not-focus-within:hidden"
        aria-label="Search Projects"
      >
        <ArrowRight size={19} />
      </button>
    </SearchForm>
  );
}
