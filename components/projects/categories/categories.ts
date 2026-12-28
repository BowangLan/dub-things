import { projectCategories } from "@/lib/project-categories";
import {
  BookOpen,
  GraduationCap,
  Home,
  Users,
  Map,
  BriefcaseBusiness,
  Utensils,
  ShoppingBag,
  Trees,
  School,
  LibraryBig,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";

export const categories = ["All projects", ...projectCategories] as const;
export type CategoryFilterName = (typeof categories)[number];

type CategoryStyle = readonly [
  icon: LucideIcon,
  color: `#${string}`,
  background: `#${string}`,
];

export const categoryStyles = {
  "All projects": [LayoutGrid, "#6741c3", "#efe9ff"],
  "Campus life": [Trees, "#177454", "#dff7ea"],
  "Campus services": [School, "#16638f", "#ddf2ff"],
  "Careers & research": [BriefcaseBusiness, "#795417", "#fff2cd"],
  "Courses & registration": [LibraryBig, "#6942bf", "#f0eaff"],
  "Degree planning": [GraduationCap, "#315db8", "#e7efff"],
  "Food & dining": [Utensils, "#b34445", "#ffe7e8"],
  Housing: [Home, "#a54a18", "#ffecdb"],
  "Maps & transport": [Map, "#087879", "#dcf6f4"],
  Marketplaces: [ShoppingBag, "#984478", "#fce6f4"],
  "Social & clubs": [Users, "#ae3b69", "#ffe7f2"],
  "Study & coursework": [BookOpen, "#775019", "#fff3cc"],
} as const satisfies Record<CategoryFilterName, CategoryStyle>;
