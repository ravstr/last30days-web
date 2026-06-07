import { useListSearches } from "@workspace/api-client-react";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { Card } from "@/components/ui/card";
import { Activity, Clock, Terminal, Search, ArrowRight, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function History() {
  const { data: searches, isLoading } = useListSearches();

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in">
        <div className="h-8 w-48 bg-muted rounded animate-pulse" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-20 bg-card border border-border rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!searches || searches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-6 animate-in fade-in text-center">
        <div className="bg-muted p-4 rounded-full">
          <BookOpen className="h-8 w-8 text-muted-foreground" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold font-mono">No Intel Yet</h2>
          <p className="text-muted-foreground max-w-sm">
            Your intelligence history is empty. Initiate a search to generate your first brief.
          </p>
        </div>
        <Link href="/" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 mt-4" data-testid="link-home-empty">
          <Search className="mr-2 h-4 w-4" /> Start Research
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight font-mono flex items-center gap-3">
          <Terminal className="h-6 w-6 text-primary" />
          Intel Archive
        </h1>
        <p className="text-muted-foreground">Past synthesis runs and intelligence briefs.</p>
      </div>

      <div className="grid gap-4">
        {searches.map((search) => (
          <Link key={search.id} href={`/results/${search.id}`}>
            <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-primary/50 cursor-pointer transition-all bg-card/50 hover:bg-card group" data-testid={`card-history-${search.id}`}>
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-mono font-bold text-lg truncate">
                    {search.topic}
                  </h3>
                  {search.status === 'running' || search.status === 'pending' ? (
                    <Activity className="h-4 w-4 text-yellow-500 animate-pulse" />
                  ) : null}
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground font-mono">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDistanceToNow(new Date(search.createdAt), { addSuffix: true })}
                  </span>
                  <span className={`px-2 py-0.5 rounded-sm text-[10px] uppercase border ${
                    search.status === 'completed' ? 'text-primary border-primary/20 bg-primary/5' : 
                    search.status === 'failed' ? 'text-destructive border-destructive/20 bg-destructive/5' : 
                    'text-yellow-500 border-yellow-500/20 bg-yellow-500/5'
                  }`}>
                    {search.status}
                  </span>
                </div>
              </div>
              
              <Button variant="ghost" size="sm" className="w-full sm:w-auto opacity-0 group-hover:opacity-100 transition-opacity">
                View Brief <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
