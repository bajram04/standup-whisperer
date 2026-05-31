import React, { useState } from "react";
import { useGenerateStandup, useGetExampleNotes } from "@workspace/api-client-react";
import type { StandupResult } from "@workspace/api-client-react/src/generated/api.schemas";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Copy, CheckCircle2, AlertCircle, FileText, ChevronDown, Sparkles } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function Home() {
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<StandupResult | null>(null);

  const generateMutation = useGenerateStandup();
  const { data: examples, isLoading: loadingExamples } = useGetExampleNotes();

  const handleGenerate = () => {
    if (!notes.trim()) return;
    generateMutation.mutate(
      { data: { notes } },
      {
        onSuccess: (data) => {
          setResult(data);
        },
      }
    );
  };

  const handleLoadExample = (text: string) => {
    setNotes(text);
  };

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Standup Whisperer</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Your Notes</h2>
                <p className="text-sm text-muted-foreground">Dump your messy thoughts here.</p>
              </div>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" disabled={loadingExamples || !examples?.length}>
                    <FileText className="mr-2 h-4 w-4" />
                    Load Example
                    <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {examples?.map((ex, i) => (
                    <DropdownMenuItem key={i} onClick={() => handleLoadExample(ex.notes)}>
                      {ex.title}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="E.g., fixed the auth bug, reviewed PRs for the new dashboard, blocked on design files for the settings page..."
              className="min-h-[300px] resize-y font-mono text-sm leading-relaxed"
            />

            <Button 
              size="lg" 
              className="w-full font-semibold"
              disabled={!notes.trim() || generateMutation.isPending}
              onClick={handleGenerate}
            >
              {generateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Distilling Notes...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" />
                  Generate Standup
                </>
              )}
            </Button>
            
            {generateMutation.isError && (
              <div className="p-4 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-3 mt-2 animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Generation failed</p>
                  <p className="opacity-90">There was an error generating your standup. Please try again.</p>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            {generateMutation.isPending ? (
              <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-muted-foreground animate-pulse">
                <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" />
                <p>Analyzing context and formatting update...</p>
              </div>
            ) : result ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-6">
                
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold tracking-tight">Your Standup</h2>
                  <CopyButton text={formatStandupText(result)} label="Copy Full Standup" variant="default" />
                </div>

                <div className="grid gap-4">
                  <Section title="Yesterday" items={result.yesterday} />
                  <Section title="Today" items={result.today} />
                  <Section title="Blockers" items={result.blockers} emptyText="None" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <Card className="bg-slate-50 dark:bg-slate-900 border-none shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Manager Summary</CardTitle>
                        <CopyButton text={result.managerSummary} label="Copy" variant="ghost" size="icon" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed">{result.managerSummary}</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-orange-50 dark:bg-orange-950/20 border-orange-100 dark:border-orange-900/50 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold text-orange-600 dark:text-orange-500 uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="h-4 w-4" /> AI Insights
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-xs text-orange-600/70 dark:text-orange-500/70 font-medium mb-1">Main Focus</p>
                        <p className="text-sm font-medium">{result.insights.mainFocus}</p>
                      </div>
                      <div>
                        <p className="text-xs text-orange-600/70 dark:text-orange-500/70 font-medium mb-1">Suggested Next Priority</p>
                        <p className="text-sm">{result.insights.suggestedNextPriority}</p>
                      </div>
                      {result.insights.potentialRisks.length > 0 && (
                         <div>
                          <p className="text-xs text-orange-600/70 dark:text-orange-500/70 font-medium mb-1">Potential Risks</p>
                          <ul className="text-sm list-disc pl-4 space-y-1">
                            {result.insights.potentialRisks.map((risk, i) => (
                              <li key={i}>{risk}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

              </div>
            ) : (
              <div className="h-full min-h-[400px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-8 text-center text-muted-foreground bg-slate-50/50 dark:bg-slate-900/50">
                <div className="h-16 w-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
                  <FileText className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Ready when you are</h3>
                <p className="max-w-sm">Paste your raw, messy notes from the day into the text area, and we'll format them into a clear, professional standup update.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Section({ title, items, emptyText }: { title: string, items: StandupResult['yesterday'], emptyText?: string }) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="py-4 border-b bg-slate-50/50 dark:bg-slate-900/50">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground italic">
            {emptyText || "Nothing to report."}
          </div>
        ) : (
          <ul className="divide-y">
            {items.map((item, i) => (
              <li key={i} className="p-4 flex items-start gap-4 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                <span className="text-primary mt-1 shrink-0 font-bold opacity-50">&bull;</span>
                <p className="flex-1 text-sm leading-relaxed">{item.text}</p>
                <ConfidenceBadge confidence={item.confidence} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ConfidenceBadge({ confidence }: { confidence: "high" | "medium" | "low" }) {
  const styles = {
    high: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
    medium: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border-amber-200 dark:border-amber-900",
    low: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400 border-rose-200 dark:border-rose-900",
  };
  
  return (
    <Badge variant="outline" className={`capitalize text-[10px] px-2 py-0 h-5 shrink-0 font-semibold ${styles[confidence]}`}>
      {confidence} match
    </Badge>
  );
}

function CopyButton({ text, label, variant = "outline", size = "default" }: { text: string, label: string, variant?: any, size?: any }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button variant={variant} size={size} onClick={handleCopy} className={copied ? "text-emerald-600 dark:text-emerald-500" : ""}>
      {copied ? <CheckCircle2 className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
      {copied ? "Copied!" : label}
    </Button>
  );
}

function formatStandupText(result: StandupResult): string {
  const sections = [];
  
  if (result.yesterday.length > 0) {
    sections.push("Yesterday:\n" + result.yesterday.map(i => `- ${i.text}`).join("\n"));
  }
  if (result.today.length > 0) {
    sections.push("Today:\n" + result.today.map(i => `- ${i.text}`).join("\n"));
  }
  if (result.blockers.length > 0) {
    sections.push("Blockers:\n" + result.blockers.map(i => `- ${i.text}`).join("\n"));
  } else {
    sections.push("Blockers:\n- None");
  }

  return sections.join("\n\n");
}
