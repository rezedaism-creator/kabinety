import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { test } from 'node:test';

const code = 'test0001';
const profile = { name: 'Test', cover: 'house', storageKey: 'local-test', description: '' };
const first = {
  id: 'first', date: '2026-12-01', title: 'Le quartier', subtitle: '', book: '', art: 'house',
  vocab: [], vocabularyExercises: [], topics: [], errors: [], final: { title: '', paragraphs: [], gaps: [] },
};
const next = { ...first, id: 'next', date: '2026-12-11' };

async function fixture(t) {
  const cwd = await mkdtemp(resolve('node_modules', 'tmp-update-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const source = cwd + '/content/' + code;
  const target = cwd + '/docs/data/' + code + '.json';
  const page = cwd + '/docs/s/' + code + '/index.html';
  const other = cwd + '/docs/data/test0002.json';
  for (const dir of [source, cwd + '/docs/data', cwd + '/docs/s/' + code]) {
    await mkdir(dir, { recursive: true });
  }
  const put = (id, value) => writeFile(source + '/' + id + '.json', JSON.stringify(value));
  await put('profile', profile);
  await put('first', first);
  await put('next', next);
  await writeFile(target, JSON.stringify({ student: profile, lessons: [first] }));
  await writeFile(page, 'page');
  await writeFile(other, 'other');
  const run = (arg = code) => execFileSync(process.execPath,
    [resolve('scripts/update-lessons.mjs'), arg], { cwd, stdio: 'pipe' });
  return { target, run, page, other, put };
}

test('добавление меняет только данные одного кабинета, повтор ничего не пишет', async t => {
  const { target, run, page, other } = await fixture(t);
  const stamp = async file => (await stat(file, { bigint: true })).mtimeNs;
  const before = await Promise.all([stamp(page), stamp(other)]);
  run();
  assert.deepEqual(JSON.parse(await readFile(target, 'utf8')), { student: profile, lessons: [next, first] });
  const updated = await stamp(target);
  run();
  assert.equal(await stamp(target), updated);
  assert.deepEqual(await Promise.all([stamp(page), stamp(other)]), before);
});

test('ошибки не перезаписывают кабинет', async t => {
  const { target, run, put } = await fixture(t);
  const before = await readFile(target, 'utf8');
  for (const arg of ['../other', 'test0002', '']) assert.throws(() => run(arg));
  await put('next', { ...next, date: '2026-02-31' });
  assert.throws(() => run());
  await put('next', first);
  assert.throws(() => run());
  await put('next', next);
  await put('first', { ...first, title: 'Autre' });
  assert.throws(() => run());
  assert.equal(await readFile(target, 'utf8'), before);
});
