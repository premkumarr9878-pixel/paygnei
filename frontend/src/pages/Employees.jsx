import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { fmt, showToast, launchConfetti, colorMap, pickColor } from '../lib/utils';
import { canAccess, PLAN_LIMITS } from '../lib/payroll';
import { useNavigate } from 'react-router-dom';

export default function Employees() {
  const { user, profile } = useAuth();
  const nav = useNavigate();
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const empty = { name: '', emp_id: '', role: '', department: '', salary: 60000, email: '', pan: '', uan: '', bank: '', status: 'active' };
  const [form, setForm] = useState(empty);

  const refresh = async () => {
    const { data } = await supabase.from('employees').select('*').eq('org_id', user.id).order('created_at', { ascending: false });
    setList(data || []);
  };
  useEffect(() => { if (user) refresh(); }, [user]);

  const limit = PLAN_LIMITS[profile?.plan || 'starter'].employees;

  const open = (emp = null) => {
    if (!emp) {
      const active = list.filter(e => e.status === 'active').length;
      if (active >= limit) {
        showToast(`Plan limit reached (${limit}). Upgrade to add more.`, 'error');
        return nav('/app/billing');
      }
      setForm({ ...empty, emp_id: `EMP${String(list.length + 1).padStart(3, '0')}` });
      setEditing(null);
    } else {
      setForm(emp); setEditing(emp.id);
    }
    setShowAdd(true);
  };

  const save = async () => {
    setBusy(true);
    try {
      const payload = {
        org_id: user.id,
        emp_id: form.emp_id,
        name: form.name,
        role: form.role,
        department: form.department,
        salary: Number(form.salary),
        email: form.email || null,
        pan: form.pan || null,
        uan: form.uan || null,
        bank: form.bank || null,
        avatar_letter: form.name?.[0]?.toUpperCase() || 'E',
        color: form.color || pickColor(list.length),
        status: form.status || 'active',
      };
      if (editing) {
        await supabase.from('employees').update(payload).eq('id', editing).eq('org_id', user.id).throwOnError();
        showToast(`${form.name} updated`);
      } else {
        await supabase.from('employees').insert(payload).throwOnError();
        showToast(`${form.name} added!`);
        launchConfetti();
      }
      setShowAdd(false);
      refresh();
    } catch (e) { showToast(e.message || 'Save failed', 'error'); }
    finally { setBusy(false); }
  };

  const del = async (id, name) => {
    if (!window.confirm(`Delete ${name}?`)) return;
    await supabase.from('employees').delete().eq('id', id).eq('org_id', user.id);
    showToast(`${name} removed`);
    refresh();
  };

  const filtered = list.filter(e => {
    const q = filter.toLowerCase();
    return !q || e.name?.toLowerCase().includes(q) || e.role?.toLowerCase().includes(q) || e.department?.toLowerCase().includes(q);
  });

  return (
    <div className="page" data-testid="employees-page">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div className="page-title">Employees</div>
          <div className="page-sub">{list.length} total · {list.filter(e => e.status === 'active').length} active · plan limit {limit === Infinity ? '∞' : limit}</div>
        </div>
        <button data-testid="add-employee-btn" className="btn btn-primary" onClick={() => open()}>+ Add Employee</button>
      </div>

      <div style={{ marginBottom: 14 }}>
        <input className="form-input" placeholder="Search by name, role, department…" value={filter} onChange={(e) => setFilter(e.target.value)} data-testid="employee-search" />
      </div>

      <div className="table-wrap">
        <table className="tbl">
          <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Salary</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {filtered.map(e => (
              <tr key={e.id} data-testid={`emp-row-${e.emp_id}`}>
                <td><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><div className="emp-avatar" style={{ background: colorMap[e.color] || colorMap.blue }}>{e.avatar_letter || e.name?.[0]}</div><div><div style={{ fontWeight: 600 }}>{e.name}</div><div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{e.emp_id} · {e.email || '—'}</div></div></div></td>
                <td>{e.role}</td>
                <td>{e.department}</td>
                <td style={{ fontWeight: 700 }}>{fmt(e.salary)}</td>
                <td><span className={`badge badge-${e.status === 'active' ? 'green' : 'red'}`}>{e.status}</span></td>
                <td style={{ textAlign: 'right' }}>
                  <button className="btn btn-ghost btn-xs" onClick={() => open(e)} data-testid={`edit-${e.emp_id}`}>✏️</button>
                  <button className="btn btn-ghost btn-xs" onClick={() => del(e.id, e.name)} data-testid={`delete-${e.emp_id}`}>🗑</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={6}><div className="empty-state"><div className="empty-state-icon">👥</div>No employees yet</div></td></tr>}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowAdd(false)}>
          <div className="modal-box sm">
            <div className="modal-header">
              <div className="modal-title">{editing ? 'Edit Employee' : 'Add New Employee'}</div>
              <button className="btn btn-ghost btn-xs" onClick={() => setShowAdd(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group"><label className="form-label">Full Name *</label><input data-testid="emp-name-input" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Employee ID *</label><input data-testid="emp-empid-input" className="form-input" value={form.emp_id} onChange={(e) => setForm({ ...form, emp_id: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Role *</label><input data-testid="emp-role-input" className="form-input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Department *</label><input data-testid="emp-dept-input" className="form-input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Email</label><input data-testid="emp-email-input" className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Gross Salary (₹) *</label><input data-testid="emp-salary-input" className="form-input" type="number" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">PAN</label><input data-testid="emp-pan-input" className="form-input" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">UAN</label><input data-testid="emp-uan-input" className="form-input" value={form.uan} onChange={(e) => setForm({ ...form, uan: e.target.value })} /></div>
                <div className="form-group full"><label className="form-label">Bank Account (last 4)</label><input data-testid="emp-bank-input" className="form-input" value={form.bank} onChange={(e) => setForm({ ...form, bank: e.target.value })} /></div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                <button className="btn btn-surface" onClick={() => setShowAdd(false)}>Cancel</button>
                <button data-testid="save-employee-btn" className="btn btn-primary" disabled={busy} onClick={save} style={{ flex: 1 }}>{busy ? <span className="spinner"></span> : (editing ? '✓ Update' : '✓ Add Employee')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
