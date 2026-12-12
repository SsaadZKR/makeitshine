/**
 * The onboarding story data.
 *
 * Content (lines, choices, conditions) lives here; direction (scene styling,
 * timing) belongs in the engine. Node ids are stable: a save points at an id,
 * so never rename one once the story is published.
 */

export type SceneKey = "dawn" | "kitchen" | "evening" | "close";
export type Speaker = "Narration" | "Mira" | "You";
export type FlagValue = string | number | boolean;
export type StoryFlags = Record<string, FlagValue>;

export type EndingKey = "first_step" | "quiet_start" | "not_tonight";

export type HistoryEntry = {
  id: string;
  speaker: Speaker;
  text: string;
};

type NodeBase = {
  id: string;
  scene?: SceneKey;
};

export type LineNode = NodeBase & {
  type: "line";
  speaker: Speaker;
  text: string;
  next: string;
};

export type ChoiceOption = {
  id: string;
  label: string;
  hint?: string;
  set: StoryFlags;
  next: string;
};

export type ChoiceNode = NodeBase & {
  type: "choice";
  speaker: Speaker;
  prompt: string;
  options: ChoiceOption[];
};

export type BranchNode = NodeBase & {
  type: "branch";
  routes: { when: StoryFlags; next: string }[];
  fallback: string;
};

export type EndNode = NodeBase & {
  type: "end";
};

export type StoryNode = LineNode | ChoiceNode | BranchNode | EndNode;

export type StoryScene = {
  label: string;
  sky: string;
  glow: string;
  horizon: string;
};

export const scenes: Record<SceneKey, StoryScene> = {
  dawn: {
    label: "06:41 · your room",
    sky: "linear-gradient(180deg, #2b3350 0%, #5a5b73 52%, #9a8e83 100%)",
    glow: "#f3d7a8",
    horizon: "#232733",
  },
  kitchen: {
    label: "08:12 · the kitchen",
    sky: "linear-gradient(180deg, #33423f 0%, #637268 55%, #b5b39a 100%)",
    glow: "#e7edcf",
    horizon: "#222b28",
  },
  evening: {
    label: "19:26 · still awake",
    sky: "linear-gradient(180deg, #1d2340 0%, #3d3a60 58%, #7d5c69 100%)",
    glow: "#e7b9a0",
    horizon: "#171a2b",
  },
  close: {
    label: "23:58 · tomorrow, soon",
    sky: "linear-gradient(180deg, #161923 0%, #2c3038 60%, #4a4b47 100%)",
    glow: "#b8e986",
    horizon: "#101217",
  },
};

export const endings: Record<
  EndingKey,
  { title: string; chapter: string; body: string; takeaway: string }
> = {
  first_step: {
    title: "You began.",
    chapter: "Ending 1 of 3",
    body: "Not well. Not completely. You began anyway, with the kettle boiling over and no one watching. The month has room for the rest.",
    takeaway: "Done badly still counts as done.",
  },
  quiet_start: {
    title: "A smaller start.",
    chapter: "Ending 2 of 3",
    body: "A maybe, five minutes, a look out of the window. You didn't do the whole thing. You did a piece of it, and you chose the piece yourself.",
    takeaway: "Smaller is still a step.",
  },
  not_tonight: {
    title: "Not tonight.",
    chapter: "Ending 3 of 3",
    body: "Nothing was saved, nothing was owed, and the alarm will wait. The door was never locked — tomorrow is allowed to be a fresh page.",
    takeaway: "Come back whenever you can.",
  },
};

export const afterword = {
  title: "The part nobody claps for",
  body: "Most of deliberate growth is returning after the days you didn't do it. No streak, no score, just another quiet minute you choose again.",
};

export const endingOrder: EndingKey[] = ["first_step", "quiet_start", "not_tonight"];

export function initialFlags(): StoryFlags {
  return {
    morning: "",
    reply: "",
    effort: "",
    noticed: false,
    joined: false,
    acted: false,
  };
}

const COURAGE: Record<string, number> = {
  phone: 0,
  window: 1,
  note: 2,
  no: 0,
  maybe: 1,
  yes: 2,
  later: 0,
  smaller: 1,
  now: 2,
};

/**
 * Endings are computed from the accumulated choices. Each choice contributes
 * 0–2, so the maximum is 6; the thresholds sit below it with two points of
 * slack. Deriving the total from the three flags means a later choice can
 * never overwrite an earlier one's contribution.
 */
export function resolveEnding(flags: StoryFlags): EndingKey {
  const score = ["morning", "reply", "effort"].reduce((total, key) => {
    const value = flags[key];
    return total + (typeof value === "string" ? (COURAGE[value] ?? 0) : 0);
  }, 0);
  if (score >= 4) return "first_step";
  if (score >= 2) return "quiet_start";
  return "not_tonight";
}

function matches(when: StoryFlags, flags: StoryFlags): boolean {
  return Object.keys(when).every((key) => flags[key] === when[key]);
}

/** Follow stateless branch nodes until a displayable node is reached. */
export function resolveNode(nodeId: string, flags: StoryFlags): string {
  let current = nodeId;
  const seen = new Set<string>();
  while (!seen.has(current)) {
    seen.add(current);
    const node = script[current];
    if (!node || node.type !== "branch") return current;
    const route = node.routes.find((r) => matches(r.when, flags));
    current = route ? route.next : node.fallback;
  }
  return current;
}

const line = (
  id: string,
  speaker: Speaker,
  text: string,
  next: string,
  scene?: SceneKey
): LineNode => ({ id, type: "line", speaker, text, next, scene });

export const script: Record<string, StoryNode> = {
  // ---- Common opening -----------------------------------------------------
  open_1: line(
    "open_1",
    "Narration",
    "The alarm goes off before the room has decided to be morning.",
    "open_2",
    "dawn"
  ),
  open_2: line(
    "open_2",
    "Narration",
    "You've had this alarm for years. You have never once been glad to hear it.",
    "open_3"
  ),
  open_3: line(
    "open_3",
    "Mira",
    "Hey. It's the first of the month. No pressure — just checking in.",
    "open_4"
  ),
  open_4: line(
    "open_4",
    "You",
    "You already know how this goes. Scroll, coffee, a day that happens to you.",
    "choice_morning"
  ),

  // ---- Choice 1: the quiet minute ----------------------------------------
  choice_morning: {
    id: "choice_morning",
    type: "choice",
    speaker: "Narration",
    prompt: "Before the day gets loud, there is one quiet minute. What do you do with it?",
    scene: "dawn",
    options: [
      {
        id: "morning_phone",
        label: "Reach for the phone",
        hint: "Fourteen things ask for you at once.",
        set: { morning: "phone" },
        next: "react_phone_1",
      },
      {
        id: "morning_window",
        label: "Push the window open",
        hint: "Cold air. A bird. A bin truck.",
        set: { morning: "window" },
        next: "react_window_1",
      },
      {
        id: "morning_note",
        label: "Write one honest line",
        hint: "Nobody has to read it.",
        set: { morning: "note", noticed: true },
        next: "react_note_1",
      },
    ],
  },
  react_phone_1: line(
    "react_phone_1",
    "Narration",
    "The screen lights up. Fourteen things ask for you at once.",
    "react_phone_2"
  ),
  react_phone_2: line(
    "react_phone_2",
    "You",
    "You put it down again. The minute is still yours, technically.",
    "common_1"
  ),
  react_window_1: line(
    "react_window_1",
    "Narration",
    "You push the window open. Cold air, a bird, a bin truck.",
    "react_window_2"
  ),
  react_window_2: line(
    "react_window_2",
    "You",
    "It's not a view. It's just outside. It turns out that's enough.",
    "common_1"
  ),
  react_note_1: line(
    "react_note_1",
    "Narration",
    "You open a blank note and write one sentence: 'I'm tired of autopilot.'",
    "react_note_2"
  ),
  react_note_2: line(
    "react_note_2",
    "You",
    "Nobody sees it. That's not the point.",
    "common_1"
  ),

  // ---- Common middle ------------------------------------------------------
  common_1: line(
    "common_1",
    "Mira",
    "This month there's one theme. Four small missions. That's the whole system.",
    "common_2",
    "kitchen"
  ),
  common_2: line(
    "common_2",
    "Narration",
    "No streak to protect. No one keeping score. Just a direction and a week.",
    "common_3"
  ),
  common_3: line(
    "common_3",
    "Mira",
    "Most people don't fail because it's hard. They fail because it's vague.",
    "gate_morning"
  ),
  gate_morning: {
    id: "gate_morning",
    type: "branch",
    routes: [
      { when: { morning: "note" }, next: "late_note" },
      { when: { morning: "window" }, next: "late_window" },
      { when: { morning: "phone" }, next: "late_phone" },
    ],
    fallback: "late_phone",
  },
  late_note: line(
    "late_note",
    "You",
    "The sentence you wrote this morning is still sitting there, waiting.",
    "choice_reply"
  ),
  late_window: line(
    "late_window",
    "Narration",
    "You keep glancing at the window. It hasn't become a view, but you keep looking.",
    "choice_reply"
  ),
  late_phone: line(
    "late_phone",
    "Narration",
    "Somewhere under the scroll, that minute is still unspent.",
    "choice_reply"
  ),

  // ---- Choice 2: the lock-in ---------------------------------------------
  choice_reply: {
    id: "choice_reply",
    type: "choice",
    speaker: "Mira",
    prompt: "So — are you in? One mission, twenty minutes, this week.",
    scene: "kitchen",
    options: [
      {
        id: "reply_yes",
        label: "Say yes. Pick one mission.",
        hint: "Twenty minutes counts.",
        set: { reply: "yes", joined: true },
        next: "reply_yes_1",
      },
      {
        id: "reply_maybe",
        label: "Say maybe. Watch first.",
        hint: "Also allowed. Also familiar.",
        set: { reply: "maybe" },
        next: "reply_maybe_1",
      },
      {
        id: "reply_no",
        label: "Say not this month.",
        hint: "No apology required.",
        set: { reply: "no" },
        next: "reply_no_1",
      },
    ],
  },
  reply_yes_1: line(
    "reply_yes_1",
    "You",
    "'Yes' is a small word. It feels much bigger than it looks.",
    "reply_yes_2"
  ),
  reply_yes_2: line(
    "reply_yes_2",
    "Mira",
    "Good. That's all the ceremony there is.",
    "merge_reply"
  ),
  reply_maybe_1: line(
    "reply_maybe_1",
    "You",
    "You tell yourself you'll watch first. That's allowed. It's also familiar.",
    "reply_maybe_2"
  ),
  reply_maybe_2: line(
    "reply_maybe_2",
    "Mira",
    "Watching is a seat at the table. Take it.",
    "merge_reply"
  ),
  reply_no_1: line(
    "reply_no_1",
    "You",
    "Not this month. You say it without apology, and mean about half of it.",
    "reply_no_2"
  ),
  reply_no_2: line(
    "reply_no_2",
    "Narration",
    "Mira types 'okay' and doesn't add a period. You notice.",
    "merge_reply"
  ),
  merge_reply: line(
    "merge_reply",
    "Narration",
    "Later that day, the mission lands. It asks for twenty minutes.",
    "common_4",
    "evening"
  ),
  common_4: line(
    "common_4",
    "Narration",
    "You have twenty minutes. You also have every excuse you've ever used.",
    "gate_reply"
  ),
  gate_reply: {
    id: "gate_reply",
    type: "branch",
    routes: [
      { when: { reply: "yes" }, next: "late_yes" },
      { when: { reply: "maybe" }, next: "late_maybe" },
      { when: { reply: "no" }, next: "late_no" },
    ],
    fallback: "late_no",
  },
  late_yes: line(
    "late_yes",
    "You",
    "You said yes once already. Repeating it is easier than deciding again.",
    "choice_effort"
  ),
  late_maybe: line(
    "late_maybe",
    "You",
    "Watching didn't make the twenty minutes appear. You knew it wouldn't.",
    "choice_effort"
  ),
  late_no: line(
    "late_no",
    "Narration",
    "The message is still on your screen. You've read it four times.",
    "choice_effort"
  ),

  // ---- Choice 3: the twenty minutes --------------------------------------
  choice_effort: {
    id: "choice_effort",
    type: "choice",
    speaker: "Narration",
    prompt: "The twenty minutes are yours. What do you actually do?",
    scene: "evening",
    options: [
      {
        id: "effort_now",
        label: "Do it now, badly",
        hint: "The kettle is boiling over.",
        set: { effort: "now", acted: true },
        next: "effort_now_1",
      },
      {
        id: "effort_smaller",
        label: "Do five minutes instead",
        hint: "Five honest ones.",
        set: { effort: "smaller", acted: true },
        next: "effort_smaller_1",
      },
      {
        id: "effort_later",
        label: "Put it in the later pile",
        hint: "The pile has a lid now.",
        set: { effort: "later" },
        next: "effort_later_1",
      },
    ],
  },
  effort_now_1: line(
    "effort_now_1",
    "Narration",
    "You do it badly, halfway, with the kettle boiling over. You do it.",
    "effort_now_2"
  ),
  effort_now_2: line(
    "effort_now_2",
    "You",
    "That's the whole trick. It was never about doing it well.",
    "close_1"
  ),
  effort_smaller_1: line(
    "effort_smaller_1",
    "Narration",
    "You give it five minutes instead of twenty. Five honest ones.",
    "effort_smaller_2"
  ),
  effort_smaller_2: line(
    "effort_smaller_2",
    "You",
    "Smaller is still a step. You say it like you mean it this time.",
    "close_1"
  ),
  effort_later_1: line(
    "effort_later_1",
    "Narration",
    "You put it in the 'later' pile. The pile has a lid now and everything.",
    "effort_later_2"
  ),
  effort_later_2: line(
    "effort_later_2",
    "You",
    "Tomorrow is a very polite way of saying no.",
    "close_1"
  ),

  // ---- Close --------------------------------------------------------------
  close_1: line(
    "close_1",
    "Narration",
    "The month is four weeks long. You only had to answer for today.",
    "close_2",
    "close"
  ),
  close_2: line(
    "close_2",
    "Mira",
    "Come back whenever you can. There's no streak to protect here.",
    "the_end"
  ),
  the_end: {
    id: "the_end",
    type: "end",
    scene: "close",
  },
};

export const START_NODE = "open_1";

export const chapterFor = (nodeId: string): string => {
  if (nodeId.startsWith("open_") || nodeId === "choice_morning") return "I · The quiet minute";
  if (nodeId.startsWith("react_") || nodeId.startsWith("late_") || nodeId === "gate_morning")
    return "I · The quiet minute";
  if (nodeId.startsWith("reply_") || nodeId === "choice_reply" || nodeId === "common_3")
    return "II · The invitation";
  if (nodeId.startsWith("effort_") || nodeId === "choice_effort" || nodeId === "common_4")
    return "III · Twenty minutes";
  if (nodeId.startsWith("close_") || nodeId === "the_end") return "IV · Tomorrow";
  return "I · The quiet minute";
};

/** Word count, useful when checking the script length against reading time. */
export function wordCount(): number {
  return Object.values(script)
    .filter((node): node is LineNode | ChoiceNode => node.type === "line" || node.type === "choice")
    .reduce((total, node) => {
      const text = node.type === "line" ? `${node.speaker} ${node.text}` : node.prompt;
      return total + text.split(/\s+/).filter(Boolean).length;
    }, 0);
}
