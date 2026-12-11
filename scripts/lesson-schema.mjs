const object = value => value && typeof value === 'object' && !Array.isArray(value);
export const safeId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(value) && !['__proto__', 'prototype', 'constructor'].includes(value);
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const string = (value, max, label, allowEmpty = false) => {
  if (typeof value !== 'string' || value.length > max || (!allowEmpty && !value.trim())) fail(422, 'Проверьте поле «' + label + '».');
};
const list = (value, max, check) => {
  if (!Array.isArray(value) || value.length > max) fail(422, 'Некорректный список в уроке.');
  value.forEach(check);
};
const strings = (value, max = 200) => list(value, max, item => string(item, 16000, 'Текст', true));
const pair = value => { if (!Array.isArray(value) || value.length !== 2) fail(422, 'Некорректная пара слов.'); value.forEach(item => string(item, 4000, 'Словарь', true)); };

const smiley = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3|[:;=8][-^']?[)(DPp\/\\]|\^_\^/u;
function warmupText(value, label) {
  string(value, 16000, label);
  if (smiley.test(value)) fail(422, 'В разминке не должно быть смайликов.');
}

function validateWarmup(warmup) {
  if (!object(warmup)) fail(422, 'Некорректная разминка.');
  warmupText(warmup.title, 'Название разминки');
  warmupText(warmup.instruction, 'Задание разминки');
  if (/[\r\n\u2028\u2029]/u.test(warmup.instruction)) fail(422, 'Инструкция разминки должна занимать одну строку.');
  if (!Array.isArray(warmup.items) || warmup.items.length < 6 || warmup.items.length > 8) fail(422, 'В разминке должно быть от 6 до 8 заданий.');
  let longAnswers = 0;
  for (const item of warmup.items) {
    if (!object(item) || 'audio' in item || 'free' in item) fail(422, 'Некорректное задание разминки.');
    warmupText(item.q, 'Вопрос');
    list(item.answers, 200, answer => warmupText(answer, 'Ответ'));
    if (!item.answers.length) fail(422, 'Добавьте ответ к заданию разминки.');
    const answers = item.answers.map(answer => answer.trim());
    for (const key of ['hint', 'explanation']) if (item[key] !== undefined) warmupText(item[key], key);
    if (item.options !== undefined) {
      if (item.pieces !== undefined || !Array.isArray(item.options) || item.options.length < 2 || item.options.length > 4) fail(422, 'Добавьте от 2 до 4 вариантов ответа.');
      item.options.forEach(option => warmupText(option, 'Вариант ответа'));
      const options = item.options.map(option => option.trim());
      if (new Set(options).size !== options.length || !options.some(option => answers.includes(option))) fail(422, 'Проверьте варианты ответа в разминке.');
    } else if (item.pieces !== undefined) {
      list(item.pieces, 200, piece => warmupText(piece, 'Фрагмент'));
      if (item.pieces.length < 2 || !answers.includes(item.pieces.map(piece => piece.trim()).join(' '))) fail(422, 'Фрагменты разминки должны составлять правильный ответ.');
    } else if (answers.some(answer => answer.split(/\s+/u).length > 3)) {
      longAnswers++;
    }
  }
  if (longAnswers > 1) fail(422, 'В разминке допускается только один длинный ответ.');
}

export function validateLesson(input) {
  if (!object(input) || !safeId(input.id)) fail(422, 'У урока должен быть постоянный номер.');
  string(input.date, 100, 'Дата');
  const date = input.sortDate ?? input.date;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date + 'T12:00:00Z')) || new Date(date + 'T12:00:00Z').toISOString().slice(0, 10) !== date) fail(422, 'Проверьте дату урока.');
  for (const key of ['title', 'subtitle', 'book']) string(input[key], 2000, key, key !== 'title');
  if (!['house', 'renovation', 'phone', 'switch', 'street', 'gallery', 'radio', 'painting'].includes(input.art)) fail(422, 'Выберите иллюстрацию урока.');
  // No executable files, HTML rendering, remote imports, or environment expansion.
  const serialized = JSON.stringify(input);
  if (new TextEncoder().encode(serialized).byteLength > 768 * 1024) fail(413, 'Урок слишком большой.');
  const walk = (value, depth = 0) => {
    if (depth > 16) fail(422, 'Слишком сложная структура урока.');
    if (typeof value === 'string') string(value, 32000, 'Текст', true);
    else if (Array.isArray(value)) { if (value.length > 1000) fail(422, 'Слишком длинный список.'); value.forEach(v => walk(v, depth + 1)); }
    else if (object(value)) for (const [key, v] of Object.entries(value)) {
      if (['__proto__', 'prototype', 'constructor'].includes(key)) fail(422, 'Некорректное поле.');
      walk(v, depth + 1);
    }
    else if (value !== null && typeof value !== 'boolean' && !(typeof value === 'number' && Number.isFinite(value))) fail(422, 'Некорректное значение.');
  };
  walk(input);
  if (input.warmup !== undefined) validateWarmup(input.warmup);
  const exerciseIds = new Set(input.warmup ? ['warmup'] : []);
  const exercise = ex => {
    if (!object(ex) || !safeId(ex.id) || exerciseIds.has(ex.id) || ['final', 'pairs', 'corrections'].includes(ex.id)) fail(422, 'Номера упражнений должны быть уникальными.');
    exerciseIds.add(ex.id);
    string(ex.title, 2000, 'Название упражнения'); string(ex.instruction, 16000, 'Задание', true);
    for (const key of ['free', 'matching']) if (ex[key] !== undefined && typeof ex[key] !== 'boolean') fail(422, 'Некорректный тип упражнения.');
    list(ex.items, 300, item => {
      if (!object(item)) fail(422, 'Некорректный вопрос.');
      string(item.q, 16000, 'Вопрос'); strings(item.answers);
      for (const key of ['options', 'pieces']) if (item[key] !== undefined) strings(item[key]);
      for (const key of ['hint', 'explanation', 'audio']) if (item[key] !== undefined) string(item[key], 16000, key, true);
    });
  };
  list(input.vocab, 500, pair); list(input.vocabularyExercises, 100, exercise);
  if (input.vocabGroups !== undefined) {
    list(input.vocabGroups, 100, group => {
      if (!object(group) || !Number.isInteger(group.size) || group.size < 1) fail(422, 'Некорректная рубрика словаря.');
      string(group.title, 2000, 'Рубрика');
    });
    if (input.vocabGroups.reduce((sum, group) => sum + group.size, 0) !== input.vocab.length) fail(422, 'Рубрики должны охватывать весь словарь.');
  }
  const topicIds = new Set(input.warmup ? ['warmup'] : []);
  list(input.topics, 100, topic => {
    if (!object(topic) || !safeId(topic.id) || topicIds.has(topic.id)) fail(422, 'Проверьте номера разделов.');
    topicIds.add(topic.id); string(topic.title, 2000, 'Раздел'); strings(topic.rules); list(topic.examples, 300, pair); list(topic.exercises, 100, exercise);
    if (topic.ruleCards !== undefined) list(topic.ruleCards, 100, card => {
      if (!object(card)) fail(422, 'Некорректное правило.');
      string(card.title, 2000, 'Правило', true); string(card.text, 16000, 'Правило', true); list(card.examples, 300, pair);
      if (card.kind !== undefined && !['rule', 'note'].includes(card.kind)) fail(422, 'Некорректный тип правила.');
      if (card.tables !== undefined) list(card.tables, 100, table => {
        if (!object(table)) fail(422, 'Некорректная таблица.');
        string(table.title, 2000, 'Таблица', true);
        list(table.columns, 20, column => {
          if (!object(column)) fail(422, 'Некорректный столбец.');
          string(column.label, 2000, 'Столбец', true);
          if (column.lang !== undefined && column.lang !== 'fr') fail(422, 'Некорректный язык столбца.');
        });
        list(table.rows, 300, row => { strings(row, 20); if (row.length !== table.columns.length) fail(422, 'В строке таблицы не хватает ячеек.'); });
      });
    });
  });
  list(input.errors, 300, error => {
    if (!object(error)) fail(422, 'Некорректный разбор ошибки.');
    for (const key of ['from', 'prompt']) if (error[key] !== undefined) string(error[key], 16000, key, true);
    strings(error.answers); string(error.rule, 16000, 'Правило', true);
  });
  if (input.errorExercises !== undefined) list(input.errorExercises, 100, exercise);
  if (input.notes !== undefined) list(input.notes, 300, pair);
  if (input.pronunciationPending !== undefined) strings(input.pronunciationPending);
  if (input.pronunciation !== undefined) list(input.pronunciation, 300, item => {
    if (!object(item)) fail(422, 'Некорректное произношение.');
    for (const key of ['text', 'note', 'audio']) string(item[key], 16000, key, true);
  });
  if (input.homework !== undefined) {
    if (!object(input.homework)) fail(422, 'Некорректная домашняя работа.');
    string(input.homework.title, 2000, 'Домашняя работа'); string(input.homework.instruction, 16000, 'Задание', true); strings(input.homework.prompts);
  }
  if (!object(input.final)) fail(422, 'Добавьте итоговое задание.');
  string(input.final.title, 2000, 'Итоговое задание', true); strings(input.final.paragraphs);
  list(input.final.gaps, 300, gap => { if (!object(gap)) fail(422, 'Некорректный пропуск.'); string(gap.answer, 4000, 'Ответ'); strings(gap.options); });
  return structuredClone(input);
}

