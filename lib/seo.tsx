export const homeUrl = "https://dubthings.fyi/";
export const directoryUrl = homeUrl + "projects";
export const directoryTitle = "University of Washington Student Projects";
export const directoryDescription =
  "Explore apps and tools built by University of Washington students in Seattle, Bothell, and Tacoma. Find projects by campus, category, or builder.";

export function projectUrl(id: string) {
  return directoryUrl + "/" + encodeURIComponent(id);
}

export function pageMetadata(url: string, title: string, description: string) {
  const fullTitle = title + " · Dub Things";
  const image = url.replace(/\/$/, "") + "/opengraph-image";
  return {
    links: [{ rel: "canonical", href: url }],
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Dub Things" },
      { property: "og:image", content: image },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: fullTitle },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ],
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
