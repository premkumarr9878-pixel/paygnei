import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { fmt, showToast } from '../lib/utils';

export default function History() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    if (!user) return;
    supabase.from('payslips').select('*').eq('org_id', user.id).order('created_at', { ascending: false }).limit(200)
      .then(({ data }) => setRows(data || []));
  }, [user]);

  const exportCSV = () => {
    const header = ['Employee','Month','Gross','Deductions','Net','Status','Date'];
    const csv = [header.join(','),
      ...rows.map(r => [r.emp_name, r.month, r.gross, r.total_ded, r.net, r.status, r.created_at].join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `payslip_history_${new Date().toISOString().slice(0,10)}.csv`; a.click();
    showToast('CSV exported');
  };

  const markSent = async (id) => {
    await supabase.from('payslips').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', id).eq('org_id', user.id);
    setRows(rows.map(r => r.id === id ? { ...r, status: 'sent' } : r));
    showToast('Marked as sent');
  };

  const filtered = rows.filter(r => !filter || r.emp_name?.toLowerCase().includes(filter.toLowerCase()) || r.month?.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="page" data-testid="history-page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div><div className="page-title">Payroll History</div><div className="page-sub">{rows.length} payslip records</div></div>
        <button data-testid="history-export-btn" className="btn btn-surface" onClick={exportCSV}>⬇ Export CSV</button>
      </div>

      <input className="form-input" placeholder="Search by employee or month…" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ marginBottom: 14 }} />

      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>Employee</th><th>Month</th><th>Gross</th><th>Deductions</th><th>Net</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {filtered.map(p => (
              <tr key={p.id}>
                <td>{p.emp_name}</td>
                <td>{p.month}</td>
                <td>{fmt(p.gross)}</td>
                <td style={{ color: 'var(--red)' }}>−{fmt(p.total_ded)}</td>
                <td style={{ fontWeight: 700 }}>{fmt(p.net)}</td>
                <td><span className={`badge badge-${p.status === 'sent' ? 'green' : 'orange'}`}>{p.status}</span></td>
                <td>{p.status === 'draft' && <button className="btn btn-ghost btn-xs" onClick={() => markSent(p.id)}>Mark sent</button>}</td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={7}><div className="empty-state">No payslip records yet</div></td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
