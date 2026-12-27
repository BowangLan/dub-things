import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { Header } from "@/components/header";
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
    <ClerkProvider>
      <html lang="en">
        <body>
          <Header source={source} />
          <main>{children}</main>
          <footer className="wrap flex flex-wrap justify-between gap-2 border-t py-7 text-sm text-muted-foreground">
            <span>
              dub-things · An independent University of Washington project
              directory
            </span>
            <a href={source} className="hover:underline">
              View on GitHub ↗
            </a>
          </footer>
        </body>
      </html>
    </ClerkProvider>
  );
}
