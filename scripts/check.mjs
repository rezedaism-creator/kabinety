import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { readCabinets } from './content.mjs';
import { neutralPage } from './pages.mjs';

const cabinets = await readCabinets();
console.log('Проверено уроков:', cabinets.reduce((total, { lessons }) => total + lessons.length, 0));
if (!process.argv.includes('--content-only')) {
  for (const entry of await readdir('docs', { recursive: true })) {
    assert.doesNotMatch(entry, /tokens|server|(?:^|\/)\.env|\.map$|(?:^|\/)(?:_headers|_redirects)$/i);
    if (/\.(?:js|css)$/.test(entry)) {
      const bundle = await readFile('docs/' + entry, 'utf8');
      assert.ok(!/teacher|учитель|\/api\/cabinet/iu.test(bundle), entry);
      for (const { code, student } of cabinets) {
        assert.ok(!bundle.includes(code) && !bundle.includes(student.storageKey), entry);
      }
    }
    if (entry.endsWith('.html')) {
      const page = await readFile('docs/' + entry, 'utf8');
      assert.ok(page.includes('<meta name="robots" content="noindex,nofollow">'), entry);
      assert.ok(page.includes('<meta name="referrer" content="no-referrer">'), entry);
    }
  }
  assert.equal(await readFile('docs/index.html', 'utf8'), neutralPage('Carnet · Французский с Резедой'));
  assert.equal(await readFile('docs/404.html', 'utf8'), neutralPage('Страница не найдена'));
}
