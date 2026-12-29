"use client";

import { track } from "@/lib/analytics";
import { SignInButton, useAuth, useClerk } from "@clerk/tanstack-react-start";
import { Link } from "@/components/shared/navigation/link";
import { useHydrated, useLocation } from "@tanstack/react-router";
import { useTheme } from "next-themes";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import {
  CircleUserRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { DrawerClose } from "@/components/ui/drawer/drawer-close";
import { Selection } from "@/components/shared/motion/selection";
import { Github } from "@/components/shared/icons/github";
import { MobileDrawer } from "@/components/shared/mobile-drawer";
import { AccountMenu } from "./account-menu";
import { ExternalLink } from "./external-link";
import { submitProjectUrl } from "@/lib/site";
import "./header.css";

const links = [
  { label: "Home", href: "/" },
  { label: "Projects", href: "/projects" },
  { label: "Builders", href: "/builders" },
  { label: "About", href: "/about" },
];

export function Header({ source }: { source: string }) {
  const hydrated = useHydrated();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [adminId, setAdminId] = useState<string | null>(null);
  const showAdmin = isSignedIn && adminId === userId;

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    fetch("/api/admin-access", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then(setAdminId)
      .catch(() => {
        if (!controller.signal.aborted) setAdminId(null);
      });
    return () => controller.abort();
  }, [userId]);

  const clerk = useClerk();
  const { setTheme, theme } = useTheme();
  const path = useLocation({ select: (location) => location.pathname });
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const submitProject = (
    <Button
      asChild
      className="compact:h-11 compact:flex-1 compact:text-sm min-[741px]:max-[940px]:w-10 min-[741px]:max-[940px]:p-0"
    >
      <Link
        aria-label="Submit Project"
        href={submitProjectUrl}
        prefetch={isSignedIn ? "intent" : false}
        onClick={(event) => {
          if (path === "/" || path === "/projects") {
            void track("submit_project_click", {
              source: path === "/" ? "home" : "directory",
            });
          }
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
            return;
          if (isLoaded && !isSignedIn) {
            event.preventDefault();
            clerk.openSignIn({
              forceRedirectUrl: submitProjectUrl,
              signUpForceRedirectUrl: submitProjectUrl,
            });
          }
        }}
      >
        <Plus strokeWidth={2.5} />
        <span className="min-[741px]:max-[940px]:sr-only">Submit Project</span>
      </Link>
    </Button>
  );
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
      <div className="page-width flex h-(--nav-height) items-center gap-5 compact:grid compact:grid-cols-[1fr_auto_1fr] compact:gap-0 lg:grid lg:grid-cols-[var(--sidebar-width)_1fr_auto] lg:gap-(--catalog-gap)">
        <Link
          href="/"
          aria-label="Dub Things Home"
          className="flex shrink-0 items-center gap-2 text-[21px] font-bold tracking-[-0.055em] compact:-ml-2 compact:size-11 compact:justify-center lg:justify-self-start"
        >
          <img
            className="compact:w-[30px]"
            src="/icon.svg"
            width={34}
            height={31}
            alt=""
          />
          <span className="compact:sr-only">Dub Things</span>
        </Link>
        <motion.nav
          layout
          layoutRoot
          className="isolate flex h-full items-stretch gap-4 compact:gap-[clamp(0.875rem,5vw,1.5rem)] lg:gap-7"
        >
          {links.map(({ label, href }) => (
            <Link
              key={href}
              className="transition-link relative flex compact:first:hidden items-center border-y-2 border-transparent text-[13px] font-medium text-muted-foreground hover:text-foreground aria-[current=page]:text-primary public-page:not-aria-[current=page]:text-foreground"
              href={href}
              aria-current={active(href) ? "page" : undefined}
            >
              {label}
              {active(href) && <Selection group="nav" />}
            </Link>
          ))}
        </motion.nav>
        <div className="ml-auto flex items-center gap-2 compact:hidden">
          <ExternalLink
            href={source}
            aria-label="GitHub Repository"
            className="repository-link hidden size-8 place-items-center text-muted-foreground hover:text-foreground public-page:text-foreground min-[900px]:grid"
          >
            <Github size={18} />
          </ExternalLink>
          {themeButton}
          {submitProject}
          {showAdmin && (
            <Button asChild variant="outline">
              <Link href="/admin">Admin</Link>
            </Button>
          )}
          {isSignedIn ? (
            <AccountMenu />
          ) : (
            <SignInButton mode="modal">
              <Button variant="outline" disabled={!hydrated || !isLoaded}>
                Sign In
              </Button>
            </SignInButton>
          )}
        </div>
        <MobileDrawer
          title="Menu"
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="-mr-2 size-11 justify-self-end min-[741px]:hidden"
              aria-label="Open Menu"
            >
              <Menu className="size-5" />
            </Button>
          }
        >
          <div className="flex flex-col overflow-y-auto px-4 pb-4">
            <div className="mb-2 flex items-center gap-3 border-b pb-4">
              <DrawerClose asChild>{submitProject}</DrawerClose>
              {!isSignedIn && (
                <SignInButton mode="modal">
                  <DrawerClose asChild>
                    <Button
                      variant="outline"
                      disabled={!hydrated || !isLoaded}
                      className="h-11 flex-1 text-sm"
                    >
                      Sign In
                    </Button>
                  </DrawerClose>
                </SignInButton>
              )}
            </div>
            {isSignedIn && (
              <DrawerClose asChild>
                <Link
                  href="/dashboard"
                  className="flex h-11 items-center gap-3 px-3 text-sm font-medium"
                >
                  <LayoutDashboard size={16} /> My Dashboard
                </Link>
              </DrawerClose>
            )}
            {showAdmin && (
              <DrawerClose asChild>
                <Link
                  href="/admin"
                  className="flex h-11 items-center gap-3 px-3 text-sm font-medium"
                >
                  <ShieldCheck size={16} /> Admin
                </Link>
              </DrawerClose>
            )}
            {isSignedIn && (
              <DrawerClose asChild>
                <Button
                  variant="ghost"
                  className="h-11 justify-start gap-3 text-sm"
                  onClick={() => clerk.openUserProfile()}
                >
                  <CircleUserRound /> Manage Account
                </Button>
              </DrawerClose>
            )}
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
            {isSignedIn && (
              <DrawerClose asChild>
                <Button
                  variant="ghost"
                  className="h-11 justify-start gap-3 text-sm"
                  onClick={() => clerk.signOut()}
                >
                  <LogOut /> Sign Out
                </Button>
              </DrawerClose>
            )}
          </div>
        </MobileDrawer>
      </div>
    </header>
  );
}
