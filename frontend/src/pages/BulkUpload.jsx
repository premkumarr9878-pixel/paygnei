import React, { useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';
import { showToast, launchConfetti, pickColor } from '../lib/utils';
import { canAccess } from '../lib/payroll';
import { useNavigate } from 'react-router-dom';

export default function BulkUpload() {
  const { user, profile } = useAuth();
  const nav = useNavigate();
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(false);

  if (!canAccess(profile?.plan, 'bulkUpload')) {
    return (
      <div className="page" data-testid="bulk-upload-locked">
        <div className="card text-center" style={{ padding: 60 }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>Bulk Upload is a Pro feature</h2>
          <p style={{ color: 'var(--text-2)', marginBottom: 20 }}>Upgrade to Pro to import employees from CSV or Excel.</p>
          <button className="btn btn-primary" onClick={() => nav('/app/billing')}>Upgrade to Pro</button>
        </div>
      </div>
    );
  }

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const ext = f.name.split('.').pop().toLowerCase();
    if (ext === 'csv') {
      Papa.parse(f, { header: true, complete: (res) => setRows(res.data.filter(r => r.Name || r['Employee Name'])) });
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const wb = XLSX.read(ev.target.result, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        setRows(XLSX.utils.sheet_to_json(sheet));
      };
      reader.readAsArrayBuffer(f);
    }
  };

  const upload = async () => {
    if (!rows.length) return;
    setBusy(true);
    try {
      const inserts = rows.map((r, i) => ({
        org_id: user.id,
        emp_id: r['Employee ID'] || r.emp_id || `EMP${String(Date.now()).slice(-4)}${i}`,
        name: r.Name || r['Employee Name'] || r.name,
        role: r.Designation || r.Role || r.role || 'Staff',
        department: r.Department || r.department || 'General',
        salary: Number(r['Gross Salary'] || r.Salary || r.salary || 0),
        email: r.Email || r.email || null,
        pan: r.PAN || null,
        uan: r.UAN || null,
        bank: r['Bank Account'] || null,
        avatar_letter: (r.Name || r['Employee Name'] || 'E')[0].toUpperCase(),
        color: pickColor(i),
        status: 'active',
      })).filter(r => r.name && r.salary > 0);
      const { error } = await supabase.from('employees').insert(inserts);
      if (error) throw error;
      showToast(`${inserts.length} employees uploaded!`);
      launchConfetti();
      setRows([]);
    } catch (e) { showToast(e.message || 'Upload failed', 'error'); }
    finally { setBusy(false); }
  };

  const downloadTemplate = () => {
    const csv = 'Name,Employee ID,Role,Department,Email,Gross Salary,PAN,UAN,Bank Account\nRahul Sharma,EMP001,Software Engineer,Engineering,rahul@company.com,80000,ABCDE1234F,100123456789,XXXX1234\n';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'paygenie_employees_template.csv'; a.click();
  };

  return (
    <div className="page" data-testid="bulk-upload-page">
      <div className="page-header"><div className="page-title">Bulk Upload</div><div className="page-sub">Import employees from CSV or Excel</div></div>

      <div className="card">
        <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
          <label className="btn btn-primary" style={{ cursor: 'pointer' }}>
            📤 Choose File (CSV / XLSX)
            <input data-testid="bulk-file-input" type="file" accept=".csv,.xlsx,.xls" hidden onChange={onFile} />
          </label>
          <button className="btn btn-surface" onClick={downloadTemplate}>⬇ Download Template</button>
        </div>

        {rows.length > 0 && (
          <>
            <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 10 }}>{rows.length} rows ready to upload</div>
            <div className="table-wrap" style={{ maxHeight: 400, overflow: 'auto' }}>
              <table className="tbl">
                <thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Salary</th><th>Email</th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>{r.Name || r['Employee Name']}</td>
                      <td>{r.Designation || r.Role}</td>
                      <td>{r.Department}</td>
                      <td>₹{r['Gross Salary'] || r.Salary}</td>
                      <td>{r.Email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button data-testid="bulk-upload-confirm" className="btn btn-primary btn-lg" style={{ marginTop: 14 }} disabled={busy} onClick={upload}>
              {busy ? <span className="spinner"></span> : `Upload ${rows.length} Employees`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
