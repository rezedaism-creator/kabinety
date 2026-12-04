import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { build } from 'vite';
import { readCabinets } from './content.mjs';
import { neutralPage } from './pages.mjs';

const cabinets = await readCabinets();
await build();
const cabinetPage = await readFile('docs/index.html', 'utf8');
await mkdir('docs/data', { recursive: true });
for (const { code, student, lessons } of cabinets) {
  const path = 'docs/s/' + code;
  await mkdir(path, { recursive: true });
  await Promise.all([
    writeFile(path + '/index.html', cabinetPage),
    writeFile('docs/data/' + code + '.json', JSON.stringify({ student, lessons }) + '\n'),
  ]);
}
await Promise.all([
  writeFile('docs/index.html', neutralPage('Carnet · Французский с Резедой')),
  writeFile('docs/404.html', neutralPage('Страница не найдена')),
  writeFile('docs/.nojekyll', ''),
]);
