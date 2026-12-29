"use client";

import { track } from "@/lib/analytics";
import { ArrowRight, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { SearchForm } from "@/components/shared/navigation/search-form";
import { useProjectSearch } from "@/components/projects/directory/use-project-search";

export function HomeSearch() {
  const search = useProjectSearch();
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  return (
    <SearchForm
      action="/projects"
      onSearch={() => void track("project_search", { source: "home" })}
      className="search-box group frosted-glass flex h-11 w-full min-w-0 items-center gap-3 border pl-3.5 text-muted-foreground focus-within:border-primary focus-within:outline focus-within:outline-search-outline motion-safe:transition-colors max-lg:mt-2 lg:col-start-2 lg:row-start-1"
    >
      <motion.span
        className="group-focus-within:text-primary motion-safe:transition-colors"
        animate={{ scale: focused && !reduceMotion ? 1.12 : 1 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
      >
        <Search size={19} />
      </motion.span>
      <input
        ref={search}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.nativeEvent.isComposing) {
            event.currentTarget.blur();
          }
        }}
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
        <motion.span
          initial={false}
          animate={{ x: focused && !reduceMotion ? [-5, 0] : 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
        >
          <ArrowRight size={19} />
        </motion.span>
      </button>
    </SearchForm>
  );
}
