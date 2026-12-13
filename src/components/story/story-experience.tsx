"use client";

import { useEffect, useRef, type RefObject } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  FastForward,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

import {
  afterword,
  chapterFor,
  endingOrder,
  endings,
  resolveEnding,
  scenes,
  wordCount,
  type EndingKey,
  type StoryNode,
} from "./story-script";
import { useStoryEngine } from "./use-story-engine";

const speakerTone: Record<string, string> = {
  Narration: "text-muted-foreground",
  Mira: "text-success",
  You: "text-foreground",
};

/** Reveal by character count with the whole line already laid out. */
function RevealText({ text, shown }: { text: string; shown: number }) {
  const characters = Array.from(text);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {characters.map((character, index) => (
          <span key={index} className={index < shown ? undefined : "opacity-0"}>
            {character}
          </span>
        ))}
      </span>
    </>
  );
}

function StoryStage({ node }: { node: StoryNode }) {
  const scene = scenes[node.scene ?? "dawn"];
  return (
    <div
      className="relative h-36 overflow-hidden rounded-xl border border-white/10 sm:h-auto sm:min-h-[290px]"
      style={{ background: scene.sky }}
      key={node.scene ?? "dawn"}
    >
      <div
        className="absolute right-[14%] top-[10%] size-28 rounded-full opacity-60 blur-2xl sm:size-40"
        style={{ background: scene.glow }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-2/5"
        style={{
          background: scene.horizon,
          clipPath: "polygon(0 34%, 100% 12%, 100% 100%, 0 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1/5 opacity-60"
        style={{
          background: scene.sky,
          clipPath: "polygon(0 40%, 100% 22%, 100% 100%, 0 100%)",
        }}
      />

      <div className="absolute inset-0 flex items-center justify-center pt-4">
        <div className="relative flex size-20 flex-col items-center justify-center rounded-full border border-white/25 bg-white/5 backdrop-blur-sm sm:size-24">
          <span className="font-heading text-3xl leading-none font-medium text-white/85 sm:text-4xl">M</span>
          <span className="mt-1 font-mono text-[8px] uppercase tracking-[0.18em] text-white/85">Mira</span>
        </div>
      </div>

      <div className="absolute bottom-3 left-4 flex items-center gap-2 sm:bottom-4 sm:left-5">
        <span className="size-1.5 rounded-full bg-brand animate-soft-pulse" />
        <span className="font-mono text-[9px] tracking-[0.14em] text-white/85 uppercase">
          {scene.label}
        </span>
      </div>
    </div>
  );
}

function Toolbar({
  onCover,
  onSave,
  onReader,
  onRestart,
  skip,
  auto,
  onSkip,
  onAuto,
}: {
  onCover: () => void;
  onSave: () => void;
  onReader: () => void;
  onRestart: () => void;
  skip: boolean;
  auto: boolean;
  onSkip: () => void;
  onAuto: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Button variant="ghost" size="sm" onClick={onCover}>
        <ArrowLeft /> Cover
      </Button>
      <div className="flex items-center gap-0.5">
        <Button variant="ghost" size="icon-sm" onClick={onSave} title="Save progress" aria-label="Save progress">
          <Save />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onReader} title="Backlog and endings" aria-label="Backlog and endings">
          <BookOpen />
        </Button>
        <Button
          variant={skip ? "brand" : "ghost"}
          size="icon-sm"
          onClick={onSkip}
          title="Skip text you've already read"
          aria-label="Skip read text"
          aria-pressed={skip}
        >
          <FastForward />
        </Button>
        <Button
          variant={auto ? "brand" : "ghost"}
          size="icon-sm"
          onClick={onAuto}
          title="Auto advance"
          aria-label="Auto advance"
          aria-pressed={auto}
        >
          {auto ? <Pause /> : <Play />}
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onRestart} title="Start the story over" aria-label="Start over">
          <RotateCcw />
        </Button>
      </div>
    </div>
  );
}

function ReaderDialog({
  open,
  onOpenChange,
  history,
  seenEndings,
  prefs,
  updatePrefs,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  history: { id: string; speaker: string; text: string }[];
  seenEndings: EndingKey[];
  prefs: { textCps: number; skip: boolean; auto: boolean };
  updatePrefs: (patch: Partial<{ textCps: number; skip: boolean; auto: boolean }>) => void;
}) {
  const allEndings = endingOrder.every((key) => seenEndings.includes(key));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Reader</DialogTitle>
          <DialogDescription>Everything you&apos;ve read, and what you&apos;ve found.</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="backlog">
          <TabsList>
            <TabsTrigger value="backlog">Backlog</TabsTrigger>
            <TabsTrigger value="gallery">Endings</TabsTrigger>
            <TabsTrigger value="prefs">Reading</TabsTrigger>
          </TabsList>

          <TabsContent value="backlog" className="max-h-[52vh] space-y-3 overflow-y-auto pt-4">
            {history.length ? (
              [...history].reverse().map((entry, index) => (
                <div key={`${entry.id}-${index}`} className="border-l-2 border-brand-line pl-3">
                  <p className={cn("font-mono text-[9px] uppercase tracking-[0.16em]", speakerTone[entry.speaker])}>
                    {entry.speaker}
                  </p>
                  <p className="mt-1 text-[13px] leading-6 text-foreground/85">{entry.text}</p>
                </div>
              ))
            ) : (
              <p className="text-[13px] text-muted-foreground">Nothing here yet. Read a little first.</p>
            )}
          </TabsContent>

          <TabsContent value="gallery" className="space-y-2 pt-4">
            {endingOrder.map((key) => {
              const unlocked = seenEndings.includes(key);
              const ending = endings[key];
              return (
                <div key={key} className="rounded-lg border border-border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[13px] font-medium">{unlocked ? ending.title : "An ending, unseen"}</p>
                    {unlocked ? (
                      <Check className="size-3.5 shrink-0 text-success" />
                    ) : (
                      <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                  </div>
                  <p className="mt-1 text-[11.5px] text-muted-foreground">
                    {unlocked ? ending.chapter : "Take a different path to find it."}
                  </p>
                </div>
              );
            })}
            <div className={cn("rounded-lg border p-3", allEndings ? "border-brand-line bg-brand-soft/50" : "border-dashed border-border")}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[13px] font-medium">{allEndings ? afterword.title : "Afterword, locked"}</p>
                {allEndings ? <Sparkles className="size-3.5 text-success" /> : <Lock className="size-3.5 text-muted-foreground" />}
              </div>
              <p className="mt-1 text-[11.5px] leading-5 text-muted-foreground">
                {allEndings ? afterword.body : "Unlocks once you've found all three endings."}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="prefs" className="space-y-5 pt-4">
            <div>
              <div className="flex items-center justify-between text-[13px]">
                <label htmlFor="story-speed">Text speed</label>
                <span className="font-mono text-[11px] text-muted-foreground">{prefs.textCps} cps</span>
              </div>
              <input
                id="story-speed"
                type="range"
                min={8}
                max={120}
                value={prefs.textCps}
                onChange={(event) => updatePrefs({ textCps: Number(event.target.value) })}
                className="mt-2 w-full accent-brand"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px]">Skip read text</p>
                <p className="text-[11.5px] text-muted-foreground">Stops at choices and unseen lines.</p>
              </div>
              <Switch
                aria-label="Skip read text"
                checked={prefs.skip}
                onCheckedChange={(value) => updatePrefs({ skip: value })}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px]">Auto advance</p>
                <p className="text-[11.5px] text-muted-foreground">Pauses at choices.</p>
              </div>
              <Switch
                aria-label="Auto advance"
                checked={prefs.auto}
                onCheckedChange={(value) => updatePrefs({ auto: value })}
              />
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function Cover({
  onBegin,
  onResume,
  hasSave,
  savedAt,
  manualSavedAt,
  endingsFound,
  onReader,
}: {
  onBegin: () => void;
  onResume: (slot: "manual" | "auto") => void;
  hasSave: boolean;
  savedAt?: string;
  manualSavedAt?: string;
  endingsFound: number;
  onReader: () => void;
}) {
  return (
    <div className="container-narrow py-12 sm:py-20">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full border-[28px] border-brand-soft" />
        <div className="relative p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-2.5 py-1 font-mono text-[9.5px] font-semibold tracking-[0.14em] uppercase text-brand-foreground">
              <Sparkles className="size-3" /> A short story
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
              ~3 min · 3 choices · no wrong answers
            </span>
          </div>

          <h1 className="display-title mt-6 text-[clamp(2.4rem,7vw,4.25rem)]">
            The quiet minute
            <br />
            before the day begins.
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted-foreground">
            A small, branching story about autopilot — and what happens when you pick one thing
            anyway. It&apos;s the quickest way to understand what this community is about.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" variant="brand" onClick={onBegin}>
              Begin the story <ArrowUpRight />
            </Button>
            {hasSave ? (
              <Button size="lg" variant="outline" onClick={() => onResume("auto")}>
                Continue where you left off
              </Button>
            ) : null}
            {manualSavedAt ? (
              <Button size="lg" variant="outline" onClick={() => onResume("manual")}>
                Load saved copy
              </Button>
            ) : null}
            <Button size="lg" variant="ghost" onClick={onReader}>
              <BookOpen /> Reader
            </Button>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            <span>{wordCount()} words</span>
            <span>Endings found {endingsFound}/3</span>
            {savedAt ? <span>Saved {new Date(savedAt).toLocaleDateString("en-GB")}</span> : null}
            <span className="ml-auto">Space to advance · 1–3 to choose</span>
          </div>
        </div>
      </div>

      <p className="mt-6 text-center text-[12px] leading-5 text-muted-foreground">
        Your place and what you&apos;ve read are saved on this device only. Nothing is posted.
      </p>
    </div>
  );
}

function EndScreen({
  focusRef,
  endingKey,
  endingsFound,
  onReplay,
  onCover,
  onReader,
}: {
  focusRef: RefObject<HTMLHeadingElement | null>;
  endingKey: EndingKey;
  endingsFound: number;
  onReplay: () => void;
  onCover: () => void;
  onReader: () => void;
}) {
  const ending = endings[endingKey];
  return (
    <div className="animate-in fade-in-0 duration-500">
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border bg-brand-soft px-6 py-4 sm:px-8">
          <p className="font-mono text-[10px] font-semibold tracking-[0.16em] uppercase text-foreground/60">
            {ending.chapter}
          </p>
        </div>
        <div className="p-6 sm:p-10">
          <h2 ref={focusRef} tabIndex={-1} className="display-title text-[clamp(2rem,6vw,3.25rem)] outline-none">
            {ending.title}
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-7 text-foreground/85">{ending.body}</p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-[12px]">
            <Check className="size-3.5 text-success" /> {ending.takeaway}
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button variant="brand" onClick={onReplay}>
              Try a different path <RotateCcw />
            </Button>
            <Button variant="outline" onClick={onReader}>
              <BookOpen /> See the endings
            </Button>
            <Button variant="ghost" onClick={onCover}>
              Back to the cover
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border px-5 py-4">
        <p className="text-[12.5px] leading-5 text-muted-foreground">
          {endingsFound}/3 endings found. Each one is a different answer to the same three questions.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/challenges">
            See this week&apos;s mission <ArrowUpRight />
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function StoryExperience() {
  const { screen, session, node, shown, endings: foundEndings, prefs, manualSave, autoSave, readerOpen, notice, actions } =
    useStoryEngine();

  const resolvedEnding = node?.type === "end" ? resolveEnding(session.flags) : null;
  const lineRef = useRef<HTMLButtonElement>(null);
  const choiceRef = useRef<HTMLButtonElement>(null);
  const endRef = useRef<HTMLHeadingElement>(null);

  // Keep keyboard focus on the new primary control when a node changes, and
  // restore it when the reader dialog closes.
  useEffect(() => {
    if (screen !== "story" || readerOpen) return;
    if (node?.type === "end") endRef.current?.focus({ preventScroll: true });
    else if (node?.type === "line") lineRef.current?.focus({ preventScroll: true });
    else if (node?.type === "choice") choiceRef.current?.focus({ preventScroll: true });
  }, [screen, session.nodeId, readerOpen, node?.type]);

  return (
    <>
      <h1 className="sr-only">The quiet minute</h1>
      {screen === "cover" ? (
        <Cover
          onBegin={actions.begin}
          onResume={actions.resume}
          hasSave={Boolean(manualSave ?? autoSave)}
          savedAt={(manualSave ?? autoSave)?.savedAt}
          manualSavedAt={manualSave?.savedAt}
          endingsFound={foundEndings.length}
          onReader={() => actions.setReaderOpen(true)}
        />
      ) : (
        <div className="container-narrow py-6 sm:py-10">
          <Toolbar
            onCover={actions.returnToCover}
            onSave={actions.save}
            onReader={() => actions.setReaderOpen(true)}
            onRestart={actions.restart}
            skip={prefs.skip}
            auto={prefs.auto}
            onSkip={() => actions.updatePrefs({ skip: !prefs.skip })}
            onAuto={() => actions.updatePrefs({ auto: !prefs.auto })}
          />

          <div className="mt-5">
            {node?.type === "end" && resolvedEnding ? (
              <EndScreen
                focusRef={endRef}
                endingKey={resolvedEnding}
                endingsFound={foundEndings.length}
                onReplay={actions.restart}
                onCover={actions.returnToCover}
                onReader={() => actions.setReaderOpen(true)}
              />
            ) : node && node.type !== "branch" && node.type !== "end" ? (
              <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
                <StoryStage node={node} />
                <div className="surface flex flex-col p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <span className={cn("font-mono text-[10px] font-medium uppercase tracking-[0.16em]", speakerTone[node.speaker])}>
                      {node.speaker}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                      {chapterFor(node.id)}
                    </span>
                  </div>

                  {node.type === "line" ? (
                    <button
                      ref={lineRef}
                      type="button"
                      onClick={actions.advance}
                      className="mt-4 w-full flex-1 cursor-pointer text-left"
                      aria-label={`${node.speaker}: ${node.text}. Continue.`}
                    >
                      <p className="min-h-[7rem] whitespace-pre-wrap font-heading text-[18px] leading-8 tracking-[-0.02em] sm:text-[20px]">
                        <RevealText text={node.text} shown={shown} />
                      </p>
                      <span
                        className={cn(
                          "mt-5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition-opacity",
                          shown >= Array.from(node.text).length ? "opacity-100" : "opacity-0"
                        )}
                      >
                        <ChevronRight className="size-3 animate-soft-pulse" /> Continue
                      </span>
                    </button>
                  ) : (
                    <div className="mt-4 flex-1">
                      <p className="min-h-[4rem] whitespace-pre-wrap font-heading text-[18px] leading-8 tracking-[-0.02em] sm:text-[20px]">
                        {node.prompt}
                      </p>
                      <div className="mt-5 space-y-2.5" role="group" aria-label="Choose what happens next">
                        {node.options.map((option, index) => (
                          <button
                            key={option.id}
                            ref={index === 0 ? choiceRef : undefined}
                            type="button"
                            onClick={() => actions.choose(option)}
                            className="group flex min-h-11 w-full animate-in fade-in-0 items-center gap-3 rounded-xl border border-border bg-background/60 px-4 py-3 text-left transition-colors duration-200 hover:border-brand-line hover:bg-brand-soft/60"
                            style={{ animationDelay: `${index * 70}ms` }}
                          >
                            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-muted font-mono text-[10px] text-muted-foreground group-hover:bg-brand group-hover:text-brand-foreground">
                              {index + 1}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-[13.5px] font-medium">{option.label}</span>
                              {option.hint ? (
                                <span className="mt-0.5 block text-[11.5px] leading-5 text-muted-foreground">
                                  {option.hint}
                                </span>
                              ) : null}
                            </span>
                            <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <ReaderDialog
        open={readerOpen}
        onOpenChange={actions.setReaderOpen}
        history={session.history}
        seenEndings={foundEndings}
        prefs={prefs}
        updatePrefs={actions.updatePrefs}
      />

      {notice ? (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 animate-in fade-in-0 rounded-full border border-border bg-card px-4 py-2 text-[12px] shadow-lg"
        >
          {notice}
        </div>
      ) : null}
    </>
  );
}
