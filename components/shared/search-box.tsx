import type { ComponentProps } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchBox({
  variant,
  children,
  className,
  ...input
}: ComponentProps<"input"> & { variant: "projects" | "builders" | "admin" }) {
  const Wrapper = variant === "admin" ? "label" : "div";
  return (
    <Wrapper
      className={cn(
        "search-box flex items-center border text-muted-foreground focus-within:border-primary focus-within:outline focus-within:outline-search-outline",
        variant === "projects"
          ? "frosted-glass relative h-(--control-height) min-w-0 flex-1 gap-2 px-2.5"
          : "w-[min(480px,46%)] gap-2.5 px-3 max-lg:w-1/2 compact:w-full",
        variant === "builders" && "frosted-glass my-6 h-[42px]",
        variant === "admin" && "h-8 min-w-48 flex-1 bg-card",
      )}
    >
      <Search size={{ projects: 15, builders: 18, admin: 17 }[variant]} />
      <input
        {...input}
        className={cn(
          "min-w-0 flex-1 text-foreground outline-none placeholder:text-muted-foreground compact:text-[16px] compact:placeholder:text-[13px]",
          variant === "projects" ? "text-[13px]" : "text-[14px]",
          className,
        )}
      />
      {children}
    </Wrapper>
  );
}
