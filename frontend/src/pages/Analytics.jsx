import React, { useEffect, useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { fmt } from '../lib/utils';

export default function Analytics() {
  const { user } = useAuth();
  const [pays, setPays] = useState([]);
  const [emps, setEmps] = useState([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('payslips').select('*').eq('org_id', user.id).order('month_date'),
      supabase.from('employees').select('*').eq('org_id', user.id),
    ]).then(([{ data: p }, { data: e }]) => { setPays(p || []); setEmps(e || []); });
  }, [user]);

  const monthly = {};
  pays.forEach(p => {
    if (!monthly[p.month]) monthly[p.month] = { gross: 0, ded: 0, net: 0 };
    monthly[p.month].gross += Number(p.gross || 0);
    monthly[p.month].ded += Number(p.total_ded || 0);
    monthly[p.month].net += Number(p.net || 0);
  });
  const labels = Object.keys(monthly);
  const totalGross = pays.reduce((s, p) => s + Number(p.gross || 0), 0);
  const totalNet = pays.reduce((s, p) => s + Number(p.net || 0), 0);
  const avgSalary = emps.length ? emps.reduce((s, e) => s + Number(e.salary), 0) / emps.length : 0;

  return (
    <div className="page" data-testid="analytics-page">
      <div className="page-header"><div className="page-title">Analytics</div><div className="page-sub">Trends & insights from your payroll data</div></div>

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="kpi-card"><div className="kpi-icon" style={{ background: 'var(--accent-g)', color: '#fff' }}>💰</div><div className="kpi-label">Total Gross Paid</div><div className="kpi-value">{fmt(totalGross)}</div></div>
        <div className="kpi-card"><div className="kpi-icon" style={{ background: 'var(--green-g)', color: '#fff' }}>📈</div><div className="kpi-label">Total Net Paid</div><div className="kpi-value">{fmt(totalNet)}</div></div>
        <div className="kpi-card"><div className="kpi-icon" style={{ background: 'var(--orange-g)', color: '#fff' }}>📊</div><div className="kpi-label">Avg Salary</div><div className="kpi-value">{fmt(Math.round(avgSalary))}</div></div>
        <div className="kpi-card"><div className="kpi-icon" style={{ background: 'var(--purple-g)', color: '#fff' }}>👥</div><div className="kpi-label">Total Employees</div><div className="kpi-value">{emps.length}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header"><div className="card-title">Gross vs Deductions vs Net</div></div>
        {labels.length ? (
          <Line data={{
            labels,
            datasets: [
              { label: 'Gross', data: labels.map(l => monthly[l].gross), borderColor: '#2563EB', backgroundColor: 'rgba(37,99,235,.2)', fill: true, tension: .4 },
              { label: 'Deductions', data: labels.map(l => monthly[l].ded), borderColor: '#EF4444', backgroundColor: 'rgba(239,68,68,.15)', fill: true, tension: .4 },
              { label: 'Net', data: labels.map(l => monthly[l].net), borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,.2)', fill: true, tension: .4 },
            ]
          }} />
        ) : <div className="empty-state">No analytics yet — generate payroll first</div>}
      </div>

      <div className="card">
        <div className="card-header"><div className="card-title">Department Cost Distribution</div></div>
        {emps.length ? (
          <Bar data={{
            labels: [...new Set(emps.map(e => e.department))],
            datasets: [{ label: 'Salary', data: [...new Set(emps.map(e => e.department))].map(d => emps.filter(e => e.department === d).reduce((s, e) => s + Number(e.salary), 0)), backgroundColor: '#8B5CF6', borderRadius: 6 }]
          }} options={{ plugins: { legend: { display: false } } }} />
        ) : <div className="empty-state">Add employees to see analytics</div>}
      </div>
    </div>
  );
}
