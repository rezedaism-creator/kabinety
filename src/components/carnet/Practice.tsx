import { Fragment, useState } from 'react';
import type { Exercise, Lesson, Work } from '../../lessons/model';
import { judge, warmupKey } from '../../lessons/model';
import { Icon } from './Icon';

export interface PracticeProps {
  work: Work;
  save: (changes: Work) => void;
}
export const completed = (answer?: Work[string]) => answer?.status === 'ok' || answer?.status === 'saved';
const messages = { ok: 'Верно', bad: 'Попробуйте ещё раз', accent: 'Проверьте акценты и написание', saved: 'Ответ сохранён', shown: 'Ключ' };

function Matching({ lessonId, ex, work, save }: PracticeProps & { lessonId: string; ex: Exercise }) {
  const key = (i: number) => lessonId + '/' + ex.id + '/' + i;
  const [page, setPage] = useState(0);
  const start = page * 10, visible = ex.items.slice(start, start + 10);
  return <div className="matching">
    <p className="meta">Пары {start + 1}–{Math.min(start + 10, ex.items.length)} из {ex.items.length}</p>
    {visible.map((item, localIndex) => {
      const i = start + localIndex;
      const answer = work[key(i)];
      return <div className="pair-row" key={item.q}>
        <label htmlFor={key(i)} lang="fr">{item.q}</label>
        <div><select id={key(i)} value={answer?.value ?? ''} className={answer?.status ?? ''} onChange={e => save({ [key(i)]: { value: e.target.value } })}>
          <option value="">Выберите перевод</option>{[...item.options!.slice(i % item.options!.length), ...item.options!.slice(0, i % item.options!.length)].map(opt => <option key={opt}>{opt}</option>)}
        </select>{answer?.status && <small className="pair-result" role="status">{answer.status === 'ok' ? 'Верно' : 'Верная пара — ' + item.answers[0]}</small>}</div>
      </div>;
    })}
    <button className="primary" onClick={() => save(Object.fromEntries(visible.map((item, localIndex) => {
      const i = start + localIndex;
      const value = work[key(i)]?.value ?? '';
      return [key(i), { value, status: judge(value, item.answers) }];
    })))}>Проверить эти пары</button>
    {ex.items.length > 10 && <div className="pager"><button disabled={page === 0} onClick={() => setPage(page - 1)}>Предыдущие пары</button><span>{page + 1} / {Math.ceil(ex.items.length / 10)}</span><button disabled={start + 10 >= ex.items.length} onClick={() => setPage(page + 1)}>Следующие пары</button></div>}
  </div>;
}

function QuestionCard({ lessonId, ex, work, save, warmupIndex }: PracticeProps & { lessonId: string; ex: Exercise; warmupIndex?: number }) {
  const [practiceIndex, setIndex] = useState(0);
  const index = warmupIndex ?? practiceIndex;
  const warmup = warmupIndex !== undefined;
  const [keyOpen, setKeyOpen] = useState(false);
  const item = ex.items[index];
  const key = warmup ? warmupKey(lessonId, index) : lessonId + '/' + ex.id + '/' + index;
  const { value = '', status } = work[key] ?? {};
  const pieces = item.pieces ?? [];
  const picked = pieces.length && value ? value.split(',').map(Number).filter(i => Number.isInteger(i) && i >= 0 && i < pieces.length) : [];
  const edit = (nextValue: string) => { setKeyOpen(false); save({ [key]: { value: nextValue } }); };
  const check = () => {
    const answer = pieces.length ? picked.map(i => pieces[i]).join(' ') : value;
    const result = ex.free ? (answer.trim() ? 'saved' : 'bad') : judge(answer, item.answers);
    setKeyOpen(false);
    save({ [key]: { value, status: result } });
  };
  const move = (next: number) => { setIndex(next); setKeyOpen(false); };
  const checked = Boolean(status && status !== 'shown');
  const locked = warmup && checked;
  return <div className="question-box">
    <div className="question-position">Задание {index + 1} из {ex.items.length}</div>
    <p id={key + '-prompt'} className="question-prompt">{item.q}</p>
    {item.options ? <div className="options" role="group" aria-labelledby={key + '-prompt'}>
      {item.options.map(opt => {
        const correct = checked && item.answers.includes(opt);
        const wrong = checked && value === opt && !correct;
        return <button type="button" key={opt} aria-pressed={value === opt} disabled={locked} className={correct ? 'answer-yes' : wrong ? 'answer-no' : ''} onClick={() => warmup ? save({ [key]: { value: opt, status: judge(opt, item.answers) } }) : edit(opt)}>{correct && <Icon name="check" size={17}/>} {opt}</button>;
      })}
    </div> : pieces.length ? <div className="word-order">
      <div className="assembled" aria-label="Собранная фраза">{picked.length ? picked.map((part, pos) => <button key={part} disabled={locked} onClick={() => edit(picked.filter((_, i) => i !== pos).join(','))} aria-label={'Убрать: ' + pieces[part]}>{pieces[part]}</button>) : <span>Выберите фрагменты по порядку</span>}</div>
      <div className="options">{pieces.map((_, i) => (i + Math.ceil(pieces.length / 2)) % pieces.length).map(i => <button key={i} disabled={locked || picked.includes(i)} onClick={() => edit([...picked, i].join(','))}>{pieces[i]}</button>)}</div>
    </div> : ex.free ? <textarea aria-labelledby={key + '-prompt'} lang="fr" rows={4} value={value} onChange={e => edit(e.target.value)} placeholder="Ваш ответ по-французски"/> :
      <input readOnly={locked} aria-labelledby={key + '-prompt'} lang="fr" value={value} onChange={e => edit(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !locked && (!warmup || value.trim())) check(); }} autoComplete="off" placeholder="Ваш ответ" className={status ?? ''}/>}
    {(!warmup || (!item.options && !locked)) && <div className="answer-actions"><button className="primary" disabled={warmup && (pieces.length ? picked.length !== pieces.length : !value.trim())} onClick={check}>{ex.free ? 'Сохранить ответ' : 'Проверить'}</button>
      {!warmup && item.answers.length > 0 && <button className="quiet" aria-expanded={keyOpen} onClick={() => setKeyOpen(!keyOpen)}>{keyOpen ? 'Скрыть' : ex.free ? 'Образец ответа' : 'Показать ключ'}</button>}
    </div>}
    {checked && <div role="status" className={'feedback ' + status}>{status === 'ok' && <Icon name="check" size={17}/>} {warmup && status === 'bad' ? 'Неверно' : messages[status!]}{warmup && <small>Правильный ответ — {item.answers.join(' / ')}</small>}{item.explanation && <small>{item.explanation}</small>}{item.hint && <small>{item.hint}</small>}{!warmup && status === 'bad' && item.q.startsWith('Переведите') && <small>Образец показывает один из правильных переводов.</small>}</div>}
    {keyOpen && <div className="answer-key"><strong>{ex.free ? 'Образец ответа' : 'Ключ'}</strong><span>{item.answers.join(' / ')}</span></div>}
    {!warmup && ex.items.length > 1 && <div className="pager"><button disabled={!index} onClick={() => move(index - 1)}><Icon name="back" size={16}/>Назад</button><button disabled={index === ex.items.length - 1} onClick={() => move(index + 1)}>Далее<Icon name="arrow" size={16}/></button></div>}
  </div>;
}

export function Warmup({ lessonId, warmup, work, save }: PracticeProps & { lessonId: string; warmup: NonNullable<Lesson['warmup']> }) {
  const { items, instruction } = warmup;
  const keys = items.map((_, i) => warmupKey(lessonId, i));
  const firstUnanswered = keys.findIndex(key => !work[key]?.status);
  const [index, setIndex] = useState(firstUnanswered < 0 ? items.length : firstUnanswered);
  const score = keys.filter(key => work[key]?.status === 'ok').length;

  function restart() {
    save(Object.fromEntries(keys.map(key => [key, { value: '' }])));
    setIndex(0);
  }

  return <article className="panel exercise warmup">
    <div className="exercise-body">
      {index === items.length ? <>
        <p className="final-score" role="status">Верно {score} из {items.length}</p>
        <button className="primary" onClick={restart}>Пройти ещё раз</button>
      </> : <>
        <p className="instruction">{instruction}</p>
        <QuestionCard key={index} lessonId={lessonId} ex={{ ...warmup, id: 'warmup' }} work={work} save={save} warmupIndex={index}/>
        {work[keys[index]]?.status && <div className="answer-actions">
          <button className="primary" onClick={() => setIndex(index + 1)}>{index + 1 === items.length ? 'Показать результат' : 'Далее'}</button>
        </div>}
      </>}
    </div>
  </article>;
}

export function Exercises({ lessonId, exercises, work, save }: PracticeProps & { lessonId: string; exercises: Exercise[] }) {
  const [open, setOpen] = useState<string | undefined>(exercises[0]?.id);
  return <div className="exercise-list">{exercises.map(ex => {
    const done = ex.items.filter((_, i) => completed(work[lessonId + '/' + ex.id + '/' + i])).length;
    return <article className="exercise panel" key={ex.id}>
      <h3><button className="exercise-heading" aria-expanded={open === ex.id} onClick={() => setOpen(open === ex.id ? undefined : ex.id)}>
        <span>{ex.title}</span><small>{done} / {ex.items.length}</small><Icon name="down" size={18}/>
      </button></h3>
      {open === ex.id && <div className="exercise-body"><p className="instruction">{ex.instruction}</p>
        {ex.matching ? <Matching lessonId={lessonId} ex={ex} work={work} save={save}/> : <QuestionCard lessonId={lessonId} ex={ex} work={work} save={save}/>}
      </div>}
    </article>;
  })}</div>;
}

export function FinalText({ lesson, work, save }: PracticeProps & { lesson: Lesson }) {
  const [showKey, setShowKey] = useState(false);
  const { gaps, paragraphs, title } = lesson.final;
  const key = (i: number) => lesson.id + '/final/' + i;
  const checked = gaps.every((_, i) => work[key(i)]?.status);
  const score = gaps.filter((_, i) => completed(work[key(i)])).length;
  function check() {
    save(Object.fromEntries(gaps.map((gap, i) => {
      const value = work[key(i)]?.value ?? '';
      return [key(i), { value, status: judge(value, [gap.answer]) }];
    })));
  }
  function passage(solution: boolean) {
    return paragraphs.map((paragraph, p) => <p lang="fr" key={p}>{paragraph.split(/(\{\{\d+\}\})/g).map((part, pos) => {
      if (!part.startsWith('{{')) return part;
      const i = Number(part.slice(2, -2));
      const gap = gaps[i];
      if (solution) return <mark key={pos}>{gap.answer}</mark>;
      const answer = work[key(i)];
      return <Fragment key={pos}><span className="gap"><select value={answer?.value ?? ''} aria-label={'Пропуск ' + (i + 1)} className={answer?.status ?? ''} onChange={e => { setShowKey(false); save({ [key(i)]: { value: e.target.value } }); }}>
        <option value="">{i + 1}. …</option>{gap.options.map(opt => <option key={opt}>{opt}</option>)}
      </select>{answer?.status === 'ok' && <span className="gap-check" aria-label="Верно"><Icon name="check" size={15}/></span>}
      {answer?.status === 'bad' && <small className="gap-key">Верно — {gap.answer}</small>}</span></Fragment>;
    })}</p>);
  }
  return <article className="panel final-text"><div className="eyeline"><Icon name="edit" size={17}/>{gaps.length} пропусков</div>
    <h2 lang="fr">{title}</h2><p className="instruction">Выберите подходящую форму в каждом пропуске и проверьте весь текст.</p>
    <div className="passage">{passage(false)}</div>
    <div className="answer-actions"><button className="primary" onClick={check}>Проверить текст</button>
      {checked && <button className="quiet" aria-expanded={showKey} onClick={() => setShowKey(!showKey)}>{showKey ? 'Скрыть ключ' : 'Показать ключ'}</button>}
      {checked && <button className="quiet" onClick={() => { setShowKey(false); save(Object.fromEntries(gaps.map((_, i) => [key(i), { value: '' }]))); }}><Icon name="repeat" size={15}/>Начать заново</button>}
    </div>
    {checked && <p className="final-score" role="status">Верно {score} из {gaps.length}</p>}
    {checked && showKey && <div className="solution"><h3>Ключ</h3>{passage(true)}</div>}
  </article>;
}
