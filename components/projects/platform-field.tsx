import {
  projectPlatforms,
  type ProjectPlatform,
} from "@/lib/project-platforms";
import { PlatformLabel } from "./project-platform";

export function PlatformField({
  selected = [],
}: {
  selected?: ProjectPlatform[];
}) {
  return (
    <fieldset>
      <legend className="font-medium">Platforms</legend>
      <p className="mt-1 text-sm text-muted-foreground">Choose one or more.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {projectPlatforms.map((platform) => (
          <label
            key={platform}
            className="flex min-h-10 cursor-pointer items-center gap-2 border border-input bg-card px-2.5 text-sm has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="checkbox"
              name="platforms"
              value={platform}
              defaultChecked={selected.includes(platform)}
              className="accent-primary"
            />
            <PlatformLabel platform={platform} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
