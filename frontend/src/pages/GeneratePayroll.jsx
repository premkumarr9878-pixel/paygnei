import React, { useState, useEffect, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { calcBreakdown, canAccess, PLAN_LIMITS } from '../lib/payroll';
import { fmt, fmtMonth, showToast, launchConfetti } from '../lib/utils';
import PayslipTemplate from '../components/PayslipTemplate';

export default function GeneratePayroll() {
  const { user, profile } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({
    employeeId: '',
    empId: '',
    empName: '',
    gross: 60000,
    bonus: 0,
    daysWorked: 31,
    totalDays: 31,
    month: fmtMonth(),
    template: 'corporate',
  });
  const [breakdown, setBreakdown] = useState(calcBreakdown({ gross: 60000, bonus: 0, daysWorked: 31, totalDays: 31 }));
  const [busy, setBusy] = useState(false);
  const slipRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    supabase.from('employees').select('*').eq('org_id', user.id).then(({ data }) => setEmployees(data || []));
  }, [user]);

  useEffect(() => { setBreakdown(calcBreakdown(form)); }, [form]);

  const onChange = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const onPickEmployee = (id) => {
    const emp = employees.find(e => e.id === id);
    if (!emp) return setForm(f => ({ ...f, employeeId: '', empId: '', empName: '' }));
    setForm(f => ({ ...f, employeeId: emp.id, empId: emp.emp_id, empName: emp.name, gross: Number(emp.salary) }));
  };

  const allowedTpls = PLAN_LIMITS[profile?.plan || 'starter'].templates;

  const save = async () => {
    if (!form.empName) return showToast('Pick or enter an employee', 'error');
    setBusy(true);
    try {
      await supabase.from('payslips').insert({
        org_id: user.id,
        employee_id: form.employeeId || null,
        emp_name: form.empName,
        month: form.month,
        month_date: new Date().toISOString().split('T')[0],
        gross: form.gross, bonus: form.bonus,
        pf: breakdown.pf, esi: breakdown.esi, tds: breakdown.tds, pt: breakdown.pt,
        total_ded: breakdown.totalDed, net: breakdown.net,
        days_worked: form.daysWorked, total_days: form.totalDays,
        template: form.template, status: 'draft',
      }).throwOnError();
      showToast('Payslip saved!', 'success');
      launchConfetti();
    } catch (e) { showToast(e.message || 'Save failed', 'error'); }
    finally { setBusy(false); }
  };

  const downloadPDF = async () => {
    if (!slipRef.current) return;
    const canvas = await html2canvas(slipRef.current, { scale: 2, backgroundColor: '#ffffff' });
    const img = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const w = pdf.internal.pageSize.getWidth();
    const h = (canvas.height * w) / canvas.width;
    pdf.addImage(img, 'PNG', 0, 0, w, h);
    pdf.save(`Payslip_${form.empName.replace(/\s/g, '_')}_${form.month.replace(/\s/g, '_')}.pdf`);
    showToast('PDF downloaded');
  };

  return (
    <div className="page" data-testid="payroll-page">
      <div className="page-header">
        <div className="page-title">Generate Payroll</div>
        <div className="page-sub">Calculate, preview and export employee payslips</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '380px 1fr', gap: 16 }}>
        <div className="card">
          <div className="card-title" style={{ marginBottom: 14 }}>Payslip Form</div>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label className="form-label">Pick Employee</label>
            <select className="form-select" data-testid="payroll-emp-select" value={form.employeeId} onChange={(e) => onPickEmployee(e.target.value)}>
              <option value="">— Manual Entry —</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name} ({e.emp_id})</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label className="form-label">Employee Name</label>
            <input className="form-input" value={form.empName} onChange={(e) => onChange('empName', e.target.value)} data-testid="payroll-empname-input" />
          </div>
          <div className="form-grid">
            <div className="form-group"><label className="form-label">Gross (₹)</label><input className="form-input" type="number" value={form.gross} onChange={(e) => onChange('gross', Number(e.target.value))} data-testid="payroll-gross-input" /></div>
            <div className="form-group"><label className="form-label">Bonus (₹)</label><input className="form-input" type="number" value={form.bonus} onChange={(e) => onChange('bonus', Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Days Worked</label><input className="form-input" type="number" value={form.daysWorked} onChange={(e) => onChange('daysWorked', Number(e.target.value))} /></div>
            <div className="form-group"><label className="form-label">Total Days</label><input className="form-input" type="number" value={form.totalDays} onChange={(e) => onChange('totalDays', Number(e.target.value))} /></div>
            <div className="form-group full"><label className="form-label">Pay Month</label><input className="form-input" value={form.month} onChange={(e) => onChange('month', e.target.value)} /></div>
            <div className="form-group full">
              <label className="form-label">Template</label>
              <select className="form-select" data-testid="payroll-template-select" value={form.template} onChange={(e) => onChange('template', e.target.value)}>
                {['corporate','minimal','glass','enterprise'].map(t => (
                  <option key={t} value={t} disabled={!allowedTpls.includes(t)}>
                    {t} {!allowedTpls.includes(t) ? '🔒 Pro' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ background: 'var(--surface-2)', padding: 12, borderRadius: 'var(--r-md)', marginTop: 16, fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Gross + Bonus</span><b>{fmt(breakdown.gross)}</b></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--red)' }}><span>Total Deductions</span><b>−{fmt(breakdown.totalDed)}</b></div>
            <hr style={{ border: 'none', borderTop: '1px dashed var(--border)', margin: '8px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16 }}><span>Net Pay</span><b style={{ color: 'var(--green)' }}>{fmt(breakdown.net)}</b></div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button data-testid="payroll-save-btn" className="btn btn-primary btn-lg" onClick={save} disabled={busy} style={{ flex: 1 }}>💾 Save</button>
            <button data-testid="payroll-pdf-btn" className="btn btn-surface btn-lg" onClick={downloadPDF}>⬇ PDF</button>
          </div>
        </div>

        <div style={{ background: 'var(--surface-2)', padding: 24, borderRadius: 'var(--r-xl)', overflow: 'auto' }}>
          <PayslipTemplate template={form.template} form={form} breakdown={breakdown} profile={profile} innerRef={slipRef} />
        </div>
      </div>
    </div>
  );
}
