export type Illustration = 'house' | 'renovation' | 'phone' | 'switch' | 'street' | 'gallery' | 'radio' | 'painting';
export type Pair = [string, string];

export interface Question {
  q: string;
  answers: string[];
  options?: string[];
  pieces?: string[];
  hint?: string;
  explanation?: string;
  audio?: string;
}

export interface Exercise {
  id: string;
  title: string;
  instruction: string;
  free?: boolean;
  matching?: boolean;
  items: Question[];
}

export interface RuleTable {
  title: string;
  columns: { label: string; lang?: 'fr' }[];
  rows: string[][];
}

export interface Topic {
  id: string;
  title: string;
  rules: string[];
  examples: Pair[];
  exercises: Exercise[];
  ruleCards?: { title: string; text: string; kind?: 'rule' | 'note'; examples: Pair[]; tables?: RuleTable[] }[];
}

export interface Correction {
  from?: string;
  prompt?: string;
  answers: string[];
  rule: string;
}

export interface Lesson {
  sortDate?: string;
  id: string;
  date: string;
  title: string;
  subtitle: string;
  book: string;
  art: Illustration;
  warmup?: { title: string; instruction: string; items: Question[] };
  vocab: Pair[];
  vocabGroups?: { title: string; size: number }[];
  vocabularyExercises: Exercise[];
  topics: Topic[];
  errors: Correction[];
  notes?: Pair[];
  errorExercises?: Exercise[];
  pronunciation?: { text: string; note: string; audio: string }[];
  pronunciationPending?: string[];
  homework?: { title: string; instruction: string; prompts: string[] };
  final: {
    title: string;
    paragraphs: string[];
    gaps: { answer: string; options: string[] }[];
  };
}

export type Status = 'ok' | 'accent' | 'bad' | 'saved' | 'shown';
export type Work = Record<string, { value: string; status?: Status }>;

export function norm(value: string) {
  return value.normalize('NFC').replace(/[’‘`´]/g, "'").replace(/['’]\s+/g, "'")
    .replace(/[\u00a0\u202f]/g, ' ').toLowerCase().replace(/[,;:!?]/g, ' ')
    .replace(/^[\s«"]+|[\s.!?…»"]+$/g, '').replace(/\s+/g, ' ').trim();
}

function strip(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/-/g, ' ');
}

export function judge(value: string, answers: string[]): Status {
  const input = norm(value);
  if (!input) return 'bad';
  if (answers.some(answer => norm(answer) === input)) return 'ok';
  if (answers.some(answer => strip(norm(answer)) === strip(input))) return 'accent';
  return 'bad';
}

export function errorPractice(lesson: Lesson): Exercise[] {
  if (!lesson.errors.length) return [];
  if (lesson.errorExercises?.some(ex => ex.id === 'lesson-errors-v3')) return lesson.errorExercises;
  return [...(lesson.errorExercises ?? []), {
    id: 'corrections',
    title: 'Исправьте ошибки урока',
    instruction: 'Найдите ошибку в исходной реплике и перепишите её правильно. Учитывайте указанный контекст.',
    items: lesson.errors.map(error => ({
      q: error.from ? [error.from, error.prompt].filter(Boolean).join(' · ') : error.prompt!,
      answers: error.answers,
    })),
  }];
}

export function vocabularyPractice(lesson: Lesson): Exercise[] {
  const pairs = lesson.vocab;
  if (lesson.vocabularyExercises.some(ex => ex.matching)) return lesson.vocabularyExercises.filter(ex => !ex.free);
  return [...lesson.vocabularyExercises.filter(ex => !ex.free), {
    id: 'pairs', title: 'Сопоставьте слова', instruction: 'Подберите русский перевод к каждому выражению.',
    matching: true, items: pairs.map(([fr, ru], i) => ({ q: fr, answers: [ru], options: [...new Set([ru, ...[3,7,11].map(offset => pairs[(i + offset) % pairs.length][1])])] })),
  }];
}

export function homeworkFor(lesson: Lesson) {
  const writing = writingExercises(lesson);
  return lesson.homework ?? (writing.length ? {
    title: 'Письменная работа',
    instruction: 'Подготовьте связный ответ по плану.',
    prompts: writing.flatMap(ex => ex.items.map(item => item.q)),
  } : undefined);
}

export function writingExercises(lesson: Lesson): Exercise[] {
  return [...lesson.vocabularyExercises, ...lesson.topics.flatMap(topic => topic.exercises)].filter(ex => ex.free);
}

export const warmupKey = (lessonId: string, index: number) => lessonId + '/warmup/' + index;

export function answerKeys(lesson: Lesson): string[] {
  const exercises = [...vocabularyPractice(lesson), ...lesson.topics.flatMap(t => t.exercises).filter(ex => !ex.free), ...errorPractice(lesson)];
  return [
    ...(lesson.warmup?.items.map((_, i) => warmupKey(lesson.id, i)) ?? []),
    ...exercises.flatMap(ex => ex.items.map((_, i) => lesson.id + '/' + ex.id + '/' + i)),
    ...lesson.final.gaps.map((_, i) => lesson.id + '/final/' + i),
  ];
}
