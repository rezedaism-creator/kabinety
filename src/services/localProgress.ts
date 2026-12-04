import type { Work } from '../lessons/model';

export interface Progress {
  work: Work;
  drafts: Record<string, string>;
}

function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); }
  catch { return null; }
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readWork(value: unknown): Work {
  return Object.fromEntries(Object.entries(record(value)).filter(([key, entry]) => {
    const { value, status } = record(entry);
    return /^[\w-]+\/[\w-]+\/\d+$/.test(key) && typeof value === 'string' &&
      (status === undefined || ['ok', 'accent', 'bad', 'saved', 'shown'].includes(status as string));
  })) as Work;
}

export function readProgress(key: string, lessonIds: string[]): Progress {
  const stored = record(read(key));
  const drafts: Progress['drafts'] = Object.create(null);
  for (const id of lessonIds) {
    const draft = record(stored.drafts)[id] ?? record(read(key + '/homework/' + id)).text;
    if (typeof draft === 'string') drafts[id] = draft;
  }
  return { work: stored.work ? readWork(stored.work) : { ...readWork(stored), ...readWork(read(key + '/pending')) }, drafts };
}

export function saveProgress(key: string, progress: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(progress));
    localStorage.removeItem(key + '/pending');
  } catch { /* Continue with the in-memory state. */ }
}
