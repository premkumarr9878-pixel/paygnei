import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthModal from '../components/AuthModal';

export default function Landing() {
  const [auth, setAuth] = useState(null);
  useNavigate();

  return (
    <div data-testid="landing-page">
      <nav className="landing-nav">
        <div className="landing-nav-logo"><div className="sb-logo-mark">PG</div><span>PayGenie</span></div>
        <a href="#features">Features</a>
        <a href="#templates">Templates</a>
        <a href="#pricing">Pricing</a>
        <a href="#testimonials">Stories</a>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <button data-testid="nav-signin-btn" className="btn btn-ghost btn-sm" onClick={() => setAuth('login')}>Sign in</button>
          <button data-testid="nav-getstarted-btn" className="btn btn-primary btn-sm" onClick={() => setAuth('register')}>Get Started Free</button>
        </div>
      </nav>

      <section className="ln-hero">
        <div className="hero-grid"></div>
        <div className="hero-orb1"></div>
        <div className="hero-orb2"></div>
        <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: 1000, margin: '0 auto' }}>
          <div className="hero-eyebrow">🚀 Trusted by 12,000+ Indian Businesses</div>
          <h1 className="hero-h1">Payroll that runs <span>itself</span>,<br />beautifully automated</h1>
          <p className="hero-sub">From salary computation to PF compliance, TDS filings and premium payslips — PayGenie handles your entire payroll in minutes, not days.</p>
          <div className="hero-ctas">
            <button data-testid="hero-cta-btn" className="btn btn-primary btn-xl" onClick={() => setAuth('register')}>⚡ Start Free — No card required</button>
            <button className="btn btn-surface btn-xl" onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })}>See Pricing</button>
          </div>
          <div className="hero-stats">
            <div><div className="hero-stat-val" style={{ color: 'var(--accent)' }}>12,400+</div><div className="hero-stat-label">Active Companies</div></div>
            <div><div className="hero-stat-val" style={{ color: 'var(--green)' }}>₹480 Cr+</div><div className="hero-stat-label">Payroll Processed Monthly</div></div>
            <div><div className="hero-stat-val" style={{ color: 'var(--purple)' }}>99.98%</div><div className="hero-stat-label">Uptime Guarantee</div></div>
            <div><div className="hero-stat-val" style={{ color: 'var(--orange)' }}>4.9 ★</div><div className="hero-stat-label">Customer Rating</div></div>
          </div>
          <div className="preview-wrap">
            <div className="preview-glow"></div>
            <div className="preview-frame">
              <div className="preview-bar">
                <div className="preview-dot" style={{ background: '#FF5F57' }} />
                <div className="preview-dot" style={{ background: '#FEBC2E', margin: '0 4px' }} />
                <div className="preview-dot" style={{ background: '#28C840' }} />
                <span style={{ fontSize: 11, color: 'var(--text-3)', marginLeft: 12 }}>PayGenie Dashboard — acme.paygenie.in</span>
              </div>
              <div className="preview-body">
                <div className="preview-card"><div className="preview-card-label">Total Payroll</div><div className="preview-card-val" style={{ color: 'var(--accent)' }}>₹48.6L</div></div>
                <div className="preview-card"><div className="preview-card-label">Active Employees</div><div className="preview-card-val" style={{ color: 'var(--green)' }}>284</div></div>
                <div className="preview-card"><div className="preview-card-label">Payslips Generated</div><div className="preview-card-val" style={{ color: 'var(--orange)' }}>1,420</div></div>
                <div className="preview-card"><div className="preview-card-label">Delivery Rate</div><div className="preview-card-val" style={{ color: 'var(--purple)' }}>99.7%</div></div>
              </div>
              <div className="preview-bar2">
                <span className="badge badge-green"><span className="status-dot green" />All systems operational</span>
                <span style={{ fontSize: 12, color: 'var(--text-3)', marginLeft: 'auto' }}>May 2026 payroll · ₹48.6L disbursed</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="ln-section">
          <div className="ln-section-label">Why PayGenie</div>
          <h2>Everything payroll, zero spreadsheets</h2>
          <p className="ln-section-sub">Built specifically for Indian businesses. Fully compliant, blazing fast, and stunningly beautiful.</p>
          <div className="features-grid">
            {[
              ['⚡', 'One-Click Payroll', 'Process payroll for your entire company in seconds. PF, ESI, TDS, PT — all computed automatically.'],
              ['📄', '4 Premium Payslip Templates', 'Corporate Blue, Minimal White, Glassmorphism Premium, Modern Enterprise. All A4-optimized & PDF-ready.'],
              ['📤', 'Bulk CSV / Excel Upload', 'Upload your entire team at once. Smart column detection, validation, and duplicate detection.'],
              ['📊', 'Analytics & Reports', '6 beautiful reports with live charts and CSV/Excel exports.'],
              ['🔒', '100% Compliance Ready', 'Always updated with PF (12%), ESI (0.75%), TDS slabs and PT computation.'],
              ['🌙', 'Dark + Light UI Engine', 'Stunning dark-first design with full light mode and 5 accent colors.'],
            ].map(([icon, title, desc]) => (
              <div key={title} className="feat-card">
                <div className="feat-icon">{icon}</div>
                <div className="feat-title">{title}</div>
                <div className="feat-desc">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="templates">
        <div className="ln-section">
          <div className="ln-section-label">Payslip Templates</div>
          <h2>Premium designs for every brand</h2>
          <p className="ln-section-sub">Four beautifully crafted payslip templates that make your company look world-class.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
            {[
              { name: 'Corporate Blue', sub: 'Formal & Professional', bg: 'linear-gradient(135deg,#1D4ED8,#1e3a8a)', txt: '#fff' },
              { name: 'Minimal White', sub: 'Clean & Modern', bg: '#fff', txt: '#111' },
              { name: 'Glassmorphism', sub: 'Premium & Unique', bg: 'linear-gradient(135deg,#0f172a,#1e1b4b)', txt: '#fff' },
              { name: 'Modern Enterprise', sub: 'Bold & Structured', bg: '#F8FAFC', txt: '#111' },
            ].map(t => (
              <div key={t.name} style={{ borderRadius: 'var(--r-xl)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                <div style={{ background: t.bg, padding: 24, minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.txt, fontWeight: 800 }}>{t.name}</div>
                <div style={{ padding: '12px 14px', background: 'var(--surface)', fontSize: 12.5, fontWeight: 600 }}>{t.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="ln-section">
          <div className="ln-section-label">Pricing</div>
          <h2>Simple, transparent pricing</h2>
          <p className="ln-section-sub">No hidden charges. Start free, scale when ready.</p>
          <div className="pricing-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
            <div className="pricing-card">
              <div className="pricing-name">Free</div>
              <div className="pricing-price">Free</div>
              <div className="pricing-period">Forever, up to 5 employees</div>
              <hr className="pricing-divider" />
              <div className="pricing-feat">Up to 5 employees</div>
              <div className="pricing-feat">Basic payroll generator</div>
              <div className="pricing-feat">Simple dashboard</div>
              <div className="pricing-feat">Basic PDF export</div>
              <div className="pricing-feat">Single payslip generation</div>
              <div style={{ marginTop: 24 }}><button data-testid="pricing-starter-btn" className="btn btn-surface btn-lg" style={{ width: '100%' }} onClick={() => setAuth('register')}>Get Started Free</button></div>
            </div>
            <div className="pricing-card featured">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div className="pricing-name" style={{ marginBottom: 0 }}>Pro</div>
                <span className="badge badge-blue">⭐ Featured</span>
              </div>
              <div className="pricing-price">₹199</div>
              <div className="pricing-period">per month</div>
              <hr className="pricing-divider" />
              <div className="pricing-feat">Up to 50 employees</div>
              <div className="pricing-feat">Premium payslip templates</div>
              <div className="pricing-feat">Watermark removed</div>
              <div className="pricing-feat">QR + UPI payment support</div>
              <div className="pricing-feat">Custom branding & logo</div>
              <div className="pricing-feat">Excel + PDF exports</div>
              <div className="pricing-feat">AI payslip insights</div>
              <div style={{ marginTop: 24 }}><button data-testid="pricing-pro-btn" className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={() => setAuth('register')}>Upgrade to Pro</button></div>
            </div>
            <div className="pricing-card">
              <div className="pricing-name">Business</div>
              <div className="pricing-price">₹599</div>
              <div className="pricing-period">per month · unlimited</div>
              <hr className="pricing-divider" />
              <div className="pricing-feat">Unlimited employees</div>
              <div className="pricing-feat">Bulk upload validation</div>
              <div className="pricing-feat">AI report summaries</div>
              <div className="pricing-feat">Bulk payroll generation</div>
              <div className="pricing-feat">ZIP exports (Group / Batch)</div>
              <div className="pricing-feat">Advanced analytics</div>
              <div className="pricing-feat">Multi-workspace & API access</div>
              <div style={{ marginTop: 24 }}><button data-testid="pricing-business-btn" className="btn btn-surface btn-lg" style={{ width: '100%' }} onClick={() => setAuth('register')}>Get Business</button></div>
            </div>
            <div className="pricing-card">
              <div className="pricing-name">Enterprise</div>
              <div className="pricing-price">₹999</div>
              <div className="pricing-period">per month · multi-workspace</div>
              <hr className="pricing-divider" />
              <div className="pricing-feat">Multi-workspace support</div>
              <div className="pricing-feat">Team collaboration & roles</div>
              <div className="pricing-feat">Admin roles & permissions</div>
              <div className="pricing-feat">Audit logs · API access</div>
              <div className="pricing-feat">Payroll forecasting</div>
              <div className="pricing-feat">Dedicated support</div>
              <div style={{ marginTop: 24 }}><button data-testid="pricing-ent-btn" className="btn btn-surface btn-lg" style={{ width: '100%' }} onClick={() => setAuth('register')}>Contact Sales</button></div>
            </div>
          </div>
        </div>
      </section>

      <section id="testimonials">
        <div className="ln-section">
          <div className="ln-section-label">Customer Stories</div>
          <h2>Loved by finance teams across India</h2>
          <p className="ln-section-sub">Real results from real PayGenie customers.</p>
          <div className="testi-grid">
            {[
              ['A','Anjali Kapoor','CFO, NexaTech Bangalore','We switched from Excel 8 months ago. What used to take 3 days now takes 15 minutes.','linear-gradient(135deg,var(--accent),#4F46E5)'],
              ['R','Rohit Menon','HR Head, BlueSky Fintech','The bulk CSV upload is a lifesaver. We process 180 employees in under 5 minutes.','linear-gradient(135deg,var(--green),#059669)'],
              ['S','Sunita Rao','Finance Director, Orbit Media','PayGenie\'s analytics reports are incredible. Cost analysis, headcount, compliance — all in one beautiful dashboard.','linear-gradient(135deg,var(--purple),#6d28d9)'],
            ].map(([letter, name, role, quote, color]) => (
              <div key={name} className="testi-card">
                <div className="testi-stars">★★★★★</div>
                <p className="testi-text">"{quote}"</p>
                <div className="testi-author">
                  <div className="testi-ava" style={{ background: color }}>{letter}</div>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="ln-cta">
        <h2 style={{ color: '#fff', fontSize: 'clamp(24px,3.5vw,40px)', fontWeight: 800, letterSpacing: '-.04em', marginBottom: 14 }}>Ready to automate payroll?</h2>
        <p style={{ color: 'rgba(255,255,255,.75)', fontSize: 16, marginBottom: 32 }}>Join 12,000+ companies that run smarter payroll with PayGenie.</p>
        <button data-testid="cta-bottom-btn" className="btn btn-xl" style={{ background: '#fff', color: '#1D4ED8', fontWeight: 800 }} onClick={() => setAuth('register')}>Start Free — No credit card required →</button>
      </div>

      <footer style={{ padding: '32px', borderTop: '1px solid var(--border)', textAlign: 'center', fontSize: 12.5, color: 'var(--text-3)' }}>
        © 2026 PayGenie · Built for Indian businesses · Made with ⚡
      </footer>

      <AuthModal open={!!auth} mode={auth || 'login'} onClose={() => setAuth(null)} />
    </div>
  );
}
