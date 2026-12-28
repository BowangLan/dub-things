import {
  ArrowDownAZ,
  Clock,
  GitCommitHorizontal,
  Sparkles,
  Star,
} from "lucide-react";
import { projectCampuses } from "@/lib/project-campuses";

export const allCampuses = "All Campuses";
export const campuses = [allCampuses, ...projectCampuses] as const;
export const allFormats = "All formats";
export const sortIcons = {
  Featured: Sparkles,
  Newest: Clock,
  "Recently updated": GitCommitHorizontal,
  "Name A–Z": ArrowDownAZ,
  "Most stars": Star,
};
export const sorts = Object.keys(sortIcons);
