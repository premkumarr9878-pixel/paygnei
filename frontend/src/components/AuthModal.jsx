import React, { useState } from 'react';
import { useAuth } from '../lib/AuthContext';

export default function AuthModal({ open, onClose, mode: initMode = 'login' }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState(initMode);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('admin@acme.co');
  const [password, setPassword] = useState('demo1234');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');

  React.useEffect(() => { setMode(initMode); }, [initMode]);

  if (!open) return null;

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === 'login') await signIn({ email, password });
      else await signUp({ email, password, name, company });
      onClose?.();
    } catch (err) { /* toast already shown */ }
    finally { setBusy(false); }
  };

  return (
    <div className="auth-overlay" data-testid="auth-overlay">
      <div className="auth-modal">
        <div className="auth-logo">
          <div className="sb-logo-mark">PG</div>
          <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-.04em' }}>PayGenie</span>
        </div>
        <div className="auth-tabs">
          <button data-testid="auth-tab-login" className={`auth-tab ${mode==='login'?'active':''}`} onClick={() => setMode('login')}>Sign In</button>
          <button data-testid="auth-tab-register" className={`auth-tab ${mode==='register'?'active':''}`} onClick={() => setMode('register')}>Create Account</button>
        </div>
        <form onSubmit={onSubmit}>
          {mode === 'login' ? (
            <>
              <div className="auth-title">Welcome back</div>
              <div className="auth-sub">Sign in to your PayGenie workspace</div>
              <div className="form-group" style={{ marginBottom: 14 }}>
                <label className="form-label">Work Email</label>
                <input data-testid="login-email-input" className="form-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">Password</label>
                <input data-testid="login-password-input" className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <button data-testid="login-submit-btn" type="submit" disabled={busy} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                {busy ? <span className="spinner"></span> : 'Sign In to Dashboard →'}
              </button>
            </>
          ) : (
            <>
              <div className="auth-title">Create workspace</div>
              <div className="auth-sub">Start your free PayGenie trial today</div>
              <div className="form-grid" style={{ gap: 12, marginBottom: 16 }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input data-testid="register-name-input" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Rahul Sharma" />
                </div>
                <div className="form-group">
                  <label className="form-label">Company *</label>
                  <input data-testid="register-company-input" className="form-input" value={company} onChange={(e) => setCompany(e.target.value)} required placeholder="Acme Tech" />
                </div>
                <div className="form-group full">
                  <label className="form-label">Work Email *</label>
                  <input data-testid="register-email-input" className="form-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="form-group full">
                  <label className="form-label">Password *</label>
                  <input data-testid="register-password-input" className="form-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
                </div>
              </div>
              <button data-testid="register-submit-btn" type="submit" disabled={busy} className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                {busy ? <span className="spinner"></span> : 'Create Free Account →'}
              </button>
            </>
          )}
        </form>
        <div style={{ marginTop: 16, textAlign: 'center' }}>
          <button data-testid="auth-back-btn" type="button" className="btn btn-ghost btn-sm" onClick={onClose}>← Back to home</button>
        </div>
      </div>
    </div>
  );
}
