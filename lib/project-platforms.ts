import {
  BookOpen,
  FileText,
  Globe,
  Mail,
  MessagesSquare,
  Monitor,
  Plug,
  Puzzle,
  Workflow,
  Smartphone,
  Terminal,
} from "lucide-react";

export const platformIcons = {
  Web: Globe,
  Mobile: Smartphone,
  "Browser Extension": Puzzle,
  Desktop: Monitor,
  "Command Line": Terminal,
  "MCP Clients": Plug,
  "Apple Shortcuts": Workflow,
  Messaging: MessagesSquare,
  Email: Mail,
  Obsidian: BookOpen,
  "LaTeX Editors": FileText,
};

export type ProjectPlatform = keyof typeof platformIcons;
export const projectPlatforms = Object.keys(platformIcons) as ProjectPlatform[];
