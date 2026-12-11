import { renderToStaticMarkup } from 'react-dom/server';
import { Cabinet } from '../../src/components/carnet/Cabinet';
import { lesson, ordinaryLesson } from './warmup.mjs';

export function renderCabinet(hash: string, search = '', pathname = '/kabinety/s/testcode/') {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { location: { hash, search, pathname } } });
  return renderToStaticMarkup(
    <Cabinet name="Carnet" storageKey="test-warmup" lessons={[lesson, ordinaryLesson]} pictures={{}} cover=""/>,
  );
}
