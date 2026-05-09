import React, { useEffect, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { fmt } from '../lib/utils';

export default function Reports() {
  const { user } = useAuth();
  const [emps, setEmps] = useState([]);
  const [pays, setPays] = useState([]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      supabase.from('employees').select('*').eq('org_id', user.id),
      supabase.from('payslips').select('*').eq('org_id', user.id).order('created_at', { ascending: false }).limit(200),
    ]).then(([{ data: e }, { data: p }]) => { setEmps(e || []); setPays(p || []); });
  }, [user]);

  const dept = emps.reduce((a, e) => { a[e.department] = (a[e.department] || 0) + 1; return a; }, {});
  const deptCost = emps.reduce((a, e) => { a[e.department] = (a[e.department] || 0) + Number(e.salary); return a; }, {});
  const months = pays.reduce((a, p) => { a[p.month] = (a[p.month] || 0) + Number(p.net); return a; }, {});
  const totalDed = pays.reduce((a, p) => ({ pf: a.pf + Number(p.pf || 0), esi: a.esi + Number(p.esi || 0), tds: a.tds + Number(p.tds || 0), pt: a.pt + Number(p.pt || 0) }), { pf: 0, esi: 0, tds: 0, pt: 0 });

  const COLORS = ['#2563EB','#10B981','#F59E0B','#8B5CF6','#EF4444','#06B6D4'];

  return (
    <div className="page" data-testid="reports-page">
      <div className="page-header"><div className="page-title">Reports</div><div className="page-sub">6 live charts powered by your data</div></div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
        <Card title="Headcount by Department">
          {Object.keys(dept).length ? <Doughnut data={{ labels: Object.keys(dept), datasets: [{ data: Object.values(dept), backgroundColor: COLORS }] }} options={{ plugins: { legend: { position: 'bottom', labels: { color: 'rgb(150,150,160)' } } } }} /> : <Empty />}
        </Card>
        <Card title="Salary Cost by Department">
          {Object.keys(deptCost).length ? <Bar data={{ labels: Object.keys(deptCost), datasets: [{ label: 'Cost', data: Object.values(deptCost), backgroundColor: '#2563EB', borderRadius: 6 }] }} options={{ plugins: { legend: { display: false } } }} /> : <Empty />}
        </Card>
        <Card title="Monthly Net Payout">
          {Object.keys(months).length ? <Line data={{ labels: Object.keys(months).reverse(), datasets: [{ label: 'Net', data: Object.values(months).reverse(), borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,.2)', fill: true, tension: .4 }] }} /> : <Empty />}
        </Card>
        <Card title="Deductions Breakdown">
          {pays.length ? <Doughnut data={{ labels: ['PF','ESI','TDS','PT'], datasets: [{ data: [totalDed.pf, totalDed.esi, totalDed.tds, totalDed.pt], backgroundColor: COLORS }] }} options={{ plugins: { legend: { position: 'bottom', labels: { color: 'rgb(150,150,160)' } } } }} /> : <Empty />}
        </Card>
        <Card title="Top 5 Salaries">
          <table className="tbl">
            <thead><tr><th>Employee</th><th>Department</th><th>Salary</th></tr></thead>
            <tbody>
              {[...emps].sort((a, b) => b.salary - a.salary).slice(0, 5).map(e => (
                <tr key={e.id}><td>{e.name}</td><td>{e.department}</td><td>{fmt(e.salary)}</td></tr>
              ))}
              {!emps.length && <tr><td colSpan={3}><Empty /></td></tr>}
            </tbody>
          </table>
        </Card>
        <Card title="Compliance Snapshot">
          <div style={{ padding: 8 }}>
            <Stat label="Total PF Liability" value={fmt(totalDed.pf)} />
            <Stat label="Total ESI" value={fmt(totalDed.esi)} />
            <Stat label="Total TDS" value={fmt(totalDed.tds)} />
            <Stat label="Total Professional Tax" value={fmt(totalDed.pt)} />
          </div>
        </Card>
      </div>
    </div>
  );
}
const Card = ({ title, children }) => (
  <div className="card"><div className="card-header"><div className="card-title">{title}</div></div><div style={{ minHeight: 240 }}>{children}</div></div>
);
const Empty = () => <div className="empty-state">No data yet</div>;
const Stat = ({ label, value }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
    <span style={{ color: 'var(--text-2)' }}>{label}</span><b>{value}</b>
  </div>
);
