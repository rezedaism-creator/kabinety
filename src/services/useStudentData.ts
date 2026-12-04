import { useRef, useState } from 'react';
import type { Lesson, Work } from '../lessons/model';
import { writingExercises } from '../lessons/model';
import { readProgress, saveProgress } from './localProgress';
import type { Progress } from './localProgress';

export function useStudentData(storageKey: string, lessons: Lesson[]) {
  const [progress, setProgress] = useState(() => {
    const stored = readProgress(storageKey, lessons.map(lesson => lesson.id));
    for (const lesson of lessons) {
      if (stored.drafts[lesson.id] !== undefined) continue;
      const answers = writingExercises(lesson).flatMap(ex => ex.items.flatMap((item, index) => {
        const value = stored.work[lesson.id + '/' + ex.id + '/' + index]?.value;
        return value?.trim() ? [item.q + '\n' + value] : [];
      }));
      if (answers.length) stored.drafts[lesson.id] = answers.join('\n\n');
    }
    return stored;
  });
  const latest = useRef(progress);
  function update(next: Progress) {
    latest.current = next;
    setProgress(next);
    saveProgress(storageKey, next);
  }
  const saveAnswer = (answers: Work) => update({ ...latest.current, work: { ...latest.current.work, ...answers } });
  const saveDraft = (id: string, text: string) => update({ ...latest.current, drafts: { ...latest.current.drafts, [id]: text } });
  return { progress, saveAnswer, saveDraft };
}
