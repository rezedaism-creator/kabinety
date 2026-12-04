import type { ReactNode } from 'react';

const paths = {
  book: <><path d="M12 6c-3-2.2-6.4-2.3-9-1v14c2.9-1.1 6.3-1 9 1 2.7-2 6.1-2.1 9-1V5c-2.6-1.3-6-1.2-9 1Z"/><path d="M12 6v14"/></>,
  cabinet: <><rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M4 10h16"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  back: <path d="M20 12H5m6-6-6 6 6 6"/>,
  chevron: <path d="m9 5 7 7-7 7"/>,
  down: <path d="m6 9 6 6 6-6"/>,
  sort: <path d="M4 7h14M4 12h10M4 17h6m9-7v10m-3-3 3 3 3-3"/>,
  cards: <><path d="m5 16-2-9a2 2 0 0 1 1.5-2.4l10-2"/><rect x="7" y="7" width="13" height="14" rx="2"/><path d="M11 12h5m-5 4h3"/></>,
  edit: <><path d="m5 15 11-11a2.2 2.2 0 0 1 4 4L9 19l-5 1 1-5ZM14 6l4 4"/><path d="M13 21h8"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  repeat: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M19 11a7 7 0 0 0-12-5m-2 7a7 7 0 0 0 12 5"/></>,
  flip: <><path d="M3 8h17l-4-4m5 12H4l4 4"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  grammar: <><path d="m3 18 5.5-13L14 18m-9-4h7m3-5h6m-3 0v10m-3 0h6"/></>,
  errors: <><path d="M10 4H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M13 7l4 4m-7 1 8-9 3 3-8 9-4 1 1-4Z"/></>,
  flag: <><path d="M5 21V4c5-4 8 4 14 0v11c-6 4-9-4-14 0"/></>,
  progress: <><path d="M4 18v-4m6 4V9m6 9V5"/></>,
  list: <><path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r=".7"/><circle cx="4" cy="12" r=".7"/><circle cx="4" cy="18" r=".7"/></>,
  pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
} satisfies Record<string, ReactNode>;
export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export function BrandMark() {
  return <svg aria-hidden="true" width="43" height="43" viewBox="0 0 44 44" fill="none">
    <rect x="8" y="6" width="27" height="33" rx="4" transform="rotate(9 21 22)" fill="#ED9D82"/>
    <rect x="6" y="4" width="28" height="34" rx="4" transform="rotate(-8 21 22)" fill="#41355E"/>
    <path d="m11 8 4 27m2-23 11-1.5m-10 5 9-1.3" stroke="#F7DEBD" strokeWidth="1.5" strokeLinecap="round"/>
    <path d="m24 25 5-.7 1.6 12.2-2.8-2-2.3 2.6z" fill="#FDB695"/>
  </svg>;
}

