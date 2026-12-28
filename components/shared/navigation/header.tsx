"use client";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Plus, Sun } from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { Selection } from "@/components/shared/motion/selection";
import { Github } from "@/components/shared/icons/github";

export function Header({ source }: { source: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { setTheme, theme } = useTheme();
  const path = usePathname();
  return (
    <header className="border-b bg-background/45">
      <div className="wrap flex h-16 items-center gap-5 lg:gap-10">
        <Link href="/" className="logo flex items-center gap-2">
          <Image src="/icon.svg" width={34} height={31} alt="" />
          dub-things
        </Link>
        <nav className="flex h-full items-stretch gap-4 lg:gap-7">
          {[
            ["Projects", "/"],
            ["Builders", "/builders"],
            ["About", "/about"],
          ].map(([label, href]) => {
            const active =
              href === "/"
                ? path === "/" || path.startsWith("/projects/")
                : path.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
              >
                {label}
                {active && <Selection group="nav" />}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ExternalLink
            href={source}
            aria-label="GitHub Repository"
            className="hidden min-[900px]:grid size-8 place-items-center text-muted-foreground hover:text-foreground"
          >
            <Github size={18} />
          </ExternalLink>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <span className="theme-icon" aria-hidden>
              <Sun />
              <Moon />
            </span>
            <span className="sr-only dark:hidden">Switch To Dark Mode</span>
            <span className="sr-only hidden dark:block">
              Switch To Light Mode
            </span>
          </Button>
          <Button asChild>
            <ExternalLink
              aria-label="Submit Project"
              href={source + "/issues/new?template=project.yml"}
            >
              <Plus strokeWidth={2.5} />
              <span className="max-[540px]:sr-only">Submit Project</span>
            </ExternalLink>
          </Button>
          {isSignedIn ? (
            <UserButton />
          ) : (
            <SignInButton mode="modal">
              <Button variant="outline" disabled={!isLoaded}>
                Sign In
              </Button>
            </SignInButton>
          )}
        </div>
      </div>
    </header>
  );
}
