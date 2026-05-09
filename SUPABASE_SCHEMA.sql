-- ════════════════════════════════════════════════════════════════════
--  PayGenie — Supabase Schema (run this once in Supabase SQL Editor)
-- ════════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── PROFILES ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  company       TEXT NOT NULL,
  company_addr  TEXT,
  email         TEXT NOT NULL,
  plan          TEXT DEFAULT 'starter',
  plan_expires  TIMESTAMPTZ,
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EMPLOYEES ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS employees (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id        UUID REFERENCES profiles(id) ON DELETE CASCADE,
  emp_id        TEXT NOT NULL,
  name          TEXT NOT NULL,
  role          TEXT NOT NULL,
  department    TEXT NOT NULL,
  salary        NUMERIC(12,2) NOT NULL,
  email         TEXT,
  status        TEXT DEFAULT 'active',
  pan           TEXT,
  uan           TEXT,
  bank          TEXT,
  avatar_letter TEXT,
  color         TEXT DEFAULT 'blue',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(org_id, emp_id)
);

-- ─── PAYSLIPS ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payslips (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id        UUID REFERENCES profiles(id) ON DELETE CASCADE,
  employee_id   UUID REFERENCES employees(id) ON DELETE SET NULL,
  emp_name      TEXT NOT NULL,
  month         TEXT NOT NULL,
  month_date    DATE NOT NULL,
  gross         NUMERIC(12,2),
  bonus         NUMERIC(12,2) DEFAULT 0,
  pf            NUMERIC(12,2),
  esi           NUMERIC(12,2),
  tds           NUMERIC(12,2),
  pt            NUMERIC(12,2),
  total_ded     NUMERIC(12,2),
  net           NUMERIC(12,2) NOT NULL,
  days_worked   INTEGER DEFAULT 31,
  total_days    INTEGER DEFAULT 31,
  template      TEXT DEFAULT 'corporate',
  status        TEXT DEFAULT 'draft',
  sent_at       TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── LEAVES ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leaves (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id        UUID REFERENCES profiles(id) ON DELETE CASCADE,
  employee_id   UUID REFERENCES employees(id) ON DELETE CASCADE,
  emp_name      TEXT NOT NULL,
  leave_type    TEXT NOT NULL,
  start_date    DATE NOT NULL,
  end_date      DATE NOT NULL,
  days          INTEGER NOT NULL,
  reason        TEXT,
  status        TEXT DEFAULT 'pending',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── SUBSCRIPTIONS ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id              UUID REFERENCES profiles(id) ON DELETE CASCADE,
  plan                TEXT NOT NULL,
  razorpay_order_id   TEXT,
  razorpay_payment_id TEXT,
  razorpay_signature  TEXT,
  amount              NUMERIC(10,2) NOT NULL,
  currency            TEXT DEFAULT 'INR',
  status              TEXT DEFAULT 'pending',
  period_start        TIMESTAMPTZ,
  period_end          TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ROW LEVEL SECURITY ────────────────────────────────────────────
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

-- ─── AUTO-CREATE PROFILE ON SIGNUP ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, name, company, email, plan)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name',    'User'),
    COALESCE(NEW.raw_user_meta_data->>'company', 'My Company'),
    NEW.email,
    'starter'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
