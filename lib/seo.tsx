import type { Metadata } from "next";

export const homeUrl = "https://dubthings.fyi/";
export const directoryUrl = homeUrl + "projects";
export const directoryTitle = "University of Washington Student Projects";
export const directoryDescription =
  "Explore apps and tools built by University of Washington students in Seattle, Bothell, and Tacoma. Find projects by campus, category, or builder.";

export function projectUrl(id: string) {
  return directoryUrl + "/" + encodeURIComponent(id);
}

export function pageMetadata(
  url: string,
  title: string,
  description: string,
): Metadata {
  const social = { title: title + " · Dub Things", description };
  return {
    title: { absolute: social.title },
    description,
    alternates: { canonical: url },
    openGraph: { ...social, url, type: "website", siteName: "Dub Things" },
    twitter: { ...social, card: "summary_large_image" },
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...data,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}
