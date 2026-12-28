import type { Summary } from "@/lib/services/projects";

export function newestFirst(a: Summary, b: Summary) {
  return b.date_shown.localeCompare(a.date_shown);
}

export function mostStarsFirst(a: Summary, b: Summary) {
  return b.stars - a.stars;
}

export function lastCommitFirst(a: Summary, b: Summary) {
  if (!a.latestCommit) return b.latestCommit ? 1 : 0;
  if (!b.latestCommit) return -1;
  return b.latestCommit.timestamp - a.latestCommit.timestamp;
}
