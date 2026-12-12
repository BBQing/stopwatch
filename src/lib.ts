import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * A task is timed (`seconds`) or rep-based (`reps`, waits for a button press).
 * `sets` = how many times it is done in a row (default 1); `pause` = rest after each set.
 */
export type Step = { label: string; seconds?: number; reps?: number; sets?: number; pause?: number };
/**
 * A block runs its tasks, `repeat` times. `pause` is the rest after each round of the block;
 * it replaces the pause of the block's last task.
 */
export type Block = { id: string; repeat: number; pause?: number; steps: Step[] };
export type Schedule = { id: string; name: string; blocks: Block[] };

/** One playable item after expanding sets and repeats. */
export type FlatStep = {
  kind: 'task' | 'pause';
  label: string;
  seconds?: number;
  reps?: number;
  set: number;
  sets: number;
  round: number;
  rounds: number;
  block: number;
  blocks: number;
};

export function flatten(s: Schedule): FlatStep[] {
  const out: FlatStep[] = [];
  s.blocks.forEach((b, bi) => {
    for (let r = 1; r <= b.repeat; r++) {
      b.steps.forEach((t, ti) => {
        const sets = t.sets ?? 1;
        for (let k = 1; k <= sets; k++) {
          const pos = { set: k, sets, round: r, rounds: b.repeat, block: bi + 1, blocks: s.blocks.length };
          out.push({ kind: 'task', label: t.label, seconds: t.seconds, reps: t.reps, ...pos });
          const isLastOfBlock = ti === b.steps.length - 1 && k === sets;
          // The block's pause replaces the last task's pause after the block's final set.
          const pause = isLastOfBlock && b.pause ? b.pause : t.pause;
          if (pause) out.push({ kind: 'pause', label: 'Rest', seconds: pause, ...pos });
        }
      });
    }
  });
  // Nothing follows the end of the schedule, so a trailing rest is pointless.
  if (out.length && out[out.length - 1].kind === 'pause') out.pop();
  return out;
}

export const totalSeconds = (s: Schedule) => flatten(s).reduce((a, x) => a + (x.seconds ?? 0), 0);
export const hasRepSteps = (s: Schedule) => s.blocks.some((b) => b.steps.some((x) => x.seconds === undefined));

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Parses "0:30", "1:15", "1:02:03" or plain seconds ("90"). Returns null if invalid or zero. */
export function parseDuration(text: string): number | null {
  const parts = text.trim().split(':');
  if (parts.length > 3) return null;
  let total = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p.trim())) return null;
    total = total * 60 + parseInt(p, 10);
  }
  return total > 0 ? total : null;
}

export function parseReps(t: string): number | null {
  return /^\d+$/.test(t.trim()) && parseInt(t, 10) >= 1 ? parseInt(t, 10) : null;
}

export function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

const KEY = 'schedules';

export async function loadSchedules(): Promise<Schedule[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    // Migrate schedules saved before blocks existed (flat `steps` list).
    return (JSON.parse(raw) as any[]).map((s) =>
      s.blocks ? s : { id: s.id, name: s.name, blocks: [{ id: newId(), repeat: 1, steps: s.steps }] },
    ) as Schedule[];
  } catch {
    return [];
  }
}

export const saveSchedules = (s: Schedule[]) => AsyncStorage.setItem(KEY, JSON.stringify(s));
