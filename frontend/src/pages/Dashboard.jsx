import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, LineElement, PointElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { fmt, fmtMonth } from '../lib/utils';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, LineElement, PointElement, Tooltip, Legend, Filler);

export default function Dashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({ employees: 0, payslips: 0, totalPayroll: 0, deductions: 0 });
  const [history, setHistory] = useState([]);
  const [employees, setEmployees] = useState([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: emps }, { data: pays }] = await Promise.all([
        supabase.from('employees').select('*').eq('org_id', user.id),
        supabase.from('payslips').select('*').eq('org_id', user.id).order('created_at', { ascending: false }).limit(50),
      ]);
      setEmployees(emps || []);
      setHistory(pays || []);
      const totalPayroll = (emps || []).filter(e => e.status === 'active').reduce((s, e) => s + Number(e.salary || 0), 0);
      const deductions = (pays || []).reduce((s, p) => s + Number(p.total_ded || 0), 0);
      setStats({
        employees: (emps || []).filter(e => e.status === 'active').length,
        payslips: (pays || []).length,
        totalPayroll,
        deductions,
      });
    })();
  }, [user]);

  const chartData = {
    labels: history.slice(0, 6).reverse().map(p => p.month),
    datasets: [{ label: 'Net Pay', data: history.slice(0, 6).reverse().map(p => Number(p.net)), backgroundColor: 'rgba(37,99,235,.7)', borderRadius: 6 }]
  };

  const dept = employees.reduce((a, e) => { a[e.department] = (a[e.department] || 0) + 1; return a; }, {});
  const deptData = {
    labels: Object.keys(dept),
    datasets: [{ data: Object.values(dept), backgroundColor: ['#2563EB','#10B981','#F59E0B','#8B5CF6','#EF4444','#06B6D4'] }]
  };

  return (
    <div className="page" data-testid="dashboard-page">
      <div className="page-header">
        <div className="page-title">Welcome back, {profile?.name?.split(' ')[0] || 'there'} 👋</div>
        <div className="page-sub">{fmtMonth()} · Your payroll snapshot</div>
      </div>

      <div className="kpi-grid">
        <KPI label="Active Employees" value={stats.employees} icon="👥" iconBg="var(--accent-g)" delta="+12% MoM" />
        <KPI label="Monthly Payroll" value={fmt(stats.totalPayroll)} icon="💰" iconBg="var(--green-g)" delta="+8% MoM" />
        <KPI label="Payslips Generated" value={stats.payslips} icon="📋" iconBg="var(--orange-g)" delta="This month" />
        <KPI label="Total Deductions" value={fmt(stats.deductions)} icon="🧾" iconBg="var(--purple-g)" delta="PF · ESI · TDS · PT" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginTop: 24 }}>
        <div className="card">
          <div className="card-header"><div className="card-title">Recent Payroll Trend</div></div>
          {history.length > 0
            ? <Bar data={chartData} options={{ plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }} height={220} />
            : <div className="empty-state"><div className="empty-state-icon">📊</div>No payslips yet — go to <Link to="/app/payroll" style={{ color: 'var(--accent)' }}>Generate Payroll</Link></div>}
        </div>
        <div className="card">
          <div className="card-header"><div className="card-title">Department Mix</div></div>
          {employees.length > 0
            ? <Doughnut data={deptData} options={{ plugins: { legend: { position: 'bottom', labels: { color: 'rgb(140,140,150)' } } } }} />
            : <div className="empty-state"><div className="empty-state-icon">🥧</div>Add employees to see the mix</div>}
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="card-header">
          <div className="card-title">Latest Payslips</div>
          <Link to="/app/history" className="btn btn-ghost btn-xs">View all →</Link>
        </div>
        {history.length === 0 ? (
          <div className="empty-state">No payslip history yet</div>
        ) : (
          <table className="tbl">
            <thead><tr><th>Employee</th><th>Month</th><th>Net</th><th>Status</th></tr></thead>
            <tbody>
              {history.slice(0, 5).map(p => (
                <tr key={p.id}>
                  <td>{p.emp_name}</td>
                  <td>{p.month}</td>
                  <td style={{ fontWeight: 700 }}>{fmt(p.net)}</td>
                  <td><span className={`badge badge-${p.status === 'sent' ? 'green' : 'orange'}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function KPI({ label, value, icon, iconBg, delta }) {
  return (
    <div className="kpi-card">
      <div className="kpi-icon" style={{ background: iconBg, color: '#fff' }}>{icon}</div>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-delta up">{delta}</div>
    </div>
  );
}
