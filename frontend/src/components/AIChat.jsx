import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../lib/AuthContext';
import { showToast } from '../lib/utils';

const API = process.env.REACT_APP_BACKEND_URL + '/api';

const QUICK = [
  { label: '💰 Net Salary', text: 'How is net salary computed?' },
  { label: '📊 Deductions', text: 'Explain PF, ESI, TDS and PT deductions in India' },
  { label: '⚡ Generate', text: 'How do I generate a payslip in PayGenie?' },
  { label: '📈 Hike Analysis', text: 'If salary is ₹50,000 and hike is 15%, what is new salary?' },
];

export default function AIChat() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState([
    { role: 'assistant', content: "👋 Hi! I'm your AI Payroll Assistant. Ask me anything about payslips, salary calculations, deductions, or compliance." }
  ]);
  const scrollRef = useRef(null);

  useEffect(() => { scrollRef.current?.scrollTo(0, 99999); }, [msgs, open]);

  const send = async (text) => {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: 'user', content: text }];
    setMsgs(next); setInput(''); setBusy(true);
    try {
      const { data } = await axios.post(`${API}/ai/chat`, {
        messages: next.filter(m => m.role !== 'system'),
        context: { plan: profile?.plan, company: profile?.company },
      });
      setMsgs([...next, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      setMsgs([...next, { role: 'assistant', content: '⚠️ AI is busy right now. Please try again.' }]);
      showToast('AI chat error', 'error');
    } finally { setBusy(false); }
  };

  return (
    <>
      <button data-testid="ai-fab-btn" className="ai-fab" onClick={() => setOpen(o => !o)} title="AI Payroll Assistant">✨</button>
      {open && (
        <div className="chat-panel" data-testid="ai-chat-panel">
          <div className="chat-header">
            <div className="chat-ai-avatar">✨</div>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700 }}>PayGenie AI</div>
              <div style={{ fontSize: 11, color: 'var(--text-2)', display: 'flex', gap: 4, alignItems: 'center' }}>
                <span style={{ width: 6, height: 6, background: 'var(--green)', borderRadius: '50%' }} />Online · Payroll Assistant
              </div>
            </div>
            <button onClick={() => setOpen(false)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text-3)', cursor: 'pointer', fontSize: 18 }}>✕</button>
          </div>
          <div ref={scrollRef} className="chat-msgs">
            {msgs.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role === 'user' ? 'user' : 'ai'}`}>{m.content}</div>
            ))}
            {busy && <div className="chat-msg ai"><span className="spinner"></span> Thinking…</div>}
          </div>
          <div style={{ padding: '0 12px 8px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {QUICK.map(q => (
              <button key={q.label} className="btn btn-surface btn-xs" onClick={() => send(q.text)}>{q.label}</button>
            ))}
          </div>
          <form className="chat-input-bar" onSubmit={(e) => { e.preventDefault(); send(input); }}>
            <input data-testid="ai-chat-input" className="chat-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask anything about payroll…" />
            <button data-testid="ai-chat-send-btn" className="chat-send-btn" type="submit">↑</button>
          </form>
        </div>
      )}
    </>
  );
}
