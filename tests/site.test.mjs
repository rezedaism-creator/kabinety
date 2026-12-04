import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { readJson } from '../scripts/content.mjs';

const codes = await readdir('content');

test('each cabinet has its own page and data copied from content', async () => {
  await access('docs/.nojekyll');
  assert.deepEqual(await readdir('docs/s'), codes);
  assert.deepEqual(await readdir('docs/data'), codes.map(code => code + '.json'));
  for (const code of codes) {
    const source = 'content/' + code;
    const { name, description, storageKey, cover } = await readJson(source + '/profile.json');
    const files = (await readdir(source)).filter(file => file.endsWith('.json') && file !== 'profile.json');
    const expected = await Promise.all(files.map(file => readJson(source + '/' + file)));
    const data = await readJson('docs/data/' + code + '.json');
    assert.deepEqual(data.student, { name, description, storageKey, cover });
    assert.equal(data.lessons.length, files.length);
    assert.deepEqual(new Map(data.lessons.map(lesson => [lesson.id, lesson])),
      new Map(expected.map(lesson => [lesson.id, lesson])));
    const order = data.lessons.map(lesson => (lesson.sortDate ?? lesson.date) + '/' + lesson.id);
    assert.deepEqual(order, [...order].sort((a, b) => b.localeCompare(a)));

    const page = await readFile('docs/s/' + code + '/index.html', 'utf8');
    assert.match(page, /<div id="root">/);
    const script = page.match(/<script type="module"[^>]+src="[^"]*\/assets\/([^"]+)"/)?.[1];
    assert.ok(script);
    const bundle = await readFile('docs/assets/' + script, 'utf8');
    for (const other of codes) {
      assert.ok(!page.includes(other) && !bundle.includes(other));
      const profile = await readJson('content/' + other + '/profile.json');
      assert.ok(!page.includes(profile.storageKey) && !bundle.includes(profile.storageKey));
    }
  }
});
