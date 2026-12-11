import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
import { validateLesson } from '../scripts/lesson-schema.mjs';
import { answerKeys } from '../src/lessons/model.ts';
import { lesson, ordinaryLesson } from './fixtures/warmup.mjs';

test('warmup is optional and its questions count toward lesson progress', () => {
  assert.deepEqual(validateLesson(lesson), lesson);
  assert.deepEqual(validateLesson(ordinaryLesson), ordinaryLesson);
  assert.deepEqual(answerKeys(lesson).filter(key => key.includes('/warmup/')),
    lesson.warmup.items.map((_, i) => 'test-fr/warmup/' + i));
  assert.ok(!answerKeys(ordinaryLesson).some(key => key.includes('/warmup/')));
});

test('invalid warmup questions and instructions are rejected', () => {
  const cases = [
    [warmup => { warmup.items.pop(); }, /от 6 до 8/],
    [warmup => { warmup.items.push(...warmup.items.slice(0, 3)); }, /от 6 до 8/],
    [warmup => { warmup.instruction += '\nВторая строка.'; }, /одну строку/],
    [(_, item) => { item.q = ' '; }, /Вопрос/],
    [(_, item) => { item.answers = []; }, /Добавьте ответ/],
    [(_, item) => { item.answers = [' ']; }, /Ответ/],
    [(_, item) => { item.options = ['le pain']; }, /от 2 до 4/],
    [(_, item) => { item.answers = ['le fromage']; }, /варианты ответа/],
    [warmup => { warmup.items[2].pieces.reverse(); }, /правильный ответ/],
    [(_, item) => { item.explanation = 'Так правильно \u{1f642}'; }, /смайликов/],
    [(_, item) => { item.q += ' :-)'; }, /смайликов/],
    [(_, item) => { item.audio = 'test.mp3'; }, /Некорректное задание/],
    [(_, item) => { item.free = true; }, /Некорректное задание/],
  ];
  for (const [change, expected] of cases) {
    const invalid = structuredClone(lesson);
    change(invalid.warmup, invalid.warmup.items[0]);
    assert.throws(() => validateLesson(invalid), expected);
  }
});

async function loadCabinetRenderer() {
  const { outputFiles } = await build({
    entryPoints: ['tests/fixtures/warmup-render.tsx'],
    bundle: true, platform: 'node', jsx: 'automatic', format: 'cjs',
    loader: { '.css': 'empty' }, packages: 'external', write: false,
  });
  const module = { exports: {} };
  new Function('require', 'module', 'exports', outputFiles[0].text)(
    createRequire(import.meta.url), module, module.exports,
  );
  return module.exports.renderCabinet;
}

test('a direct warmup link shows just the exercise and links to the full lesson', async () => {
  const renderCabinet = await loadCabinetRenderer();
  for (const [hash, search, path] of [
    ['', '?w=test-fr', '/kabinety/s/testcode/'],
    ['#/results', '?w=test-fr', '/kabinety/s/testcode'],
    ['#w=test-fr', '', '/kabinety/s/testcode/'],
  ]) {
    const html = renderCabinet(hash, search, path);
    assert.match(html, /<h1[^>]*>Разминка · 3–5 мин<\/h1>/);
    assert.match(html, /Le petit déjeuner/);
    assert.match(html, /Задание 1 из 6/);
    assert.match(html, /href="\/kabinety\/s\/testcode\/#\/test-fr">Открыть весь урок/);
    assert.doesNotMatch(html, /<nav|<aside|<select|Мои уроки|Результаты|Назад к уроку|Le pain et le lait/);
  }
  for (const [hash, search] of [
    ['#/test-fr', '?w=missing'],
    ['', '?w=test-ordinary'],
    ['#w=test-ordinary', ''],
    ['#/results', '?w='],
    ['', ''],
  ]) {
    const html = renderCabinet(hash, search);
    assert.match(html, /<h1[^>]*>Мои уроки<\/h1>/);
    assert.match(html, /Le pain et le lait/);
    assert.doesNotMatch(html, /Открыть весь урок|Задание 1 из 6/);
  }
});

test('the cabinet renders the warmup first, resumes work and shows its score', async () => {
  const renderCabinet = await loadCabinetRenderer();

  const values = new Map();
  const { readProgress, saveProgress } = await import('../src/services/localProgress.ts');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) },
  });
  const tiles = html => [...html.matchAll(/<h3>([^<]+)<\/h3>/g)].map(match => match[1]);
  assert.equal(tiles(renderCabinet('#/test-fr'))[0], 'Разминка · 3–5 мин');
  assert.equal(tiles(renderCabinet('#/test-ordinary'))[0], 'Лексика');
  assert.doesNotMatch(renderCabinet('#/test-ordinary/warmup'), /Разминка|Задание 1 из 6/);
  assert.match(renderCabinet('#/test-fr/warmup'), /Задание 1 из 6/);

  const work = { 'test-fr/warmup/0': { value: 'le pain', status: 'ok' } };
  saveProgress('test-warmup', { work, drafts: {} });
  assert.match(renderCabinet('#/test-fr/warmup'), /Задание 2 из 6/);
  assert.match(renderCabinet('', '?w=test-fr'), /Задание 2 из 6/);
  Object.assign(work, Object.fromEntries(lesson.warmup.items.slice(1).map((item, i) =>
    ['test-fr/warmup/' + (i + 1), { value: item.answers[0], status: 'ok' }])));
  work['test-fr/warmup/1'] = { value: 'хлеб', status: 'bad' };
  saveProgress('test-warmup', { work, drafts: {} });
  assert.deepEqual(readProgress('test-warmup', [lesson.id]).work, work);
  const result = renderCabinet('#/test-fr/warmup');
  assert.match(result, /Верно 5 из 6/);
  assert.match(result, /Пройти ещё раз/);
  assert.match(renderCabinet('', '?w=test-fr'), /Верно 5 из 6/);

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get() { throw new Error('Storage denied'); },
  });
  assert.match(renderCabinet('#/test-fr/warmup'), /Задание 1 из 6/);
});
