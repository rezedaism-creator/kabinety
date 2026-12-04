import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readProgress, saveProgress } from '../src/services/localProgress.ts';

function mockStorage() {
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => values.get(key),
      setItem: (key, value) => values.set(key, value),
      removeItem: key => values.delete(key),
    },
  });
  return values;
}

test('round-trips all answer statuses and drafts under the profile key', () => {
  const values = mockStorage();
  const work = Object.fromEntries(['ok', 'accent', 'bad', 'saved', 'shown', undefined].map((status, i) =>
    ['lesson/ex/' + i, status ? { value: 'réponse', status } : { value: 'brouillon' }]));
  const progress = { work, drafts: { lesson: 'Mon texte' } };
  saveProgress('profile', progress);
  assert.deepEqual([...values.keys()], ['profile']);
  assert.deepEqual(readProgress('profile', ['lesson']).work, progress.work);
  assert.equal(readProgress('profile', ['lesson']).drafts.lesson, 'Mon texte');
  assert.deepEqual(readProgress('another-profile', ['lesson']).work, {});
});

test('older answers and unsynced drafts are readable; clearing a draft persists', () => {
  const values = mockStorage();
  values.set('profile', JSON.stringify({ 'lesson/ex/0': { value: 'old' } }));
  values.set('profile/pending', JSON.stringify({ 'lesson/ex/0': { value: 'new', status: 'ok' } }));
  values.set('profile/homework/lesson', JSON.stringify({ text: 'Ancien brouillon', dirty: true }));
  const progress = readProgress('profile', ['lesson']);
  assert.equal(progress.work['lesson/ex/0'].value, 'new');
  assert.equal(progress.drafts.lesson, 'Ancien brouillon');
  progress.drafts.lesson = '';
  saveProgress('profile', progress);
  assert.equal(readProgress('profile', ['lesson']).drafts.lesson, '');
});

test('corrupt or unavailable storage leaves progress usable in memory', () => {
  mockStorage().set('profile', '{');
  assert.deepEqual(readProgress('profile', []).work, {});
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new Error('Storage disabled'); },
  });
  assert.deepEqual(readProgress('profile', ['lesson']).work, {});
  assert.doesNotThrow(() => saveProgress('profile', { work: {}, drafts: {} }));
});
