/**
 * Browser storage for the story. All access happens in event handlers or
 * effects so the server render stays free of window/localStorage reads.
 *
 * Saves are versioned: a shape from an older build is ignored rather than
 * handed to the engine in a half-migrated state.
 */

import { script, type EndingKey, type HistoryEntry, type StoryFlags } from "./story-script";

export type SaveSlot = "manual" | "auto";

export type SaveData = {
  version: 1;
  nodeId: string;
  flags: StoryFlags;
  history: HistoryEntry[];
  savedAt: string;
};

export type Preferences = {
  textCps: number;
  skip: boolean;
  auto: boolean;
};

export const defaultPreferences: Preferences = {
  textCps: 42,
  skip: false,
  auto: false,
};

const PREFIX = "make-it-shine:story:v1:";
const KEY = {
  manual: `${PREFIX}save`,
  auto: `${PREFIX}autosave`,
  seen: `${PREFIX}seen`,
  endings: `${PREFIX}endings`,
  prefs: `${PREFIX}prefs`,
} as const;

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; reading the story is still fine.
  }
}

export function loadSave(slot: SaveSlot): SaveData | null {
  const data = read<SaveData>(KEY[slot]);
  if (!data || data.version !== 1) return null;
  if (typeof data.nodeId !== "string" || !script[data.nodeId]) return null;
  if (!data.flags || !Array.isArray(data.history) || typeof data.savedAt !== "string") return null;
  return data;
}

export function writeSave(slot: SaveSlot, data: Omit<SaveData, "version" | "savedAt">): SaveData {
  const full: SaveData = { version: 1, savedAt: new Date().toISOString(), ...data };
  write(KEY[slot], full);
  return full;
}

export function clearSave(slot: SaveSlot): void {
  try {
    window.localStorage.removeItem(KEY[slot]);
  } catch {
    // ignore
  }
}

/** Persistent across saves, so skip only ever flies over text already read. */
export function loadSeen(): Set<string> {
  const data = read<string[]>(KEY.seen);
  return new Set(Array.isArray(data) ? data : []);
}

export function markSeen(id: string): Set<string> {
  const seen = loadSeen();
  seen.add(id);
  write(KEY.seen, Array.from(seen).slice(-500));
  return seen;
}

export function loadEndings(): EndingKey[] {
  const data = read<EndingKey[]>(KEY.endings);
  return Array.isArray(data) ? data : [];
}

export function markEnding(ending: EndingKey): EndingKey[] {
  const endings = loadEndings();
  if (endings.includes(ending)) return endings;
  const next = [...endings, ending];
  write(KEY.endings, next);
  return next;
}

export function loadPreferences(): Preferences {
  const data = read<Partial<Preferences>>(KEY.prefs);
  if (!data) return defaultPreferences;
  return {
    textCps: typeof data.textCps === "number" ? Math.min(120, Math.max(8, data.textCps)) : defaultPreferences.textCps,
    skip: typeof data.skip === "boolean" ? data.skip : false,
    auto: typeof data.auto === "boolean" ? data.auto : false,
  };
}

export function writePreferences(prefs: Preferences): void {
  write(KEY.prefs, prefs);
}
