import { ExternalLink } from "@/components/shared/navigation/external-link";
import { ClerkProvider } from "@clerk/nextjs";
import { Suspense } from "react";
import { PageEntrance } from "@/components/shared/motion/page-entrance";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Header } from "@/components/shared/navigation/header";
import { source } from "@/lib/site";
export const metadata = {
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
            <Header source={source} />
            <main>{children}</main>
            <Suspense fallback={null}>
              <PageEntrance />
            </Suspense>
            <footer className="wrap flex flex-wrap justify-between gap-2 border-t py-6 text-xs text-muted-foreground">
              <span>
                dub-things · An independent University of Washington project
                directory
              </span>
              <ExternalLink href={source} className="hover:underline">
                View On GitHub ↗
              </ExternalLink>
            </footer>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
