import { platformIcons, type ProjectPlatform } from "@/lib/project-platforms";

export function PlatformLabel({ platform }: { platform: ProjectPlatform }) {
  const Icon = platformIcons[platform];
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon size={14} className="shrink-0" aria-hidden="true" />
      {platform}
    </span>
  );
}
