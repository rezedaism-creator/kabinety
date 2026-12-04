import type { ReactNode } from 'react';
import { Icon } from './Icon';
import type { IconName } from './Icon';

interface Navigation { href: string; title: string; icon: IconName; active: boolean }
export function PortalShell({ name, navigation, children }: {
  name: string; navigation: Navigation[]; children: ReactNode;
}) {
  const brand = <><span className="brandmark" aria-hidden="true">c</span><span><strong>carnet</strong><small>Французский с Резедой</small></span></>;
  const nav = navigation.map(item => <a key={item.href} href={item.href} aria-current={item.active ? 'page' : undefined}><Icon name={item.icon} size={21}/><span>{item.title}</span></a>);
  return <div className="carnet portal">
    <a className="skip" href="#main">К содержимому</a>
    <div className="app"><aside className="sidebar" aria-label="Главное меню"><a className="brand" href="#/">{brand}</a><nav className="nav">{nav}</nav>
      <div className="side-note"><div className="eyebrow" lang="fr">À petits pas</div>Понемногу, но регулярно.<br/>Каждое занятие — ещё один шаг.</div>
      <div className="account"><span className="avatar" aria-hidden="true">{name[0] || 'Р'}</span><div><strong>{name}</strong><small>Мой французский</small></div></div>
    </aside><div className="workspace"><header className="topbar"><a className="brand mobile-brand" href="#/" aria-label="На главную">{brand}</a><span className="breadcrumb">Мой французский</span><div className="connection"><span>Кабинет ученика</span></div></header>
      <main className="main" id="main" tabIndex={-1}>{children}<footer className="footer">Ваш прогресс сохраняется только в этом браузере на этом устройстве.</footer></main>
    </div></div><nav className="mobile-nav" aria-label="Разделы кабинета">{nav}</nav>
  </div>;
}

