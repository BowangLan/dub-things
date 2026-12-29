"use client";

import { useClerk, useUser } from "@clerk/tanstack-react-start";
import { CircleUserRound, LayoutDashboard, LogOut } from "lucide-react";
import { Link } from "@/components/shared/navigation/link";
import { Avatar, DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/controls/button";

const item =
  "flex min-h-10 cursor-pointer items-center gap-3 px-3 text-sm font-medium outline-none select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground";

export function AccountMenu() {
  const { user } = useUser();
  const clerk = useClerk();
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = user?.fullName || user?.username;

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Open Account Menu"
          className="rounded-full ring-1 ring-foreground/15 hover:ring-primary focus-visible:ring-2 aria-expanded:ring-2 aria-expanded:ring-primary"
        >
          <Avatar.Root className="grid size-full place-items-center overflow-hidden rounded-full bg-accent text-accent-foreground">
            <Avatar.Image
              src={user?.imageUrl}
              alt=""
              className="size-full object-cover"
            />
            <Avatar.Fallback>
              {(name || email)?.[0]?.toUpperCase() || <CircleUserRound />}
            </Avatar.Fallback>
          </Avatar.Root>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="z-50 w-64 origin-(--radix-dropdown-menu-content-transform-origin) border bg-popover p-1 text-popover-foreground shadow-md motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 animation-duration-150 ease-(--ease-out)"
        >
          <DropdownMenu.Label className="space-y-1 px-3 py-2.5">
            <div className="truncate text-sm font-semibold">
              {name || email || "My Account"}
            </div>
            {name && email && (
              <div className="truncate text-xs text-muted-foreground">
                {email}
              </div>
            )}
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item asChild className={item}>
            <Link href="/dashboard">
              <LayoutDashboard size={16} /> My Dashboard
            </Link>
          </DropdownMenu.Item>
          <DropdownMenu.Item
            className={item}
            onSelect={() => clerk.openUserProfile()}
          >
            <CircleUserRound size={16} /> Manage Account
          </DropdownMenu.Item>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <DropdownMenu.Item className={item} onSelect={() => clerk.signOut()}>
            <LogOut size={16} /> Sign Out
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
