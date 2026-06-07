import { useParams } from "wouter";
import { useGetSearch, useEnableShare } from "@workspace/api-client-react";
import { MarkdownRenderer } from "@/components/markdown-renderer";
import { ErrorBoundary } from "@/components/error-boundary";
import { Button } from "@/components/ui/button";
import { Download, Share2, Activity, AlertTriangle, ArrowLeft, Terminal } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export default function Result() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const { toast } = useToast();

  const { data: search, isLoading, isError } = useGetSearch(id, {
    query: {
      enabled: id > 0,
      refetchInterval: (query: any) => {
        const status = query?.state?.data?.status;
        if (status === 'completed' || status === 'failed') return false;
        return 3000;
      },
    } as any,
  });

  const enableShare = useEnableShare();

  const handleShare = () => {
    enableShare.mutate({ id }, {
      onSuccess: (data) => {
        const url = `${window.location.origin}/share/${data.shareSlug}`;
        navigator.clipboard.writeText(url);
        toast({
          title: "Link copied",
          description: "Public link copied to clipboard.",
        });
      },
      onError: () => {
        toast({
          title: "Share failed",
          description: "Could not generate share link.",
          variant: "destructive"
        });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="space-y-4">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-12 w-3/4" />
          <div className="flex gap-4">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-6 w-24" />
          </div>
        </div>
        <div className="space-y-6">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-4/6" />
        </div>
      </div>
    );
  }

  if (isError || !search) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-6">
        <AlertTriangle className="h-16 w-16 text-destructive opacity-80" />
        <h2 className="text-2xl font-bold">Brief Not Found</h2>
        <p className="text-muted-foreground">The intelligence brief you're looking for doesn't exist.</p>
        <Link href="/" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 mt-4" data-testid="link-home-from-error">
          <ArrowLeft className="mr-2 h-4 w-4" /> Return to Base
        </Link>
      </div>
    );
  }

  const isPending = search.status === "pending" || search.status === "running";
  const isFailed = search.status === "failed";

  return (
    <div className="space-y-10 pb-20">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 border-b border-border/50 pb-8">
        <div className="space-y-4">
          <Link href="/history" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground transition-colors" data-testid="link-back-history">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to History
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight font-mono">
            {search.topic}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <div className="flex items-center font-mono">
              <span className="text-muted-foreground mr-2">Status:</span>
              <span className={`flex items-center gap-1.5 px-2 py-1 rounded-sm border ${
                search.status === 'completed' ? 'text-primary border-primary/20 bg-primary/10' : 
                search.status === 'failed' ? 'text-destructive border-destructive/20 bg-destructive/10' : 
                'text-yellow-500 border-yellow-500/20 bg-yellow-500/10'
              }`}>
                {isPending && <Activity className="h-3 w-3 animate-pulse" />}
                {search.status.toUpperCase()}
              </span>
            </div>
            <span className="text-muted-foreground">|</span>
            <span className="text-muted-foreground font-mono">
              {new Date(search.createdAt).toLocaleString()}
            </span>
          </div>
        </div>

        {!isPending && !isFailed && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              disabled={enableShare.isPending}
              className="border-border hover:bg-muted"
              data-testid="button-share"
            >
              <Share2 className="mr-2 h-4 w-4" />
              {search.shareEnabled ? "Copy Link" : "Share"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(`/api/searches/${id}/html`, '_blank')}
              className="border-primary/20 text-primary hover:bg-primary/10 hover:text-primary"
              data-testid="button-download-html"
            >
              <Download className="mr-2 h-4 w-4" />
              Download HTML
            </Button>
          </div>
        )}
      </div>

      <div className="bg-card rounded-lg border border-border/50 p-6 md:p-10 shadow-lg min-h-[50vh]">
        {isPending ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[40vh] space-y-6 text-muted-foreground">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full"></div>
              <Terminal className="h-16 w-16 text-primary relative z-10 animate-bounce" />
            </div>
            <div className="space-y-2 text-center font-mono">
              <h3 className="text-lg font-medium text-foreground">Synthesizing intelligence...</h3>
              <p className="text-sm">Scanning Reddit, HackerNews, GitHub, and Polymarket.</p>
              <p className="text-xs opacity-50 mt-4">This usually takes 10-30 seconds.</p>
            </div>
          </div>
        ) : isFailed ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[40vh] space-y-4 text-muted-foreground">
            <AlertTriangle className="h-12 w-12 text-destructive" />
            <h3 className="text-lg font-medium text-foreground">Synthesis Failed</h3>
            <p className="text-sm text-center max-w-md">
              The engine encountered an error while aggregating data for this topic. 
              You can try initiating a new search.
            </p>
          </div>
        ) : search.resultMarkdown ? (
          <ErrorBoundary fallback={
            <div className="text-muted-foreground text-sm italic p-4 border border-border rounded">
              Unable to render formatted content. 
              <a href={`/api/searches/${id}/html`} className="ml-2 underline text-primary" target="_blank" rel="noreferrer">
                Download HTML instead
              </a>
            </div>
          }>
            <MarkdownRenderer content={decodeHtmlEntities(search.resultMarkdown)} />
          </ErrorBoundary>
        ) : (
          <div className="flex justify-center items-center h-full text-muted-foreground italic">
            No brief content available.
          </div>
        )}
      </div>
    </div>
  );
}
