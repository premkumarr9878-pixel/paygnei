import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { showToast, launchConfetti, fmt } from '../lib/utils';

const API = process.env.REACT_APP_BACKEND_URL + '/api';

const PLANS = [
  { id: 'starter', name: 'Free', price: 0, period: 'forever', cta: 'Get Started Free',
    features: ['Up to 5 employees','Basic payroll generator','Simple dashboard','Employee management','Basic PDF export','Single payslip generation'] },
  { id: 'pro', name: 'Pro', price: 199, period: 'per month', cta: 'Upgrade to Pro', popular: true,
    features: ['Up to 50 employees','Premium payslip templates','Watermark removed','QR + UPI payment support','Password-protected payslips','Custom branding & logo','Excel + PDF exports','Payslip approval workflow','Dark / Light mode','AI payslip insights','Multi-group & ZIP exports'] },
  { id: 'business', name: 'Business', price: 599, period: 'per month', cta: 'Get Business',
    features: ['Unlimited employees','Bulk upload validation','Smart words & duplicate detection','AI report summaries','Bulk payroll generation','ZIP exports (Group / Batch)','Downloadable error reports','Advanced analytics','Payroll activity timeline','Multi-workspace & API access'] },
  { id: 'enterprise', name: 'Enterprise', price: 999, period: 'per month', cta: 'Contact Sales',
    features: ['Multi-workspace support','Team collaboration & roles','Admin roles & permissions','Audit logs','API access','Payroll forecasting','Employee activity logs','Dedicated support','Advanced reporting','Organization controls'] },
];

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function Billing() {
  const { user, profile, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!user) return;
    supabase.from('subscriptions').select('*').eq('org_id', user.id).order('created_at', { ascending: false }).limit(20)
      .then(({ data }) => setHistory(data || []));
  }, [user, profile]);

  const upgrade = async (planId) => {
    if (planId === profile?.plan) return showToast('Already on this plan');
    if (planId === 'starter') return showToast('Starter is the free default plan');

    setBusy(planId);
    try {
      const ok = await loadRazorpay();
      if (!ok) throw new Error('Razorpay SDK failed to load');

      const { data: order } = await axios.post(`${API}/razorpay/create-order`, { plan: planId, user_id: user.id });

      const opts = {
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'PayGenie',
        description: `${planId.toUpperCase()} Plan — Monthly`,
        order_id: order.order_id,
        prefill: { name: profile?.name, email: profile?.email },
        theme: { color: '#2563EB' },
        handler: async (resp) => {
          try {
            await axios.post(`${API}/razorpay/verify-payment`, {
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
              user_id: user.id,
              plan: planId,
            });
            showToast(`🎉 Upgraded to ${planId}!`);
            launchConfetti();
            refreshProfile();
          } catch (e) {
            showToast('Payment verification failed', 'error');
          }
        },
        modal: { ondismiss: () => showToast('Payment cancelled', 'error') },
      };
      const rzp = new window.Razorpay(opts);
      rzp.on('payment.failed', (r) => showToast(`Payment failed: ${r.error.description}`, 'error'));
      rzp.open();
    } catch (e) {
      showToast(e.response?.data?.detail || e.message, 'error');
    } finally { setBusy(null); }
  };

  return (
    <div className="page" data-testid="billing-page">
      <div className="page-header"><div className="page-title">Billing & Plans</div><div className="page-sub">Current plan: <span className="badge badge-blue">{(profile?.plan || 'starter').toUpperCase()}</span></div></div>

      <div className="pricing-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
        {PLANS.map(p => {
          const current = p.id === profile?.plan;
          return (
            <div key={p.id} className={`pricing-card ${p.popular ? 'featured' : ''}`} data-testid={`plan-${p.id}`}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <div className="pricing-name" style={{ marginBottom: 0 }}>{p.name}</div>
                {p.popular && <span className="badge badge-blue">⭐ Featured</span>}
                {current && <span className="badge badge-green">Active</span>}
              </div>
              <div className="pricing-price">{p.price ? fmt(p.price) : 'Free'}</div>
              <div className="pricing-period">{p.period}</div>
              <hr className="pricing-divider" />
              {p.features.map(f => <div key={f} className="pricing-feat">{f}</div>)}
              <div style={{ marginTop: 24 }}>
                <button
                  className={`btn ${p.popular && !current ? 'btn-primary' : 'btn-surface'} btn-lg`}
                  style={{ width: '100%' }}
                  disabled={current || busy === p.id}
                  onClick={() => upgrade(p.id)}
                  data-testid={`upgrade-${p.id}-btn`}
                >
                  {busy === p.id ? <span className="spinner"></span> : current ? '✓ Current Plan' : p.cta}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {history.length > 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-title" style={{ marginBottom: 14 }}>Payment History</div>
          <table className="tbl">
            <thead><tr><th>Plan</th><th>Amount</th><th>Status</th><th>Order ID</th><th>Date</th></tr></thead>
            <tbody>
              {history.map(s => (
                <tr key={s.id}>
                  <td>{s.plan}</td>
                  <td>{fmt(s.amount)}</td>
                  <td><span className={`badge badge-${s.status === 'active' ? 'green' : s.status === 'failed' ? 'red' : 'orange'}`}>{s.status}</span></td>
                  <td style={{ fontFamily: 'monospace', fontSize: 11 }}>{s.razorpay_order_id}</td>
                  <td>{new Date(s.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
