import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API = process.env.REACT_APP_BACKEND_URL + '/api';

const SQL = `-- PayGenie Schema (paste this into Supabase → SQL Editor → Run)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, company TEXT NOT NULL, company_addr TEXT,
  email TEXT NOT NULL, plan TEXT DEFAULT 'starter',
  plan_expires TIMESTAMPTZ, avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS employees (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  emp_id TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL,
  department TEXT NOT NULL, salary NUMERIC(12,2) NOT NULL,
  email TEXT, status TEXT DEFAULT 'active',
  pan TEXT, uan TEXT, bank TEXT,
  avatar_letter TEXT, color TEXT DEFAULT 'blue',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, emp_id)
);

CREATE TABLE IF NOT EXISTS payslips (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES employees(id) ON DELETE SET NULL,
  emp_name TEXT NOT NULL, month TEXT NOT NULL, month_date DATE NOT NULL,
  gross NUMERIC(12,2), bonus NUMERIC(12,2) DEFAULT 0,
  pf NUMERIC(12,2), esi NUMERIC(12,2), tds NUMERIC(12,2), pt NUMERIC(12,2),
  total_ded NUMERIC(12,2), net NUMERIC(12,2) NOT NULL,
  days_worked INTEGER DEFAULT 31, total_days INTEGER DEFAULT 31,
  template TEXT DEFAULT 'corporate', status TEXT DEFAULT 'draft',
  sent_at TIMESTAMPTZ, created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leaves (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  employee_id UUID REFERENCES employees(id) ON DELETE CASCADE,
  emp_name TEXT NOT NULL, leave_type TEXT NOT NULL,
  start_date DATE NOT NULL, end_date DATE NOT NULL, days INTEGER NOT NULL,
  reason TEXT, status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  plan TEXT NOT NULL, razorpay_order_id TEXT,
  razorpay_payment_id TEXT, razorpay_signature TEXT,
  amount NUMERIC(10,2) NOT NULL, currency TEXT DEFAULT 'INR',
  status TEXT DEFAULT 'pending',
  period_start TIMESTAMPTZ, period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE profiles      ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees     ENABLE ROW LEVEL SECURITY;
ALTER TABLE payslips      ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaves        ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own_profile"       ON profiles;
DROP POLICY IF EXISTS "own_employees"     ON employees;
DROP POLICY IF EXISTS "own_payslips"      ON payslips;
DROP POLICY IF EXISTS "own_leaves"        ON leaves;
DROP POLICY IF EXISTS "own_subscriptions" ON subscriptions;

CREATE POLICY "own_profile"       ON profiles      FOR ALL USING (auth.uid() = id)     WITH CHECK (auth.uid() = id);
CREATE POLICY "own_employees"     ON employees     FOR ALL USING (auth.uid() = org_id) WITH CHECK (auth.uid() = org_id);
CREATE POLICY "own_payslips"      ON payslips      FOR ALL USING (auth.uid() = org_id) WITH CHECK (auth.uid() = org_id);
CREATE POLICY "own_leaves"        ON leaves        FOR ALL USING (auth.uid() = org_id) WITH CHECK (auth.uid() = org_id);
CREATE POLICY "own_subscriptions" ON subscriptions FOR ALL USING (auth.uid() = org_id) WITH CHECK (auth.uid() = org_id);
`;

export default function SetupGate({ children }) {
  const [ready, setReady] = useState(null);   // null = checking, true = OK, false = missing
  const [copied, setCopied] = useState(false);

  const check = async () => {
    setReady(null);
    try {
      const { data } = await axios.get(`${API}/setup/check`);
      setReady(data.ready);
    } catch { setReady(false); }
  };

  useEffect(() => { check(); }, []);

  if (ready === null) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><span className="spinner" /></div>;
  if (ready === true) return children;

  const projectRef = (process.env.REACT_APP_SUPABASE_URL || '').replace('https://', '').split('.')[0];
  const sqlEditorUrl = `https://supabase.com/dashboard/project/${projectRef}/sql/new`;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--bg)' }} data-testid="setup-gate">
      <div className="card" style={{ maxWidth: 720, width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          <div className="sb-logo-mark">PG</div>
          <h2 style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-.03em', margin: 0 }}>One-time setup</h2>
        </div>
        <p style={{ color: 'var(--text-2)', marginBottom: 16 }}>
          PayGenie needs to create 5 tables in your Supabase project.
          Open your Supabase SQL Editor, paste the script below, click <b>Run</b>, then return here and click "I've run the SQL".
        </p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <a href={sqlEditorUrl} target="_blank" rel="noreferrer" className="btn btn-primary">↗ Open Supabase SQL Editor</a>
          <button className="btn btn-surface" onClick={() => { navigator.clipboard.writeText(SQL); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
            {copied ? '✓ Copied' : '📋 Copy SQL'}
          </button>
          <button className="btn btn-ghost" onClick={check}>↻ Recheck</button>
        </div>
        <pre style={{ background: 'var(--surface-2)', padding: 14, borderRadius: 'var(--r-md)', overflow: 'auto', maxHeight: 360, fontSize: 11.5, lineHeight: 1.5, color: 'var(--text-2)' }}>{SQL}</pre>
        <button data-testid="setup-recheck-btn" className="btn btn-primary btn-lg" style={{ marginTop: 12, width: '100%' }} onClick={check}>I've run the SQL — Recheck</button>
      </div>
    </div>
  );
}
