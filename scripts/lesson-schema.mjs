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
  const exerciseIds = new Set();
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
  const topicIds = new Set();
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

