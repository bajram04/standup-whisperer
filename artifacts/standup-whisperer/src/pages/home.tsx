import { useState, useEffect } from "react";
import { useGenerateStandup, useGetExampleNotes } from "@workspace/api-client-react";
import type { StandupResult, StandupItem } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Copy, CheckCircle2, AlertCircle, FileText, ChevronDown, Sparkles } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const MAX_NOTES_LENGTH = 4000;

export default function Home() {
  const [notes, setNotes] = useState("");
  const [result, setResult] = useState<StandupResult | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const generateMutation = useGenerateStandup();
  const { data: examples, isLoading: loadingExamples } = useGetExampleNotes();

  // Clear the error banner whenever the user changes notes or loads an example
  useEffect(() => {
    setDismissed(false);
  }, [notes]);

  const handleGenerate = () => {
    if (!notes.trim() || notes.length > MAX_NOTES_LENGTH) return;
    setDismissed(false);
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
    setDismissed(false);
  };

  const showError = generateMutation.isError && !dismissed;
  const overLimit = notes.length > MAX_NOTES_LENGTH;

  // Extract a readable error message from the mutation error
  const errorMessage = (() => {
    const err = generateMutation.error as { data?: { error?: string }; message?: string } | null;
    return err?.data?.error ?? err?.message ?? "An unexpected error occurred. Please try again.";
  })();

  return (
    <div className="min-h-[100dvh] bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-primary flex items-center justify-center text-primary-foreground" aria-hidden="true">
            <Sparkles className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Standup Whisperer</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Input panel */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <label htmlFor="notes-input" className="text-lg font-semibold block">
                  Your Notes
                </label>
                <p className="text-sm text-muted-foreground">Dump your messy thoughts here.</p>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={loadingExamples || !examples?.length}
                    aria-label="Load an example set of notes"
                  >
                    <FileText className="mr-2 h-4 w-4" aria-hidden="true" />
                    Load Example
                    <ChevronDown className="ml-2 h-4 w-4" aria-hidden="true" />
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

            <div className="relative">
              <Textarea
                id="notes-input"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="E.g., fixed the auth bug, reviewed PRs for the new dashboard, blocked on design files for the settings page..."
                className="min-h-[260px] resize-y font-mono text-sm leading-relaxed"
                aria-describedby={overLimit ? "notes-limit-warning" : undefined}
                data-testid="input-notes"
              />
              {/* Character count — warns when approaching or over the limit */}
              <div
                id="notes-limit-warning"
                className={`text-xs mt-1 text-right transition-colors ${
                  overLimit
                    ? "text-destructive font-medium"
                    : notes.length > MAX_NOTES_LENGTH * 0.85
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
                }`}
                aria-live="polite"
              >
                {notes.length > 0 && `${notes.length.toLocaleString()} / ${MAX_NOTES_LENGTH.toLocaleString()}`}
              </div>
            </div>

            <Button
              size="lg"
              className="w-full font-semibold"
              disabled={!notes.trim() || overLimit || generateMutation.isPending}
              onClick={handleGenerate}
              aria-busy={generateMutation.isPending}
              data-testid="button-generate"
            >
              {generateMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
                  Distilling Notes...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-5 w-5" aria-hidden="true" />
                  Generate Standup
                </>
              )}
            </Button>

            {overLimit && (
              <div
                role="alert"
                className="p-3 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-3"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <p>Notes are too long. Please trim to under {MAX_NOTES_LENGTH.toLocaleString()} characters.</p>
              </div>
            )}

            {showError && (
              <div
                role="alert"
                className="p-4 rounded-md bg-destructive/10 text-destructive text-sm flex items-start gap-3 animate-in fade-in slide-in-from-top-2"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">Generation failed</p>
                  <p className="opacity-90 break-words">{errorMessage}</p>
                </div>
                <button
                  onClick={() => setDismissed(true)}
                  className="shrink-0 opacity-60 hover:opacity-100 transition-opacity text-lg leading-none"
                  aria-label="Dismiss error"
                >
                  ×
                </button>
              </div>
            )}
          </div>

          {/* Results panel — aria-live so screen readers announce new content */}
          <div className="lg:col-span-7" aria-live="polite" aria-atomic="false">
            {generateMutation.isPending ? (
              <div
                className="h-full min-h-[400px] flex flex-col items-center justify-center text-muted-foreground"
                role="status"
                aria-label="Generating your standup, please wait"
              >
                <Loader2 className="h-10 w-10 animate-spin mb-4 text-primary" aria-hidden="true" />
                <p className="animate-pulse">Analyzing context and formatting update...</p>
              </div>
            ) : result ? (
              <div
                className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col gap-6"
                data-testid="results-panel"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold tracking-tight">Your Standup</h2>
                  <CopyButton
                    text={formatStandupText(result)}
                    label="Copy Full Standup"
                    variant="default"
                    data-testid="button-copy-standup"
                  />
                </div>

                <div className="grid gap-4">
                  <Section title="Yesterday" items={result.yesterday ?? []} />
                  <Section title="Today" items={result.today ?? []} />
                  <Section title="Blockers" items={result.blockers ?? []} emptyText="None" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="bg-slate-50 dark:bg-slate-900 border-none shadow-sm">
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                          Manager Summary
                        </CardTitle>
                        <CopyButton
                          text={result.managerSummary}
                          label="Copy summary"
                          variant="ghost"
                          iconOnly
                          data-testid="button-copy-summary"
                        />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm leading-relaxed">{result.managerSummary}</p>
                    </CardContent>
                  </Card>

                  <Card className="bg-orange-50 dark:bg-orange-950/20 border-orange-100 dark:border-orange-900/50 shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-semibold text-orange-600 dark:text-orange-500 uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="h-4 w-4" aria-hidden="true" /> AI Insights
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-xs text-orange-600/70 dark:text-orange-500/70 font-medium mb-1">Main Focus</p>
                        <p className="text-sm font-medium">{result.insights?.mainFocus ?? "—"}</p>
                      </div>
                      <div>
                        <p className="text-xs text-orange-600/70 dark:text-orange-500/70 font-medium mb-1">Suggested Next Priority</p>
                        <p className="text-sm">{result.insights?.suggestedNextPriority ?? "—"}</p>
                      </div>
                      {(result.insights?.potentialRisks?.length ?? 0) > 0 && (
                        <div>
                          <p className="text-xs text-orange-600/70 dark:text-orange-500/70 font-medium mb-1">Potential Risks</p>
                          <ul className="text-sm list-disc pl-4 space-y-1">
                            {result.insights.potentialRisks.map((risk: string, i: number) => (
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
                <div className="h-16 w-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4" aria-hidden="true">
                  <FileText className="h-8 w-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Ready when you are</h3>
                <p className="max-w-sm">
                  Paste your raw, messy notes from the day into the text area, and we'll format them into a clear, professional standup update.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Section({ title, items, emptyText }: { title: string; items: StandupItem[]; emptyText?: string }) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="py-4 border-b bg-slate-50/50 dark:bg-slate-900/50">
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {!items || items.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground italic">{emptyText ?? "Nothing to report."}</div>
        ) : (
          <ul>
            {items.map((item, i) => (
              <li
                key={i}
                className={`p-4 flex items-start gap-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-900/50 ${
                  i < items.length - 1 ? "border-b" : ""
                }`}
              >
                <span className="text-primary mt-1 shrink-0 font-bold opacity-50" aria-hidden="true">&bull;</span>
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
  const labels = { high: "High", medium: "Medium", low: "Low" };

  return (
    <Badge
      variant="outline"
      className={`capitalize text-[10px] px-2 py-0 h-5 shrink-0 font-semibold ${styles[confidence] ?? styles.low}`}
      aria-label={`${labels[confidence] ?? confidence} confidence`}
    >
      {labels[confidence] ?? confidence}
    </Badge>
  );
}

type CopyButtonProps = {
  text: string;
  label: string;
  variant?: "default" | "outline" | "ghost" | "secondary" | "destructive" | "link";
  iconOnly?: boolean;
  "data-testid"?: string;
};

function CopyButton({ text, label, variant = "outline", iconOnly = false, "data-testid": testId }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setFailed(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
      setTimeout(() => setFailed(false), 2000);
    }
  };

  if (iconOnly) {
    return (
      <button
        onClick={handleCopy}
        aria-label={copied ? "Copied!" : label}
        title={copied ? "Copied!" : label}
        className={`rounded-md p-1.5 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 ${
          copied ? "text-emerald-600 dark:text-emerald-500" : failed ? "text-destructive" : "text-muted-foreground"
        }`}
        data-testid={testId}
      >
        {copied ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      </button>
    );
  }

  return (
    <Button
      variant={variant}
      onClick={handleCopy}
      className={copied ? "text-emerald-600 dark:text-emerald-500" : failed ? "text-destructive" : ""}
      data-testid={testId}
    >
      {copied ? (
        <CheckCircle2 className="mr-2 h-4 w-4" aria-hidden="true" />
      ) : (
        <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
      )}
      {copied ? "Copied!" : failed ? "Copy failed" : label}
    </Button>
  );
}

function formatStandupText(result: StandupResult): string {
  const sections: string[] = [];

  const yesterday = result.yesterday ?? [];
  const today = result.today ?? [];
  const blockers = result.blockers ?? [];

  if (yesterday.length > 0) {
    sections.push("Yesterday:\n" + yesterday.map((item: StandupItem) => `- ${item.text}`).join("\n"));
  }
  if (today.length > 0) {
    sections.push("Today:\n" + today.map((item: StandupItem) => `- ${item.text}`).join("\n"));
  }
  sections.push(
    blockers.length > 0
      ? "Blockers:\n" + blockers.map((item: StandupItem) => `- ${item.text}`).join("\n")
      : "Blockers:\n- None"
  );

  return sections.join("\n\n");
}
