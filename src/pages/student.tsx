import { useCallback, useEffect, useState } from 'react';
import { Cabinet } from '../components/carnet/Cabinet';
import type { Lesson } from '../lessons/model';
import house from '../assets/carnet/house.svg';
import renovation from '../assets/carnet/renovation.svg';
import phone from '../assets/carnet/phone.svg';
import switchPanel from '../assets/carnet/switch.svg';
import street from '../assets/carnet/street.svg';
import gallery from '../assets/carnet/gallery.svg';
import radio from '../assets/carnet/radio.svg';
import painting from '../assets/carnet/painting.svg';
import paris from '../assets/carnet/paris.svg';
import atelier from '../assets/carnet/atelier.svg';
import '../components/carnet/carnet.css';
import '../components/carnet/portal.css';

const pictures = { house, renovation, phone, switch: switchPanel, street, gallery, radio, painting, paris, atelier };
type Content = {
  lessons: Lesson[];
  student: { name: string; description: string; storageKey: string; cover: string };
};

export const lessonLoadError = 'Не удалось загрузить уроки. Попробуйте ещё раз.';
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function isLesson(value: unknown): value is Lesson {
  return isRecord(value) &&
    typeof value.id === 'string' && typeof value.title === 'string' &&
    typeof value.date === 'string' && typeof value.subtitle === 'string' &&
    typeof value.book === 'string' && typeof value.art === 'string' &&
    Array.isArray(value.vocab) && Array.isArray(value.vocabularyExercises) &&
    Array.isArray(value.topics) && Array.isArray(value.errors) &&
    isRecord(value.final) && typeof value.final.title === 'string' &&
    Array.isArray(value.final.paragraphs) && Array.isArray(value.final.gaps);
}

function isContent(value: unknown): value is Content {
  if (!isRecord(value) || !isRecord(value.student)) return false;
  const { name, description, storageKey, cover } = value.student;
  return typeof name === 'string' && typeof description === 'string' &&
    typeof storageKey === 'string' && Boolean(storageKey) && typeof cover === 'string' &&
    Array.isArray(value.lessons) && value.lessons.every(isLesson);
}

export default function Student() {
  const [content, setContent] = useState<Content>();
  const [error, setError] = useState(false);
  const refresh = useCallback(async () => {
    setError(false);
    try {
      const base = import.meta.env.BASE_URL;
      const path = location.pathname.startsWith(base) ? location.pathname.slice(base.length) : '';
      const code = /^s\/([a-z0-9]{8})\/?$/.exec(path)?.[1];
      if (!code) throw new Error(lessonLoadError);
      const response = await fetch(base + 'data/' + code + '.json');
      if (!response.ok) throw new Error(lessonLoadError);
      const data: unknown = await response.json();
      if (!isContent(data)) throw new Error(lessonLoadError);
      setContent(data);
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  if (!content) return <main className="card cabinet-start"><h1>Carnet</h1><p role={error ? 'alert' : 'status'}>{error ? lessonLoadError : 'Открываем ваши уроки…'}</p>{error && <button className="btn" onClick={() => void refresh()}>Попробовать ещё раз</button>}</main>;
  const { student, lessons } = content;
  return <Cabinet name={student.name} storageKey={student.storageKey} lessons={lessons} pictures={pictures} cover={Object.hasOwn(pictures, student.cover) ? pictures[student.cover as keyof typeof pictures] : house}/>;
}
