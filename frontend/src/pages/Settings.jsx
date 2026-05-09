import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { showToast } from '../lib/utils';

export default function Settings() {
  const { user, profile, refreshProfile } = useAuth();
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [companyAddr, setCompanyAddr] = useState('');
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('pg-theme') || 'dark');

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setCompany(profile.company || '');
      setCompanyAddr(profile.company_addr || '');
    }
  }, [profile]);

  const save = async () => {
    setBusy(true);
    try {
      await supabase.from('profiles').update({ name, company, company_addr: companyAddr }).eq('id', user.id).throwOnError();
      showToast('Settings saved!');
      refreshProfile();
    } catch (e) { showToast(e.message, 'error'); }
    finally { setBusy(false); }
  };

  return (
    <div className="page" data-testid="settings-page" style={{ maxWidth: 720 }}>
      <div className="page-header"><div className="page-title">Settings</div><div className="page-sub">Manage your workspace preferences</div></div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title" style={{ marginBottom: 14 }}>Company Profile</div>
        <div className="form-grid">
          <div className="form-group"><label className="form-label">Your Name</label><input className="form-input" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="form-group"><label className="form-label">Company Name</label><input className="form-input" value={company} onChange={(e) => setCompany(e.target.value)} data-testid="settings-company-input" /></div>
          <div className="form-group full"><label className="form-label">Company Address</label><textarea className="form-textarea" rows={2} value={companyAddr} onChange={(e) => setCompanyAddr(e.target.value)} /></div>
        </div>
        <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={save} disabled={busy} data-testid="settings-save-btn">{busy ? <span className="spinner"></span> : 'Save Changes'}</button>
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 14 }}>Appearance</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {['dark','light'].map(t => (
            <button key={t} className={`btn ${theme === t ? 'btn-primary' : 'btn-surface'}`} onClick={() => { setTheme(t); document.documentElement.setAttribute('data-theme', t); localStorage.setItem('pg-theme', t); }}>{t === 'dark' ? '🌙 Dark' : '☀️ Light'}</button>
          ))}
        </div>
      </div>
    </div>
  );
}
