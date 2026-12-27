"use client";
import { SignInButton, UserButton, useAuth } from "@clerk/nextjs";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Github } from "./github";

export function Header({ source }: { source: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const path = usePathname();
  return (
    <header className="border-b bg-white">
      <div className="wrap flex h-[72px] items-center gap-5 lg:gap-10">
        <Link href="/" className="logo flex items-center gap-2">
          <Image src="/icon.svg" width={40} height={36} alt="" />
          dub-things
        </Link>
        <nav className="flex h-full items-stretch gap-4 lg:gap-7">
          {[
            ["Projects", "/"],
            ["Builders", "/builders"],
            ["About", "/about"],
          ].map(([label, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={
                (
                  href === "/"
                    ? path === "/" || path.startsWith("/projects/")
                    : path.startsWith(href)
                )
                  ? "page"
                  : undefined
              }
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-5">
          <a
            href={source}
            aria-label="GitHub repository"
            className="hidden min-[900px]:block hover:text-primary"
          >
            <Github size={22} />
          </a>
          <Button asChild className="rounded-lg px-4 font-semibold">
            <a
              aria-label="Submit project"
              href={source + "/issues/new?template=project.yml"}
            >
              <Plus strokeWidth={2.5} />
              <span className="max-[510px]:sr-only">Submit project</span>
            </a>
          </Button>
          {isSignedIn ? (
            <UserButton />
          ) : (
            <SignInButton mode="modal">
              <Button variant="outline" disabled={!isLoaded}>
                Sign in
              </Button>
            </SignInButton>
          )}
        </div>
      </div>
    </header>
  );
}
