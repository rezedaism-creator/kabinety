import type { Lesson } from '../../lessons/model';
import { homeworkFor } from '../../lessons/model';

export function Homework({ lesson, draft, save }: { lesson: Lesson; draft: string; save: (text: string) => void }) {
  const assignment = homeworkFor(lesson);
  if (!assignment) return null;
  const inputId = 'homework-text-' + lesson.id;

  return <article className="card homework-editor">
    <span className="pill warm">Черновик</span>
    <h2>{assignment.title}</h2><p className="muted">{assignment.instruction}</p>
    {assignment.prompts.length > 0 && <details className="homework-plan"><summary>План для подготовки · {assignment.prompts.length} вопросов</summary><ol>{assignment.prompts.map((q, i) => <li key={i} lang="fr">{q}</li>)}</ol></details>}
    <label className="label" htmlFor={inputId}>Текст по-французски</label>
    <textarea id={inputId} className="field homework-text" lang="fr" value={draft} onChange={e => save(e.target.value)} placeholder="Начните свой рассказ…" maxLength={12000}/>
    <p className="meta">{draft.trim() ? draft.trim().split(/\s+/).length : 0} слов</p>
  </article>;
}
