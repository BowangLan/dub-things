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
