import { TouchFeedback } from "@/components/shared/touch-feedback";
import { homeUrl } from "@/lib/seo";
import { ExternalLink } from "@/components/shared/navigation/external-link";
import { ClerkProvider } from "@clerk/nextjs";
import Script from "next/script";
import { Suspense } from "react";
import { PageEntrance } from "@/components/shared/motion/page-entrance";
import { ThemeProvider } from "next-themes";
import "./styles.css";
import { Header } from "@/components/shared/navigation/header";
import { source } from "@/lib/site";
export const metadata = {
  metadataBase: new URL(homeUrl),
  title: {
    default: "dub-things — UW Student Projects",
    template: "%s · dub-things",
  },
  description:
    "Explore software built by University of Washington students across Seattle, Bothell and Tacoma.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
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
      <html lang="en" className="dark" suppressHydrationWarning>
        <body>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
          >
            <TouchFeedback />
            <Header source={source} />
            {children}
            <Suspense fallback={null}>
              <PageEntrance />
            </Suspense>
            <footer className="page-width flex flex-wrap justify-between gap-2 border-t py-6 text-xs text-muted-foreground">
              <span>
                dub-things · An independent University of Washington project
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
          <Script
            defer
            src="https://umami-production-252d.up.railway.app/script.js"
            data-website-id="9062c454-5402-45a1-89f1-663f76a022b6"
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
