import type { MetaDescriptor } from "@tanstack/react-router";
import type { Project, Summary } from "./services/projects";
import { displayLabel } from "./utils";
import { builderProfiles } from "./builder-profiles";

export const homeUrl = "https://dubthings.fyi/";
export const directoryUrl = homeUrl + "projects";
export const directoryTitle = "University of Washington Student Projects";
const site = {
  "@type": "WebSite",
  "@id": homeUrl + "#website",
  name: "Dub Things",
  url: homeUrl,
};

export function projectUrl(id: string) {
  return directoryUrl + "/" + encodeURIComponent(id);
}

export function builderUrl(id: string) {
  return homeUrl + "builders/" + encodeURIComponent(id);
}

function pageMetadata(
  url: string,
  title: string,
  description: string,
  imageAlt: string,
  data: Extract<
    MetaDescriptor,
    { "script:ld+json": unknown }
  >["script:ld+json"],
) {
  const fullTitle = title + " · Dub Things";
  const image = url.replace(/\/$/, "") + "/opengraph-image";
  return {
    links: [{ rel: "canonical", href: url }],
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { name: "robots", content: "max-image-preview:large" },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: site.name },
      { property: "og:locale", content: "en_US" },
      { property: "og:image", content: image },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: fullTitle },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: imageAlt },
      { "script:ld+json": { "@context": "https://schema.org", ...data } },
    ],
  };
}

const directory = {
  "@type": "CollectionPage",
  name: "Project Directory",
  url: directoryUrl,
  description:
    "Browse University of Washington student apps and tools. Filter projects by campus, category, or platform and search by project or builder.",
};

export function directoryMetadata() {
  return pageMetadata(
    directoryUrl,
    directory.name,
    directory.description,
    "Dub Things project directory for UW student projects",
    { ...directory, isPartOf: site },
  );
}

export function homeMetadata(featured: Summary[], recent: Summary[]) {
  const description =
    "Discover apps and tools built by University of Washington students in Seattle, Bothell, and Tacoma. Explore featured projects and meet their builders.";
  const lists = [
    { name: "Featured Projects", projects: featured },
    { name: "Recent Projects", projects: recent },
  ]
    .filter(({ projects }) => projects.length)
    .map(({ name, projects }) => ({
      "@type": "ItemList",
      name,
      itemListElement: projects.map((p, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: p.name,
        url: projectUrl(p.id),
      })),
    }));
  return pageMetadata(
    homeUrl,
    directoryTitle,
    description,
    "Dub Things – UW student projects from Seattle, Bothell, and Tacoma",
    {
      ...site,
      description,
      hasPart: directory,
      ...(lists.length && { mainEntity: lists }),
    },
  );
}

export function projectMetadata(p: Project) {
  const url = projectUrl(p.id);
  const campus = p.campus ? "UW " + p.campus : "University of Washington";
  const category = displayLabel(p.category);
  const title = p.name + " · " + category + " At " + campus;
  const description = p.description.trim().replace(/\s+/g, " ");
  const snippet =
    description.length > 160
      ? description.slice(0, 157).replace(/\s+\S*$/, "") + "…"
      : description;
  return pageMetadata(
    url,
    title,
    snippet,
    p.name + " – " + category + " · " + campus,
    {
      "@type": "WebPage",
      name: p.name,
      url,
      description,
      isPartOf: site,
      mainEntity: {
        "@type": "SoftwareApplication",
        "@id": url + "#software",
        name: p.name,
        description,
        url: p.url ?? url,
        mainEntityOfPage: url,
        applicationCategory: category,
        ...(p.platforms.length && { keywords: p.platforms }),
        ...(p.people.length && {
          creator: p.people.map((builder) => {
            const sameAs = builderProfiles(builder).map(({ url }) => url);
            return {
              "@type": "Person",
              name: builder.name,
              url: builderUrl(builder.id),
              ...(sameAs.length && { sameAs }),
            };
          }),
        }),
        ...(p.repos.length && {
          "@reverse": {
            targetProduct: p.repos.map(({ url }) => ({
              "@type": "SoftwareSourceCode",
              codeRepository: url,
            })),
          },
        }),
      },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "All Projects",
            item: directoryUrl,
          },
          { "@type": "ListItem", position: 2, name: p.name, item: url },
        ],
      },
    },
  );
}
