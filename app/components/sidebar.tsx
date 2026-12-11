'use client';

import { type ReactNode } from 'react';
import './sidebar.css';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';



export type NavId = 'system' | 
'events' | 'messages' | 'manage' | 'approvals' | 'trash';

type Props = {
  name: string;
  photoURL?: string | null;
  schoolName?: string;
  roleLabel?: string;
  roleKey?: string; 
  active: NavId;
  collapsed: boolean;    
  onToggle: () => void; 
  onSelect: (id: NavId) => void;
  onLogout: () => void;
};

const Icon = ({ children }: { children: ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const ICONS: Record<NavId, ReactNode> = {
  system: (<><circle cx="12" cy="12" r="3.2" /><ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-25 12 12)" /></>),
  events: (<><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>),
  messages: (<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />),
  manage: (<><circle cx="9" cy="9" r="3.2" /><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><path d="M16.5 6.5a3 3 0 0 1 0 5.6M18 14.2c1.6.6 2.7 2 3 4.3" /></>),
  approvals: (<><path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z" /><path d="M8.8 12l2.4 2.4 4.2-4.6" /></>),
  trash: (<><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></>),
};

export default function Sidebar({ name, photoURL,collapsed, schoolName, roleLabel, roleKey, active, onSelect, onLogout,onToggle, }: Props) {
  const items: { id: NavId; label: string }[] = [
    { id: 'system', label: 'Solar system' },
    { id: 'events', label: 'Events' },
    { id: 'messages', label: 'Messages' },
  ];
  if (roleKey === 'staff' || roleKey === 'owner') {
    items.push({ id: 'manage', label: 'Add Clubs' });
    items.push({ id: 'trash', label: 'Club Settings' });
    items.push({ id: 'approvals', label: 'Approvals' });
  }
  const CIRC = 2 * Math.PI * 52;

  
  return (
    <aside className={`sb${collapsed ? ' is-collapsed' : ''}`} aria-label="Main menu">
      <div className="sb-brand">
        <img className="sb-brand-logo" src="/logo.png" alt="" />
        {!collapsed && <h3>Orbito</h3>}
        <button
          type="button"
          className="sb-toggle"
          onClick={(onToggle)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          title={collapsed ? 'Expand' : 'Collapse'}
        >
          {collapsed ? <PanelLeftOpen size={22} /> : <PanelLeftClose size={22} />}
        </button>
      </div>

      {!collapsed && (
        <div className="sb-glass sb-school">
          <p className="sb-eyebrow">Your school</p>
          <h2>{schoolName ?? 'Loading…'}</h2>
        </div>
      )}

      <nav aria-label="Dashboard sections">
        <ul className="sb-nav">
          {items.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                className={`sb-item${active === it.id ? ' is-active' : ''}`}
                aria-current={active === it.id ? 'page' : undefined}
                aria-label={it.label}
                title={collapsed ? it.label : undefined}
                onClick={() => onSelect(it.id)}
              >
                <Icon>{ICONS[it.id]}</Icon>
                <span className="sb-label">{it.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="sb-glass sb-user">
        {photoURL ? (
          <img className="sb-avatar" src={photoURL} alt="" referrerPolicy="no-referrer" />
        ) : (
          <div className="sb-avatar" aria-hidden="true">{(name[0] ?? '?').toUpperCase()}</div>
        )}
        {!collapsed && (
          <div className="sb-who">
            <b>{name}</b>
            <span>{roleLabel ?? ''}</span>
          </div>
        )}
        <button type="button" className="sb-out" onClick={onLogout} aria-label="Log out" title="Log out">
          <Icon>
            <path d="M9 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20H9" />
            <path d="M15 8l4 4-4 4M19 12H9" />
          </Icon>
        </button>
      </div>
    </aside>
  );
}