import "./globals.css";
import { Header } from "@/components/header";
import { source } from "@/lib/projects";
export const metadata = {
  title: {
    default: "DubIndex — UW Student Projects",
    template: "%s · DubIndex",
  },
  description:
    "Explore software built by University of Washington students across Seattle, Bothell and Tacoma.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Header source={source} />
        <main>{children}</main>
        <footer className="wrap flex flex-wrap justify-between gap-2 border-t py-7 text-sm text-muted-foreground">
          <span>
            DubIndex · An independent University of Washington project directory
          </span>
          <a href={source} className="hover:underline">
            View on GitHub ↗
          </a>
        </footer>
      </body>
    </html>
  );
}
