import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { showToast } from '../lib/utils';

export default function Leaves() {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [emps, setEmps] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ employee_id: '', leave_type: 'casual', start_date: '', end_date: '', reason: '' });

  const refresh = async () => {
    const { data } = await supabase.from('leaves').select('*').eq('org_id', user.id).order('start_date', { ascending: false });
    setLeaves(data || []);
  };

  useEffect(() => {
    if (!user) return;
    refresh();
    supabase.from('employees').select('id,name').eq('org_id', user.id).then(({ data }) => setEmps(data || []));
  }, [user]);

  const submit = async () => {
    if (!form.employee_id || !form.start_date || !form.end_date) return showToast('Fill all fields', 'error');
    const days = Math.ceil((new Date(form.end_date) - new Date(form.start_date)) / 86400000) + 1;
    const emp = emps.find(e => e.id === form.employee_id);
    try {
      await supabase.from('leaves').insert({
        org_id: user.id, employee_id: form.employee_id, emp_name: emp?.name || '',
        leave_type: form.leave_type, start_date: form.start_date, end_date: form.end_date,
        days, reason: form.reason, status: 'pending',
      }).throwOnError();
      showToast('Leave request submitted!');
      setShow(false); refresh();
      setForm({ employee_id: '', leave_type: 'casual', start_date: '', end_date: '', reason: '' });
    } catch (e) { showToast(e.message, 'error'); }
  };

  const setStatus = async (id, status) => {
    await supabase.from('leaves').update({ status }).eq('id', id).eq('org_id', user.id);
    showToast(`Leave ${status}`);
    refresh();
  };

  return (
    <div className="page" data-testid="leaves-page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <div><div className="page-title">Leave Tracker</div><div className="page-sub">{leaves.length} requests</div></div>
        <button data-testid="new-leave-btn" className="btn btn-primary" onClick={() => setShow(true)}>+ New Leave Request</button>
      </div>

      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>Employee</th><th>Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {leaves.map(l => (
              <tr key={l.id}>
                <td>{l.emp_name}</td>
                <td><span className="badge badge-blue">{l.leave_type}</span></td>
                <td>{l.start_date}</td>
                <td>{l.end_date}</td>
                <td>{l.days}</td>
                <td style={{ maxWidth: 200 }}>{l.reason}</td>
                <td><span className={`badge badge-${l.status === 'approved' ? 'green' : l.status === 'rejected' ? 'red' : 'orange'}`}>{l.status}</span></td>
                <td>
                  {l.status === 'pending' && (
                    <>
                      <button className="btn btn-ghost btn-xs" onClick={() => setStatus(l.id, 'approved')}>✓</button>
                      <button className="btn btn-ghost btn-xs" onClick={() => setStatus(l.id, 'rejected')}>✕</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {!leaves.length && <tr><td colSpan={8}><div className="empty-state">No leave requests yet</div></td></tr>}
          </tbody>
        </table>
      </div>

      {show && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShow(false)}>
          <div className="modal-box sm">
            <div className="modal-header"><div className="modal-title">New Leave Request</div><button className="btn btn-ghost btn-xs" onClick={() => setShow(false)}>✕</button></div>
            <div className="modal-body">
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label className="form-label">Employee *</label>
                <select className="form-select" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                  <option value="">— Select —</option>
                  {emps.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              </div>
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Type</label>
                  <select className="form-select" value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })}>
                    <option value="casual">Casual</option><option value="sick">Sick</option><option value="earned">Earned</option><option value="maternity">Maternity</option>
                  </select>
                </div>
                <div className="form-group"></div>
                <div className="form-group"><label className="form-label">From *</label><input type="date" className="form-input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">To *</label><input type="date" className="form-input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Reason</label><textarea className="form-textarea" rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
              </div>
              <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: 16 }} onClick={submit} data-testid="submit-leave-btn">Submit Request</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
