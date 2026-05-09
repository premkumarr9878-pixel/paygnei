import React, { useEffect, useState } from 'react';
import { subscribeToasts } from '../lib/utils';

export default function Toast() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    return subscribeToasts((t) => {
      setItems((cur) => [...cur, t]);
      setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== t.id)), 3000);
    });
  }, []);
  return (
    <div id="toast-container">
      {items.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`} data-testid={`toast-${t.type}`}>
          <span>{t.type === 'success' ? '✓' : '⚠'}</span>
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
