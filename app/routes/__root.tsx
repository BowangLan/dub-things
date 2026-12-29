import { TouchFeedback } from "@/components/shared/touch-feedback";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { ClerkProvider } from "@clerk/tanstack-react-start";

import { ThemeProvider } from "next-themes";
import "../styles.css";
import { Header } from "@/components/shared/navigation/header";
import { source } from "@/lib/site";
export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Dub Things — UW Student Projects" },
      {
        name: "description",
        content:
          "Explore software built by University of Washington students across Seattle, Bothell and Tacoma.",
      },
    ],
    links: [{ rel: "icon", href: "/icon.svg" }],
  }),
  shellComponent: Layout,
  notFoundComponent: () => (
    <main className="page-width py-16">
      <meta name="robots" content="noindex" />
      <h1>Page Not Found</h1>
    </main>
  ),
});
function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <ClerkProvider
          publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
          appearance={{
            variables: {
              fontFamily: "Inter, sans-serif",
              borderRadius: "0px",
              colorBackground: "var(--card)",
              colorForeground: "var(--foreground)",
              colorNeutral: "var(--foreground)",
              colorMuted: "var(--muted)",
              colorMutedForeground: "var(--muted-foreground)",
              colorInput: "var(--background)",
              colorInputForeground: "var(--foreground)",
              colorPrimary: "var(--primary)",
              colorPrimaryForeground: "var(--primary-foreground)",
            },
          }}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
          >
            <TouchFeedback />
            <Header source={source} />
            {children}
            <footer className="page-width flex flex-wrap justify-between gap-2 border-t py-6 text-xs text-muted-foreground">
              <span>
                Dub Things · An independent University of Washington project
                directory
              </span>
              <ExternalLink
                href={source}
                className="font-medium text-primary hover:underline"
              >
                View On GitHub ↗
              </ExternalLink>
            </footer>
          </ThemeProvider>
        </ClerkProvider>
        <script
          defer
          src="https://umami-production-252d.up.railway.app/script.js"
          data-exclude-search="true"
          data-website-id="9062c454-5402-45a1-89f1-663f76a022b6"
        />
        <Scripts />
      </body>
    </html>
  );
}
