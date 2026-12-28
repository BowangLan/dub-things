import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function displayLabel(value: string) {
  return value.replace(
    /\b[a-z]+\b/g,
    (word) => word[0].toUpperCase() + word.slice(1),
  );
}

export function displayUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const { host, pathname } = new URL(trimmed);
    const path = pathname.replace(/\/+$/, "");
    return host + path;
  } catch {
    return trimmed
      .replace(/^https?:\/\//i, "")
      .replace(/[?#].*$/, "")
      .replace(/\/+$/, "");
  }
}
