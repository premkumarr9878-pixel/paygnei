import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import AIChat from './AIChat';

const NAV = [
  { label: 'WORKSPACE', items: [
    { to: '/app/dashboard', icon: '🏠', label: 'Dashboard' },
    { to: '/app/payroll', icon: '⚡', label: 'Generate Payroll' },
    { to: '/app/employees', icon: '👥', label: 'Employees' },
    { to: '/app/bulk', icon: '📤', label: 'Bulk Upload' },
    { to: '/app/history', icon: '📋', label: 'History' },
  ]},
  { label: 'INSIGHTS', items: [
    { to: '/app/reports', icon: '📊', label: 'Reports' },
    { to: '/app/analytics', icon: '🔬', label: 'Analytics' },
    { to: '/app/leaves', icon: '🌴', label: 'Leave Tracker' },
  ]},
  { label: 'CONFIGURE', items: [
    { to: '/app/templates', icon: '📄', label: 'Templates' },
    { to: '/app/billing', icon: '💳', label: 'Billing' },
    { to: '/app/settings', icon: '⚙️', label: 'Settings' },
  ]},
];

export default function AppShell() {
  const { profile, signOut } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('pg-theme') || 'dark');
  const nav = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('pg-theme', theme);
  }, [theme]);

  const pageTitle = (() => {
    const seg = loc.pathname.split('/').pop();
    const map = { dashboard: 'Dashboard', payroll: 'Generate Payroll', employees: 'Employees', bulk: 'Bulk Upload', history: 'Payroll History', reports: 'Reports', analytics: 'Analytics', leaves: 'Leave Tracker', templates: 'Payslip Templates', billing: 'Billing & Plans', settings: 'Settings' };
    return map[seg] || 'PayGenie';
  })();

  const initials = (profile?.name || 'U').split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="app-shell" data-testid="app-shell">
      <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`} data-testid="sidebar">
        <div className="sidebar-logo">
          <div className="sb-logo-mark">PG</div>
          {!collapsed && <span className="sidebar-logo-text">PayGenie</span>}
        </div>
        {NAV.map(grp => (
          <div key={grp.label}>
            {!collapsed && <div className="nav-section-label">{grp.label}</div>}
            {grp.items.map(it => (
              <NavLink key={it.to} to={it.to} data-testid={`nav-${it.label.toLowerCase().replace(/\s+/g,'-')}`}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                <span className="nav-item-icon">{it.icon}</span>
                {!collapsed && <span>{it.label}</span>}
              </NavLink>
            ))}
          </div>
        ))}
        <div style={{ marginTop: 'auto' }}>
          <button data-testid="sidebar-collapse-btn" className="nav-item" style={{ width: '100%' }} onClick={() => setCollapsed(c => !c)}>
            <span className="nav-item-icon">{collapsed ? '▶' : '◀'}</span>
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      <div className={`main ${collapsed ? 'collapsed' : ''}`}>
        <header className="topbar">
          <div className="topbar-title">{pageTitle}</div>
          <input className="topbar-search" placeholder="Search…" data-testid="topbar-search" />
          <div className="topbar-actions">
            <button data-testid="theme-toggle-btn" className="topbar-icon-btn" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')} title="Toggle theme">{theme === 'dark' ? '☀️' : '🌙'}</button>
            <span className="badge badge-blue" style={{ textTransform: 'uppercase' }}>{profile?.plan || 'starter'}</span>
            <div className="user-avatar" title={profile?.name} data-testid="user-avatar" onClick={async () => { await signOut(); nav('/'); }}>{initials}</div>
          </div>
        </header>
        <main>
          <Outlet />
        </main>
        <AIChat />
      </div>
    </div>
  );
}
