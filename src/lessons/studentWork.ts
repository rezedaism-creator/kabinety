import type { Lesson, Work } from './model';
import { errorPractice, vocabularyPractice } from './model';

export interface SavedAnswer {
 key: string; section: string; sectionTitle: string; question: string;
 value: string; status?: Work[string]['status']; answers: string[];
}

export function savedAnswers(lesson: Lesson, work: Work): SavedAnswer[] {
 const catalog = new Map<string, Omit<SavedAnswer, 'key' | 'value' | 'status'> & { pieces?: string[] }>();
 const groups = [
  { section: 'vocab', title: 'Лексика', exercises: vocabularyPractice(lesson) },
  ...lesson.topics.map(t => ({ section: t.id, title: t.title, exercises: t.exercises.filter(ex => !ex.free) })),
  { section: 'errors', title: 'Ошибки урока', exercises: errorPractice(lesson) },
 ];
 for (const group of groups) for (const ex of group.exercises) ex.items.forEach((q, i) => {
  catalog.set(`${lesson.id}/${ex.id}/${i}`, { section: group.section, sectionTitle: group.title, question: q.q, answers: q.answers, pieces: q.pieces });
 });
 lesson.final.gaps.forEach((gap, i) => {
  const paragraph = lesson.final.paragraphs.find(p => p.includes(`{{${i}}}`)) || '';
  const question = paragraph.replace(/\{\{(\d+)\}\}/g, (_, index) => Number(index) === i ? '___' : lesson.final.gaps[Number(index)]?.answer || '…');
  catalog.set(`${lesson.id}/final/${i}`, { section: 'final', sectionTitle: 'Итоговое упражнение', question, answers: [gap.answer] });
 });
 return Object.entries(work).filter(([key, answer]) => key.startsWith(lesson.id + '/') && answer.value.trim()).map(([key, answer]) => {
  const item = catalog.get(key);
  const indices = answer.value.split(',').map(Number);
  const value = item?.pieces && indices.every(i => Number.isInteger(i) && i >= 0 && i < item.pieces!.length)
   ? indices.map(i => item.pieces![i]).join(' ') : answer.value;
  return { key, section: item?.section || '', sectionTitle: item?.sectionTitle || 'Ответ из предыдущей версии урока', question: item?.question || 'Сохранённый ответ', value, status: answer.status, answers: item?.answers || [] };
 });
}
