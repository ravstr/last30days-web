import { useParams } from "wouter";
import { useGetSharedBrief } from "@workspace/api-client-react";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { Terminal, AlertTriangle } from "lucide-react";
import { Link } from "wouter";

export default function SharedBrief() {
  const params = useParams();
  const slug = params.slug || "";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: search, isLoading, isError } = useGetSharedBrief(slug, {
    query: { enabled: !!slug, retry: false } as any,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="animate-pulse flex items-center gap-3 text-muted-foreground">
          <Terminal className="h-5 w-5 text-primary" />
          <span className="font-mono">Loading brief...</span>
        </div>
      </div>
    );
  }

  if (isError || !search || !search.resultMarkdown) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 space-y-6 text-center">
        <AlertTriangle className="h-12 w-12 text-destructive" />
        <div className="space-y-2 max-w-md">
          <h1 className="text-xl font-bold font-mono">Brief Not Found</h1>
          <p className="text-muted-foreground text-sm">
            This intelligence brief does not exist or is no longer shared publicly.
          </p>
        </div>
        <Link href="/" className="text-primary hover:underline text-sm font-mono mt-4" data-testid="link-home-from-shared">
          last30days &rarr;
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground dark selection:bg-primary selection:text-primary-foreground">
      <header className="border-b border-border/40 bg-background/95 py-4">
        <div className="container mx-auto max-w-4xl px-4 md:px-8 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono font-bold text-sm tracking-tighter text-muted-foreground">
            <Terminal className="h-4 w-4 text-primary" />
            <span>last30days</span>
          </div>
          <div className="font-mono text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded border border-border/50">
            PUBLIC BRIEF
          </div>
        </div>
      </header>
      
      <main className="container mx-auto max-w-4xl px-4 md:px-8 py-10 md:py-16">
        <div className="space-y-8 animate-in fade-in duration-700">
          <div className="space-y-4 border-b border-border/50 pb-8">
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight font-mono">
              {search.topic}
            </h1>
            <div className="text-sm font-mono text-muted-foreground flex items-center gap-4">
              <span>Date: {new Date(search.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
          
          <div className="bg-card/30 rounded-lg border border-border/30 p-6 md:p-10 shadow-lg min-h-[50vh]">
            <MarkdownRenderer content={search.resultMarkdown} />
          </div>
          
          <div className="py-10 text-center border-t border-border/50 mt-16">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-mono text-muted-foreground hover:text-primary transition-colors">
              <Terminal className="h-4 w-4" />
              <span>Generate your own intelligence brief</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
