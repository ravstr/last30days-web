import { useState } from "react";
import { useLocation } from "wouter";
import { Search as SearchIcon, ArrowRight, Activity, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useCreateSearch, useListSearches } from "@workspace/api-client-react";
import { formatDistanceToNow } from "date-fns";

export default function Home() {
  const [topic, setTopic] = useState("");
  const [, setLocation] = useLocation();
  const createSearch = useCreateSearch();
  const { data: searches, isLoading } = useListSearches();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    createSearch.mutate(
      { data: { topic: topic.trim() } },
      {
        onSuccess: (data) => {
          setLocation(`/results/${data.id}`);
        },
      }
    );
  };

  const recentSearches = searches?.slice(0, 5) || [];

  return (
    <div className="flex-1 flex flex-col items-center justify-center max-w-3xl mx-auto w-full space-y-16 py-12">
      <div className="w-full space-y-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">
        <div className="space-y-4">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter">
            Synthesize the internet.
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Parallel research across Reddit, HN, GitHub, and more. A grounded brief on any topic from the last 30 days.
          </p>
        </div>

        <form onSubmit={handleSearch} className="relative group w-full max-w-2xl mx-auto">
          <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-primary/10 to-primary/20 rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-500"></div>
          <div className="relative flex items-center bg-card border border-border rounded-lg shadow-2xl overflow-hidden focus-within:border-primary transition-colors">
            <div className="pl-4 text-muted-foreground">
              <SearchIcon className="h-6 w-6" />
            </div>
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Enter a topic, company, or concept..."
              className="border-0 bg-transparent h-16 md:h-20 text-lg md:text-xl focus-visible:ring-0 placeholder:text-muted-foreground/50 font-mono"
              disabled={createSearch.isPending}
              data-testid="input-search-topic"
              autoFocus
            />
            <div className="pr-2">
              <Button 
                type="submit" 
                size="lg"
                disabled={!topic.trim() || createSearch.isPending}
                className="h-12 md:h-14 px-6 md:px-8 font-semibold text-primary-foreground tracking-wide transition-all"
                data-testid="button-submit-search"
              >
                {createSearch.isPending ? (
                  <Activity className="h-5 w-5 animate-pulse" />
                ) : (
                  <>
                    <span className="hidden md:inline mr-2">Initiate</span>
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>

      {recentSearches.length > 0 && (
        <div className="w-full max-w-2xl animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200 fill-mode-both">
          <div className="flex items-center gap-2 mb-4 text-sm font-medium text-muted-foreground uppercase tracking-widest px-2">
            <Clock className="h-4 w-4" />
            <span>Recent Intel</span>
          </div>
          <div className="grid gap-3">
            {recentSearches.map((search) => (
              <Card 
                key={search.id} 
                className="p-4 flex items-center justify-between hover:border-primary/50 cursor-pointer transition-colors bg-card/50 hover:bg-card"
                onClick={() => setLocation(`/results/${search.id}`)}
                data-testid={`card-recent-search-${search.id}`}
              >
                <div className="font-mono text-sm md:text-base font-medium truncate pr-4">
                  {search.topic}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-muted-foreground hidden sm:inline-block">
                    {formatDistanceToNow(new Date(search.createdAt), { addSuffix: true })}
                  </span>
                  <div className={`h-2 w-2 rounded-full ${
                    search.status === 'completed' ? 'bg-primary' : 
                    search.status === 'failed' ? 'bg-destructive' : 
                    'bg-yellow-500 animate-pulse'
                  }`} />
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
