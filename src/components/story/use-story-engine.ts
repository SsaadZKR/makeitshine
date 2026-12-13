"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  initialFlags,
  resolveEnding,
  resolveNode,
  script,
  START_NODE,
  type ChoiceOption,
  type EndingKey,
  type HistoryEntry,
  type StoryFlags,
  type StoryNode,
} from "./story-script";
import {
  clearSave,
  loadEndings,
  loadPreferences,
  loadSave,
  loadSeen,
  markEnding,
  markSeen,
  writePreferences,
  writeSave,
  type Preferences,
  type SaveData,
  type SaveSlot,
} from "./story-storage";

export type Session = {
  nodeId: string;
  flags: StoryFlags;
  history: HistoryEntry[];
};

const textLength = (text: string) => Array.from(text).length;

export function useStoryEngine() {
  const [screen, setScreen] = useState<"cover" | "story">("cover");
  const [session, setSession] = useState<Session>(() => ({
    nodeId: START_NODE,
    flags: initialFlags(),
    history: [],
  }));
  const [shown, setShown] = useState(0);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [endings, setEndings] = useState<EndingKey[]>([]);
  const [prefs, setPrefs] = useState<Preferences>({
    textCps: 42,
    skip: false,
    auto: false,
  });
  const [manualSave, setManualSave] = useState<SaveData | null>(null);
  const [autoSave, setAutoSave] = useState<SaveData | null>(null);
  const [readerOpen, setReaderOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const sessionRef = useRef(session);
  const shownRef = useRef(shown);
  const prefsRef = useRef(prefs);
  const revealRef = useRef(0);

  const node: StoryNode | undefined = script[session.nodeId];

  useEffect(() => {
    // localStorage is an external store: read it after hydration, not during
    // the server render, and defer the updates so effects stay one-way.
    const timer = window.setTimeout(() => {
      setSeen(loadSeen());
      setEndings(loadEndings());
      setPrefs(loadPreferences());
      setManualSave(loadSave("manual"));
      setAutoSave(loadSave("auto"));
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const enterNode = useCallback(
    (id: string, flags: StoryFlags, history: HistoryEntry[], instant: boolean) => {
      const nodeId = resolveNode(id, flags);
      const target = script[nodeId];
      const full = target && target.type === "line" ? textLength(target.text) : 0;
      revealRef.current = instant ? full : 0;
      shownRef.current = instant ? full : 0;
      setShown(instant ? full : 0);
      const next: Session = { nodeId, flags, history };
      sessionRef.current = next;
      setSession(next);
      return next;
    },
    []
  );

  const persistAuto = useCallback((value: Session) => {
    const saved = writeSave("auto", {
      nodeId: value.nodeId,
      flags: value.flags,
      history: value.history,
    });
    setAutoSave(saved);
  }, []);

  const advance = useCallback(() => {
    const currentSession = sessionRef.current;
    const current = script[currentSession.nodeId];
    if (!current || current.type !== "line") return;

    const full = textLength(current.text);
    if (shownRef.current < full) {
      revealRef.current = full;
      shownRef.current = full;
      setShown(full);
      return;
    }

    const updatedSeen = markSeen(current.id);
    setSeen(updatedSeen);
    const history = [
      ...currentSession.history,
      { id: current.id, speaker: current.speaker, text: current.text },
    ].slice(-200);

    // Reveal the next line normally. Skip's own effect decides whether it may
    // fast-forward, so a line the reader hasn't seen is never dumped at once.
    const next = enterNode(current.next, currentSession.flags, history, false);
    persistAuto(next);
  }, [enterNode, persistAuto]);

  const choose = useCallback(
    (option: ChoiceOption) => {
      const currentSession = sessionRef.current;
      const current = script[currentSession.nodeId];
      if (!current || current.type !== "choice") return;

      const flags = { ...currentSession.flags, ...option.set };
      const history = [
        ...currentSession.history,
        { id: current.id, speaker: current.speaker, text: current.prompt },
      ].slice(-200);

      const next = enterNode(option.next, flags, history, false);
      persistAuto(next);
    },
    [enterNode, persistAuto]
  );

  // Typewriter. full text is mounted once; only the visible-character count
  // changes, so line wrapping never jumps as the line is revealed.
  useEffect(() => {
    if (screen !== "story" || !node || node.type !== "line") return;
    const full = textLength(node.text);
    if (shownRef.current >= full) return;

    let frame = 0;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame = requestAnimationFrame(() => {
        revealRef.current = full;
        shownRef.current = full;
        setShown(full);
      });
      return () => cancelAnimationFrame(frame);
    }

    let last = performance.now();
    const tick = (now: number) => {
      const seconds = (now - last) / 1000;
      last = now;
      revealRef.current = Math.min(full, revealRef.current + prefsRef.current.textCps * seconds);
      const next = Math.floor(revealRef.current);
      shownRef.current = next;
      setShown(next);
      if (revealRef.current < full) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [screen, session.nodeId, prefs.textCps, node]);

  // Skip (seen text only) and auto-advance. Both stop at choices and unseen text.
  useEffect(() => {
    if (screen !== "story" || !node) return;

    if (node.type !== "line") {
      if (prefs.skip) {
        queueMicrotask(() => {
          setPrefs((current) => ({ ...current, skip: false }));
          setNotice(node.type === "choice" ? "Paused at a choice." : "The story ended here.");
        });
      }
      return;
    }

    const full = textLength(node.text);

    if (prefs.skip) {
      if (!seen.has(node.id)) {
        queueMicrotask(() => {
          setPrefs((current) => ({ ...current, skip: false }));
          setNotice("Stopped at text you haven't read yet.");
        });
        return;
      }
      if (shown < full) {
        requestAnimationFrame(() => {
          revealRef.current = full;
          shownRef.current = full;
          setShown(full);
        });
        return;
      }
      const timer = window.setTimeout(advance, 90);
      return () => window.clearTimeout(timer);
    }

    if (prefs.auto && shown >= full) {
      const delay = Math.min(6000, Math.max(1600, 900 + full * 55));
      const timer = window.setTimeout(advance, delay);
      return () => window.clearTimeout(timer);
    }
  }, [screen, session.nodeId, shown, prefs.skip, prefs.auto, seen, node, advance]);

  // Record an ending once per arrival. Endings live in persistent data, shared
  // by every save, so the gallery unlocks across playthroughs.
  useEffect(() => {
    if (screen !== "story" || !node || node.type !== "end") return;
    const ending = resolveEnding(session.flags);
    queueMicrotask(() => setEndings(markEnding(ending)));
  }, [screen, session.nodeId, node, session.flags]);

  useEffect(() => {
    prefsRef.current = prefs;
    // Don't persist the initial defaults over a saved profile before the
    // hydration read above has had a chance to load it.
    if (hydrated) writePreferences(prefs);
  }, [prefs, hydrated]);

  // Keyboard reading: space/enter advances, number keys pick a choice.
  useEffect(() => {
    if (screen !== "story") return;
    const onKey = (event: KeyboardEvent) => {
      if (readerOpen) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      // Focused controls keep their own Space/Enter behaviour; the reading
      // shortcuts only apply when focus is on the document/story surface.
      if (target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(target.tagName)) return;
      if (target?.closest('[role="button"], [role="switch"], [contenteditable="true"]')) return;
      const current = script[sessionRef.current.nodeId];
      if (!current) return;
      if (current.type === "line" && (event.key === " " || event.key === "Enter")) {
        event.preventDefault();
        advance();
      } else if (current.type === "choice") {
        const index = Number(event.key) - 1;
        if (Number.isInteger(index) && index >= 0 && index < current.options.length) {
          event.preventDefault();
          choose(current.options[index]);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, readerOpen, advance, choose]);

  const updatePrefs = useCallback((patch: Partial<Preferences>) => {
    setPrefs((current) => ({ ...current, ...patch }));
  }, []);

  const begin = useCallback(() => {
    const next = enterNode(START_NODE, initialFlags(), [], false);
    setScreen("story");
    persistAuto(next);
  }, [enterNode, persistAuto]);

  const resume = useCallback(
    (slot: SaveSlot): boolean => {
      const saved = loadSave(slot);
      if (!saved) return false;
      enterNode(saved.nodeId, saved.flags, saved.history, true);
      setScreen("story");
      return true;
    },
    [enterNode]
  );

  const save = useCallback(() => {
    const current = sessionRef.current;
    const result = writeSave("manual", {
      nodeId: current.nodeId,
      flags: current.flags,
      history: current.history,
    });
    setManualSave(result);
    setNotice("Progress saved on this device.");
  }, []);

  const restart = useCallback(() => {
    const next = enterNode(START_NODE, initialFlags(), [], false);
    setScreen("story");
    persistAuto(next);
  }, [enterNode, persistAuto]);

  const returnToCover = useCallback(() => {
    setScreen("cover");
    setReaderOpen(false);
  }, []);

  return {
    screen,
    session,
    node,
    shown,
    seen,
    endings,
    prefs,
    manualSave,
    autoSave,
    readerOpen,
    notice,
    actions: {
      advance,
      choose,
      begin,
      resume,
      save,
      restart,
      returnToCover,
      setReaderOpen,
      updatePrefs,
      clearManual: () => {
        clearSave("manual");
        setManualSave(null);
        setNotice("Saved copy removed.");
      },
      dismissNotice: () => setNotice(null),
    },
  };
}
