"use client";

import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  CalendarDays,
  ContactRound,
  Grid2X2,
  Info,
  Menu,
  Moon,
  Plus,
  Sun,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { DrawerClose } from "@/components/ui/drawer/drawer-close";
import { Selection } from "@/components/shared/motion/selection";
import { Github } from "@/components/shared/icons/github";
import { MobileDrawer } from "@/components/shared/mobile-drawer";
import { ExternalLink } from "./external-link";
import "./header.css";

const navLink =
  "relative flex items-center border-y-2 border-transparent text-[13px] font-medium text-muted-foreground transition-link hover:text-foreground aria-[current=page]:text-primary";

const links = [
  { label: "Projects", href: "/", icon: Grid2X2 },
  { label: "Builders", href: "/builders", icon: Users },
  { label: "Clubs", href: "/clubs", icon: ContactRound },
  { label: "Events", href: "/events", icon: CalendarDays },
  { label: "About", href: "/about", icon: Info },
];

export function Header({ source }: { source: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { setTheme, theme } = useTheme();
  const path = usePathname();
  const active = (href: string) =>
    href === "/"
      ? path === "/" || path.startsWith("/projects/")
      : path.startsWith(href);
  const themeButton = (
    <Button
      variant="ghost"
      className="h-11 justify-start gap-3 text-sm min-[741px]:size-8 min-[741px]:justify-center min-[741px]:p-0"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      <span className="theme-icon grid" aria-hidden>
        <Sun />
        <Moon />
      </span>
      <span className="min-[741px]:sr-only">
        <span className="dark:hidden">Switch To Dark Mode</span>
        <span className="hidden dark:block">Switch To Light Mode</span>
      </span>
    </Button>
  );
  return (
    <header className="sticky top-0 z-30 border-b">
      <div className="page-width flex h-(--nav-height) items-center gap-5 compact:gap-1 lg:grid lg:grid-cols-[var(--sidebar-width)_1fr_auto] lg:gap-(--catalog-gap)">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 text-[21px] font-bold tracking-[-0.055em] compact:gap-1 compact:text-[19px] lg:justify-self-start"
        >
          <Image
            className="compact:w-[30px]"
            src="/icon.svg"
            width={34}
            height={31}
            alt=""
          />
          dub-things
        </Link>
        <nav className="isolate hidden h-full items-stretch gap-4 min-[741px]:flex lg:gap-7">
          {links.map(({ label, href }) => (
            <Link
              key={href}
              className={`${navLink} public-page:not-aria-[current=page]:text-foreground`}
              href={href}
              aria-current={active(href) ? "page" : undefined}
            >
              {label}
              {active(href) && <Selection group="nav" />}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 compact:gap-[5px]">
          <ExternalLink
            href={source}
            aria-label="GitHub Repository"
            className="repository-link hidden size-8 place-items-center text-muted-foreground hover:text-foreground public-page:text-foreground min-[900px]:grid"
          >
            <Github size={18} />
          </ExternalLink>
          <div className="hidden min-[741px]:flex">{themeButton}</div>
          <Button
            asChild
            className="max-[741px]:h-10 max-[460px]:w-10 max-[460px]:p-0 min-[741px]:max-[940px]:w-10 min-[741px]:max-[940px]:p-0"
          >
            <ExternalLink
              aria-label="Submit Project"
              href={source + "/issues/new?template=project.yml"}
            >
              <Plus strokeWidth={2.5} />
              <span className="max-[460px]:sr-only min-[741px]:max-[940px]:sr-only">
                Submit Project
              </span>
            </ExternalLink>
          </Button>
          {isSignedIn ? (
            <UserButton />
          ) : (
            <SignInButton mode="modal">
              <Button
                variant="outline"
                disabled={!isLoaded}
                className="max-[741px]:h-10"
              >
                Sign In
              </Button>
            </SignInButton>
          )}
          <MobileDrawer
            title="Menu"
            trigger={
              <Button
                variant="ghost"
                size="icon"
                className="size-10 min-[741px]:hidden"
                aria-label="Open Menu"
              >
                <Menu className="size-5" />
              </Button>
            }
          >
            <div className="flex flex-col overflow-y-auto px-4 pb-4">
              <nav className="isolate mb-2 border-b pb-2">
                {links.map(({ label, href, icon: Icon }) => (
                  <DrawerClose key={href} asChild>
                    <Link
                      href={href}
                      aria-current={active(href) ? "page" : undefined}
                      className={`${navLink} h-11 gap-3 px-3 leading-[calc(20/14)] aria-[current=page]:bg-accent`}
                    >
                      <Icon size={16} />
                      {label}
                    </Link>
                  </DrawerClose>
                ))}
              </nav>
              {themeButton}
              <DrawerClose asChild>
                <ExternalLink
                  href={source}
                  className="flex h-11 shrink-0 items-center gap-3 px-3 text-sm font-medium"
                >
                  <Github />
                  GitHub Repository
                </ExternalLink>
              </DrawerClose>
            </div>
          </MobileDrawer>
        </div>
      </div>
    </header>
  );
}
