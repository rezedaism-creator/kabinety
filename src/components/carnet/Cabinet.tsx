import { useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type { Illustration, Lesson } from '../../lessons/model';
import { answerKeys, errorPractice, homeworkFor, vocabularyPractice } from '../../lessons/model';
import { Icon } from './Icon';
import type { IconName } from './Icon';
import { completed, Exercises, FinalText, Warmup } from './Practice';
import { Corrections, Flashcards, GrammarRules, WordList } from './StudyMaterials';
import { PortalShell } from './PortalShell';
import { Homework } from './Homework';
import { useStudentData } from '../../services/useStudentData';
import './carnet.css';
import './portal.css';

interface CabinetProps { name: string; storageKey: string; lessons: Lesson[]; pictures: Partial<Record<Illustration, string>>; cover: string }
type Tab = { id: string; label: string; icon: IconName };
const vocabTabs: Tab[] = [{ id: 'list', label: 'Список', icon: 'list' }, { id: 'cards', label: 'Карточки', icon: 'cards' }, { id: 'practice', label: 'Практика', icon: 'edit' }];
const ruleTabs: Tab[] = [{ id: 'rule', label: 'Правило и примеры', icon: 'book' }, vocabTabs[2]];
const errorTabs: Tab[] = [{ id: 'list', label: 'Разбор', icon: 'list' }, ...vocabTabs.slice(1)];
function Tabs({ tabs, active, base }: { tabs: Tab[]; active: string; base: string }) {
 const handleKey = (event: KeyboardEvent<HTMLAnchorElement>, index: number) => {
  const move = { ArrowRight: (index + 1) % tabs.length, ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
  if (move === undefined) return; event.preventDefault(); document.getElementById('tab-' + tabs[move].id)?.click(); document.getElementById('tab-' + tabs[move].id)?.focus();
 };
 return <div className="tabs" role="tablist" aria-label="Материал раздела">{tabs.map((tab, i) => <a key={tab.id} id={'tab-' + tab.id} href={base + '/' + tab.id} role="tab" aria-selected={tab.id === active} aria-controls="study-panel" tabIndex={tab.id === active ? 0 : -1} onKeyDown={e => handleKey(e, i)}>{tab.label}</a>)}</div>;
}
export function Cabinet({ name, storageKey, lessons, pictures, cover }: CabinetProps) {
 const [hash, setHash] = useState(window.location.hash), [oldest, setOldest] = useState(false);
 const { progress, saveAnswer, saveDraft } = useStudentData(storageKey, lessons);
 const { work, drafts } = progress;
 const heading = useRef<HTMLHeadingElement>(null);
 useEffect(() => { const navigate = () => setHash(window.location.hash); window.addEventListener('hashchange', navigate); return () => window.removeEventListener('hashchange', navigate); }, []);
 const warmupTitle = 'Разминка · 3–5 мин';
 const requestedWarmup = new URLSearchParams(window.location.search).get('w') ??
  (hash.startsWith('#w=') ? new URLSearchParams(hash.slice(1)).get('w') : null);
 const directLesson = lessons.find(lesson => lesson.id === requestedWarmup && lesson.warmup);
 const route = requestedWarmup === null ? hash : '';
 const [lessonId, sectionId, tabId] = route.replace(/^#\/?/, '').split('/');
 const lesson = lessons.find(l => l.id === lessonId), topic = lesson?.topics.find(t => t.id === sectionId);
 const view = !lesson && lessonId === 'results' ? lessonId : 'lessons';
 const section = lesson && (topic || ['vocab','final','homework'].includes(sectionId) ||
  (sectionId === 'errors' && lesson.errors.length) || (sectionId === 'warmup' && lesson.warmup)) ? sectionId : '';
 const title = topic?.title ?? ({ warmup: warmupTitle, vocab: 'Лексика', errors: 'Ошибки урока', final: 'Итоговое упражнение', homework: 'Домашняя работа' }[section] || '');
 const tabs = section === 'vocab' ? vocabTabs : topic ? ruleTabs : section === 'errors' && lesson?.errors.length ? errorTabs : [];
 const tab = tabs.find(t => t.id === tabId)?.id ?? tabs[0]?.id, base = '#/' + lessonId;
 const keys = useMemo(() => Object.fromEntries(lessons.map(l => [l.id, answerKeys(l)])), [lessons]);
 const total = Object.values(keys).flat(), score = total.filter(k => completed(work[k])).length;
 useEffect(() => {
  document.title = directLesson ? [warmupTitle, directLesson.title, 'Carnet'].join(' — ') :
   [lesson ? title : view === 'results' ? 'Результаты' : 'Мои уроки', lesson?.title, name + ' · Carnet'].filter(Boolean).join(' — ');
  window.scrollTo({ top: 0, behavior: 'instant' }); heading.current?.focus({ preventScroll: true });
 }, [directLesson, hash, lesson, name, title, view]);
 if (directLesson?.warmup) {
  const lessonLink = window.location.pathname.replace(/\/?$/, '/') + '#/' + directLesson.id;
  return <div className="carnet">
   <main className="direct-warmup">
    <h1 ref={heading} tabIndex={-1}>{warmupTitle}</h1>
    <p className="direct-warmup-topic">{directLesson.title}</p>
    <Warmup key={directLesson.id} lessonId={directLesson.id} warmup={directLesson.warmup} work={work} save={saveAnswer}/>
    <footer>
     <a href={lessonLink}>Открыть весь урок</a>
     <p>Ваш прогресс сохраняется только в этом браузере на этом устройстве.</p>
    </footer>
   </main>
  </div>;
 }
 const navigation = [
  { href: '#/lessons', title: 'Мои уроки', icon: 'book' as const, active: !!lesson || view === 'lessons' },
  { href: '#/results', title: 'Результаты', icon: 'progress' as const, active: view === 'results' },
 ];
 const lessonCards = (list: Lesson[]) => <div className="lesson-grid">{list.map(l => <a className="card lesson-card" key={l.id} href={'#/' + l.id}><div className="lesson-cover-image"><img src={pictures[l.art] || cover} alt=""/><span className="pill">{l.date}</span></div><div className="lesson-body"><span className="meta">{l.book}</span><h3>{l.title}</h3><div className="lesson-foot"><span>{keys[l.id].filter(k => completed(work[k])).length} из {keys[l.id].length} выполнено</span><span>Открыть</span></div></div></a>)}</div>;
 const header = (h: string, p: string) => <div className="page-head"><div><h1 ref={heading} tabIndex={-1}>{h}</h1><p>{p}</p></div></div>;
 const sections = lesson ? [
  ...(lesson.warmup ? [{ id: 'warmup', title: warmupTitle, icon: 'edit' }] : []),
  ...(lesson.vocab.length ? [{ id: 'vocab', title: 'Лексика', icon: 'book' }] : []), ...lesson.topics.map(t => ({ id: t.id, title: t.title, icon: 'grammar' })),
  ...(lesson.errors.length ? [{ id: 'errors', title: 'Ошибки урока', icon: 'errors' }] : []),
  ...(lesson.final.gaps.length ? [{ id: 'final', title: 'Итоговое упражнение', icon: 'flag' }] : []),
  ...(homeworkFor(lesson) ? [{ id: 'homework', title: 'Домашняя работа', icon: 'edit' }] : []),
 ] : [];
 const study = lesson && section && <>
  <div className="study-section-picker"><label htmlFor="section-select">Раздел урока</label><select id="section-select" value={section} onChange={e => { window.location.hash = '/' + lesson.id + '/' + e.target.value; }}>{sections.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}</select></div>
  {tabs.length > 0 && <Tabs tabs={tabs} active={tab!} base={base + '/' + section}/>}
  <div key={section + '/' + tab} className="tab-body" id="study-panel" role={tabs.length ? 'tabpanel' : undefined} aria-labelledby={tabs.length ? 'tab-' + tab : undefined}>
   {section === 'warmup' && lesson.warmup ? <Warmup key={lesson.id} lessonId={lesson.id} warmup={lesson.warmup} work={work} save={saveAnswer}/> :
    section === 'homework' ? homeworkFor(lesson) ? <Homework lesson={lesson} draft={drafts[lesson.id] ?? ''} save={text => saveDraft(lesson.id, text)}/> : <p>Письменная работа для этого урока не назначена.</p> :
    tab === 'cards' ? <Flashcards lesson={lesson} picture={pictures[lesson.art] || cover} storageKey={storageKey + '/deck/' + lesson.id + '/' + section} errors={section === 'errors'}/> :
    tab === 'practice' ? <Exercises lessonId={lesson.id} exercises={topic?.exercises.filter(ex => !ex.free) ?? (section === 'errors' ? errorPractice(lesson) : vocabularyPractice(lesson))} work={work} save={saveAnswer}/> :
    section === 'vocab' ? <WordList lesson={lesson}/> : section === 'errors' ? <Corrections lesson={lesson}/> :
    section === 'final' ? <FinalText lesson={lesson} work={work} save={saveAnswer}/> : <GrammarRules lesson={lesson} topicId={section}/>}
  </div>
 </>;
 return <PortalShell name={name} navigation={navigation}>
  {lesson ? <><a className="back" href={section ? base : "#/lessons"}><Icon name="back" size={17}/>{section ? "Назад к уроку" : "Назад к моим урокам"}</a>{header(section ? title : lesson.title, lesson.date + ' · ' + lesson.book)}{!section ? <div className="section-grid">{sections.map((s, i) => <a className="card study-tile" key={s.id} href={base + '/' + s.id}><span className={'symbol ' + (i % 3 === 1 ? 'coral' : i % 3 === 2 ? 'green' : '')}><Icon name={s.icon as IconName} size={25}/></span><h3>{s.title}</h3><span className="meta">Открыть раздел</span></a>)}</div> : study}</> :
   view === 'lessons' ? <>{header('Мои уроки', lessons.length ? 'Все занятия и материалы в одном месте.' : '')}
    {lessons.length > 0 && <>
     <label className="sort"><span>Порядок уроков</span><select value={oldest ? 'old' : 'new'} onChange={e => setOldest(e.target.value === 'old')}><option value="new">Сначала новые</option><option value="old">Сначала ранние</option></select></label>
     {lessonCards(oldest ? [...lessons].reverse() : lessons)}
    </>}
    {lessons.length === 0 && <p className="card">Здесь появятся ваши уроки после занятий.</p>}
   </> :
   view === 'results' ? <>{header('Мои результаты', 'Сохранённые ответы и прогресс по урокам.')}<div className="notice">Выполнено верно или сохранено: {score} из {total.length} заданий.</div><div className="stack">{lessons.map(l => { const done = keys[l.id].filter(k => completed(work[k])).length; return <a className="card result-block" key={l.id} href={'#/' + l.id}><h3>{l.title}</h3><span className="meta">{done} из {keys[l.id].length}</span><div className="track"><span style={{ width: (keys[l.id].length ? done / keys[l.id].length * 100 : 0) + '%' }}/></div></a>; })}</div></> :
   null}
 </PortalShell>;
}
