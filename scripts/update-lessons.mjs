import { execFileSync } from 'node:child_process';
import { access, rename, unlink, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { readCabinets, readJson } from './content.mjs';

function changedCabinets() {
  const paths = args => execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
  const changed = [
    ...paths(['diff', '--no-renames', '--name-only', '-z', 'HEAD', '--']),
    ...paths(['ls-files', '--others', '--exclude-standard', '-z']),
  ];
  const codes = new Set();
  for (const file of changed) {
    const match = /^content\/([a-z0-9]{8})\/(?!profile\.json$)[\w-]+\.json$/.exec(file)
      ?? /^docs\/data\/([a-z0-9]{8})\.json$/.exec(file);
    if (!match) return null;
    codes.add(match[1]);
  }
  return codes;
}

async function update(codes) {
  if (!codes.size) return;
  const cabinets = await readCabinets(codes);
  if (cabinets.length !== codes.size) throw new Error('Кабинет не найден.');
  const updates = [];
  for (const { code, student, lessons } of cabinets) {
    const target = 'docs/data/' + code + '.json';
    await access('docs/s/' + code + '/index.html');
    const previous = await readJson(target);
    const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
    if (!isDeepStrictEqual(student, previous.student) ||
        !previous.lessons.every(old => isDeepStrictEqual(old, byId.get(old.id)))) {
      throw new Error('Профиль или прежние уроки изменены. Проверьте историю перед полной сборкой.');
    }
    if (!isDeepStrictEqual(previous.lessons, lessons)) {
      updates.push({ target, data: JSON.stringify({ student, lessons }) + '\n' });
    }
  }
  // Проверяем весь пакет до первой записи. Читатель увидит только целый JSON.
  for (const { target, data } of updates) {
    const temp = target + '.' + process.pid + '.tmp';
    try {
      await writeFile(temp, data, { flag: 'wx' });
      await rename(temp, target);
    } catch (error) {
      if (error.code !== 'EEXIST') await unlink(temp).catch(() => {});
      throw error;
    }
  }
  console.log('Обновлено кабинетов без сборки сайта:', updates.length);
}

const args = process.argv.slice(2);
if (args.length !== 1 || !/^(?:--auto|[a-z0-9]{8})$/.test(args[0])) {
  throw new Error('Укажите код одного кабинета.');
}
const codes = args[0] === '--auto' ? changedCabinets() : new Set(args);
if (codes === null) await import('./build.mjs');
else await update(codes);
