import { readdir, readFile } from 'node:fs/promises';
import { validateLesson } from './lesson-schema.mjs';

export const readJson = async path => JSON.parse(await readFile(path, 'utf8'));

export async function readCabinets(codes) {
  const entries = await readdir('content', { withFileTypes: true });
  const cabinets = [];
  const storageKeys = new Set();
  for (const { name: code } of entries.filter(entry => entry.isDirectory())) {
    if (codes && !codes.has(code)) continue;
    if (!/^[a-z0-9]{8}$/.test(code)) throw new Error('Некорректное имя папки в content.');
    const dir = 'content/' + code;
    const { name, description, storageKey, cover } = await readJson(dir + '/profile.json');
    if (![name, description, storageKey, cover].every(value => typeof value === 'string') ||
        !name.trim() || !storageKey.trim() || storageKeys.has(storageKey)) {
      throw new Error(dir + '/profile.json: некорректный профиль или повторяющийся storageKey.');
    }
    storageKeys.add(storageKey);
    const lessons = [];
    const ids = new Set();
    for (const file of await readdir(dir)) {
      if (file === 'profile.json' || !file.endsWith('.json')) continue;
      const path = dir + '/' + file;
      try {
        const lesson = validateLesson(await readJson(path));
        if (ids.has(lesson.id)) throw new Error('Повторяющийся номер урока.');
        ids.add(lesson.id);
        lessons.push(lesson);
      } catch (error) {
        throw new Error(path + ': ' + error.message, { cause: error });
      }
    }
    lessons.sort((a, b) => (b.sortDate ?? b.date).localeCompare(a.sortDate ?? a.date) || b.id.localeCompare(a.id));
    cabinets.push({ code, student: { name, description, storageKey, cover }, lessons });
  }
  return cabinets;
}
