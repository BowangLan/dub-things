"use client";

import { useState } from "react";
import { Select } from "@/components/ui/select/select";
import { SelectContent } from "@/components/ui/select/select-content";
import { SelectItem } from "@/components/ui/select/select-item";
import { SelectTrigger } from "@/components/ui/select/select-trigger";
import { SelectValue } from "@/components/ui/select/select-value";
import { displayLabel } from "@/lib/utils";
import "./public-backdrop.css";
import { CherryPetals } from "./cherry-petals";
import {
  SeattleSky,
  skyModes,
  type SkyMode,
  useSeattleSky,
} from "./seattle-sky";

export function PublicBackdrop() {
  const [mode, setMode] = useState<SkyMode>("auto");
  const sky = useSeattleSky(mode);
  return (
    <>
      <div
        className="public-backdrop pointer-events-none fixed inset-0 -z-1 overflow-hidden print:hidden"
        aria-hidden="true"
      >
        <SeattleSky {...sky} />
        <CherryPetals />
      </div>
      {process.env.NODE_ENV === "development" && sky.phase && (
        <Select
          value={mode}
          onValueChange={(value) => setMode(value as SkyMode)}
        >
          <SelectTrigger
            size="sm"
            aria-label="Sky Mode"
            className="fixed bottom-4 left-4 z-40 bg-card/90 shadow-sm backdrop-blur-sm hover:bg-muted dark:bg-card/90 dark:hover:bg-muted print:hidden"
          >
            <span className="text-muted-foreground">Sky</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" side="top" align="start">
            {skyModes.map((phase) => (
              <SelectItem key={phase} value={phase}>
                {displayLabel(phase)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </>
  );
}
