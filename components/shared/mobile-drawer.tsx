import type { ReactElement, ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/controls/button";
import { Drawer } from "@/components/ui/drawer/drawer";
import { DrawerClose } from "@/components/ui/drawer/drawer-close";
import { DrawerContent } from "@/components/ui/drawer/drawer-content";
import { DrawerHeader } from "@/components/ui/drawer/drawer-header";
import { DrawerTitle } from "@/components/ui/drawer/drawer-title";
import { DrawerTrigger } from "@/components/ui/drawer/drawer-trigger";

export function MobileDrawer({
  trigger,
  title,
  children,
}: {
  trigger: ReactElement;
  title: string;
  children: ReactNode;
}) {
  return (
    <Drawer autoFocus>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent
        aria-describedby={undefined}
        className="pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex min-h-0 w-full max-w-lg flex-col">
          <DrawerHeader className="shrink-0 flex-row items-center justify-between py-2">
            <DrawerTitle className="text-lg font-semibold">{title}</DrawerTitle>
            <DrawerClose asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-10"
                aria-label="Close"
              >
                <X />
              </Button>
            </DrawerClose>
          </DrawerHeader>
          {children}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
