import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Search, History } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground dark selection:bg-primary selection:text-primary-foreground">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 max-w-5xl items-center px-4 md:px-8">
          <div className="flex-1" />
          <nav className="flex items-center gap-6 text-sm font-medium">
            <Link
              href="/"
              className={`transition-colors hover:text-foreground/80 ${location === "/" ? "text-primary" : "text-foreground/60"}`}
              data-testid="link-nav-search"
            >
              <span className="flex items-center gap-2">
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Search</span>
              </span>
            </Link>
            <Link
              href="/history"
              className={`transition-colors hover:text-foreground/80 ${location === "/history" ? "text-primary" : "text-foreground/60"}`}
              data-testid="link-nav-history"
            >
              <span className="flex items-center gap-2">
                <History className="h-4 w-4" />
                <span className="hidden sm:inline">History</span>
              </span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1 flex flex-col container mx-auto max-w-5xl px-4 md:px-8 py-8 md:py-12">
        {children}
      </main>
      <footer className="border-t border-border/40 py-4">
        <div className="container mx-auto max-w-5xl px-4 md:px-8 flex justify-center">
          <a
            href="https://github.com/mvanhorn/last30days-skill"
            target="_blank"
            rel="noreferrer"
            className="text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors"
          >
            powered by last30days-skill
          </a>
        </div>
      </footer>
    </div>
  );
}
