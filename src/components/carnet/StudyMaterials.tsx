import { useEffect, useState } from 'react';
import type { Lesson, RuleTable } from '../../lessons/model';
import { norm } from '../../lessons/model';
import { Icon } from './Icon';

export function WordList({ lesson }: { lesson: Lesson }) {
  const [query, setQuery] = useState('');
  const search = norm(query);
  let start = 0;
  const groups = (lesson.vocabGroups ?? [{ title: '', size: lesson.vocab.length }]).map(({ title, size }) => {
    const words = lesson.vocab.slice(start, start + size).filter(pair => pair.some(text => norm(text).includes(search)));
    start += size;
    return { title, words };
  }).filter(group => group.words.length);
  return <>
    <label className="word-search"><Icon name="search" size={19}/><input type="search" aria-label="Поиск слова или перевода" placeholder="Найти слово или перевод" value={query} onChange={e => setQuery(e.target.value)}/></label>
    {groups.map(({ title, words }) => <div key={title} className={title ? 'word-group' : undefined}>
      {title && <h2>{title}</h2>}
      <div className="word-grid">{words.map(([fr, ru]) => <article key={fr} className="word panel">
        <h3 lang="fr">{fr}</h3><p>{ru}</p>
      </article>)}</div>
    </div>)}
    {!groups.length && <p role="status">Совпадений нет. Попробуйте другое слово или перевод.</p>}
    {!lesson.errors.length && <LessonNotes lesson={lesson}/>}
  </>;
}

function LessonNotes({ lesson }: { lesson: Lesson }) {
  if (!lesson.notes?.length) return null;
  return <details className="notes panel"><summary>Уточнения к уроку<Icon name="down" size={18}/></summary>
    <dl>{lesson.notes.map(([fr, ru]) => { return <div key={fr}><dt lang="fr">{fr}</dt><dd>{ru}</dd></div>; })}</dl>
  </details>;
}

interface Card { front: string; back: string; note?: string }
interface DeckState { queue: number[]; repeat: number[] }
function newDeck(size: number): DeckState {
  return { queue: Array.from({ length: size }, (_, i) => i), repeat: [] };
}
function storedDeck(key: string, size: number) {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null');
    const valid = (a: unknown): a is number[] => Array.isArray(a) && a.every(i => Number.isInteger(i) && i >= 0 && i < size) && new Set(a).size === a.length;
    if (valid(data?.queue) && valid(data.repeat) && data.repeat.every((i: number) => data.queue.includes(i))) return data as DeckState;
  } catch { /* Storage is optional. */ }
  return newDeck(size);
}

export function Flashcards({ lesson, storageKey, picture, errors = false }: { lesson: Lesson; storageKey: string; picture: string; errors?: boolean }) {
  const cards: Card[] = errors ? lesson.errors.map(e => ({
    front: [e.from, e.prompt].filter(Boolean).join(' · '), back: e.answers.join(' / '), note: e.rule,
  })) : lesson.vocab.map(([fr, ru]) => ({ front: fr, back: ru }));
  const [deck, setDeck] = useState(() => storedDeck(storageKey, cards.length));
  const [reverse, setReverse] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [current, ...rest] = deck.queue;
  const card = cards[current];
  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(deck)); } catch { /* Keep the session in memory. */ } }, [deck, storageKey]);
  const advance = (again: boolean) => {
    const repeated = deck.repeat.filter(i => i !== current);
    setDeck(again ? { queue: [...rest, current], repeat: [...repeated, current] } : { queue: rest, repeat: repeated });
    setFlipped(false);
    setAnnouncement(again ? 'Карточка отложена на повторение.' : 'Карточка отмечена как знакомая.');
  };
  return <div className="deck panel"><div className="deck-head"><span className="eyeline"><Icon name="cards" size={18}/>Карточки</span>
    <span>Освоено {cards.length - deck.queue.length} из {cards.length}</span></div>
    {card ? <>
      {!errors && <div className="direction" role="group" aria-label="Направление перевода">{['FR → RU','RU → FR'].map((label, i) => <button key={label} aria-pressed={reverse === Boolean(i)} onClick={() => { setReverse(Boolean(i)); setFlipped(false); }}>{label}</button>)}</div>}
      <button className={'flashcard' + (flipped ? ' flipped' : '')} aria-label={'Перевернуть карточку: ' + ((flipped !== reverse) ? card.back : card.front)} onClick={() => setFlipped(!flipped)}>
        <img src={picture} alt=""/><span className="flash-inner">
          <small>{errors ? flipped ? 'Исправление' : 'Форма для разбора' : flipped !== reverse ? 'Русский' : 'Français'}{deck.repeat.includes(current) && ' · На повторении'}</small>
          <strong lang={errors ? undefined : flipped !== reverse ? 'ru' : 'fr'}>{flipped !== reverse ? card.back : card.front}</strong>
          {errors && flipped && <span>{card.note}</span>}
          <span className="flip-hint"><Icon name="flip" size={16}/>Перевернуть</span>
        </span>
      </button>
      
      <div className="deck-actions"><button className="quiet" onClick={() => advance(true)}><Icon name="repeat" size={17}/>Повторить</button><button className="primary" onClick={() => advance(false)}><Icon name="check" size={17}/>Знаю</button></div>
    </> : <div className="deck-finished"><Icon name="check" size={30}/><h3>Все карточки пройдены</h3><button className="quiet" onClick={() => { setDeck(newDeck(cards.length)); setFlipped(false); setAnnouncement(''); }}><Icon name="repeat" size={17}/>Пройти ещё раз</button></div>}
    <span className="sr" role="status">{announcement}</span>
  </div>;
}

export function GrammarRules({ lesson, topicId }: { lesson: Lesson; topicId: string }) {
  const topic = lesson.topics.find(t => t.id === topicId)!;
  if (topic.ruleCards?.length) return <div className="grammar-layout">{topic.ruleCards.map((rule, i) => <article className={'panel rule-panel ' + (rule.kind === 'note' ? 'rule-note' : '') + (rule.tables?.length ? ' rule-panel-with-tables' : '')} key={i}>
    <span className={'pill ' + (rule.kind === 'note' ? 'warm' : 'blue')}>{rule.kind === 'note' ? 'Важный нюанс' : 'Правило'}</span>
    <h2>{rule.title}</h2>
    <p><RichText text={rule.text}/></p>
    {rule.tables?.map(table => <GrammarTable key={table.title} table={table}/>)}
    <div className="rule-examples">{rule.examples.map(([fr, ru]) => <div className="example" key={fr}><h3 lang="fr"><RichText text={fr}/></h3><p>{ru}</p></div>)}</div>
  </article>)}</div>;
  return <div className="grammar-layout"><article className="panel rule-panel"><h2>Как это работает</h2><ul>{topic.rules.map(rule => <li key={rule}>{rule}</li>)}</ul></article>
    <div className="example-list"><h2>Примеры</h2>{topic.examples.map(([fr, ru]) => <article className="example panel" key={fr}><h3 lang="fr">{fr}</h3><p>{ru}</p></article>)}</div>
  </div>;
}

function GrammarTable({ table }: { table: RuleTable }) {
  return <div className="rule-table-scroll" role="region" aria-label={table.title} tabIndex={0}>
    <table className="rule-table">
      <caption>{table.title}</caption>
      <thead><tr>{table.columns.map(({ label }) => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{table.rows.map((row, i) => <tr key={i}>{row.map((cell, j) =>
        <td key={j} lang={table.columns[j].lang}><RichText text={cell}/></td>
      )}</tr>)}</tbody>
    </table>
  </div>;
}

export function Corrections({ lesson }: { lesson: Lesson }) {
  const [page, setPage] = useState(0);
  const size = 8;
  const pages = Math.ceil(lesson.errors.length / size);
  return <>
    <LessonNotes lesson={lesson}/>
    <div className="error-grid">{lesson.errors.slice(page * size, (page + 1) * size).map((error, i) => <article className="correction panel" key={page * size + i}>
      <small>{error.from ? 'Исходная форма' : 'Контекст'}</small><div className={error.from ? 'source-form' : ''}>{error.from || error.prompt}</div>
      {error.from && error.prompt && <p className="context">{error.prompt}</p>}
      <small>Форма в этом контексте</small><strong lang="fr">{error.answers.join(' / ')}</strong><p>{error.rule}</p>
    </article>)}</div>
    {pages > 1 && <div className="pager list-pager"><button disabled={!page} onClick={() => setPage(page - 1)}><Icon name="back" size={16}/>Назад</button><span aria-live="polite">{page + 1} / {pages}</span><button disabled={page + 1 === pages} onClick={() => setPage(page + 1)}>Далее<Icon name="arrow" size={16}/></button></div>}
  </>;
}

function RichText({ text }: { text: string }) {
  return <>{text.split(/(\[\[.*?\]\])/gs).map((part, i) => part.startsWith('[[') ? <mark key={i}>{part.slice(2, -2)}</mark> : part)}</>;
}

