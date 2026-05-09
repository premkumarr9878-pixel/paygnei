import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { canAccess, PLAN_LIMITS } from '../lib/payroll';
import { showToast } from '../lib/utils';

const TPLS = [
  { id: 'corporate', name: 'Corporate Blue', desc: 'Formal & Professional', bg: 'linear-gradient(135deg,#1D4ED8,#1e3a8a)', txt: '#fff' },
  { id: 'minimal', name: 'Minimal White', desc: 'Clean & Modern', bg: '#fff', txt: '#111' },
  { id: 'glass', name: 'Glassmorphism Premium', desc: 'Premium & Unique', bg: 'linear-gradient(135deg,#0f172a,#1e1b4b)', txt: '#fff' },
  { id: 'enterprise', name: 'Modern Enterprise', desc: 'Bold & Structured', bg: '#F8FAFC', txt: '#111' },
];

export default function Templates() {
  const { profile } = useAuth();
  const nav = useNavigate();
  const allowed = PLAN_LIMITS[profile?.plan || 'starter'].templates;

  const select = (tpl) => {
    if (!allowed.includes(tpl.id)) return showToast('Upgrade to Pro to use this template', 'error');
    showToast(`${tpl.name} selected — open Generate Payroll to use it`);
    nav('/app/payroll');
  };

  return (
    <div className="page" data-testid="templates-page">
      <div className="page-header"><div className="page-title">Payslip Templates</div><div className="page-sub">Choose your favorite layout</div></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        {TPLS.map(t => {
          const locked = !allowed.includes(t.id);
          return (
            <div key={t.id} className="card" style={{ cursor: 'pointer', position: 'relative' }} onClick={() => select(t)} data-testid={`template-${t.id}`}>
              <div style={{ background: t.bg, color: t.txt, padding: 36, minHeight: 160, borderRadius: 'var(--r-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 18 }}>
                {t.name}
              </div>
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{t.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{t.desc}</div>
                </div>
                {locked && <span className="badge badge-orange">🔒 Pro</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
