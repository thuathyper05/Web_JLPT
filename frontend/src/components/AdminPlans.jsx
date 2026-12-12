import React, { useEffect, useState } from 'react';

const endpoint = '/api/admin/billing/plans';
const field = 'mt-1 min-h-11 w-full min-w-0 rounded-md border border-slate-300 px-3 text-sm';
const fields = [
  ['price', 'Giá thanh toán (đồng)', 100000000],
  ['aiChatWeekly', 'Lượt chat AI mỗi tuần', 10000],
  ['aiAnalysisWeekly', 'Lượt phân tích AI mỗi tuần', 10000],
  ['jlptLimit', 'Số đề JLPT mỗi cấp (999 = toàn bộ)', 999]
];

function PlanEditor({ plan, token, onSaved }) {
  const [edits, setDraft] = useState({});
  const draft = { ...plan, features: (plan.features || []).join('\n'), ...edits };
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    setMessage('');
    setError('');
    setBusy(true);
    try {
      const update = Object.fromEntries(fields.map(([name]) => [name, Number(draft[name])]));
      update.features = draft.features.split('\n').map(line => line.trim()).filter(Boolean);
      const response = await fetch(endpoint + '/' + plan.id, {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(update)
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || 'Chưa lưu được cấu hình gói.');
      onSaved(payload.item);
      setDraft({});
      setMessage('Đã lưu và cập nhật giá, hạn mức của gói.');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  return <form onSubmit={save} className="space-y-3 border-t border-rose-100 pt-4">
    <fieldset disabled={busy} className="grid min-w-0 gap-3 sm:grid-cols-2">
      {fields.map(([name, label, max]) => <label key={name} className="block text-sm font-medium">{label}
        <input className={field} type="number" step={1} required min={name === 'price' && plan.id !== 'free' ? 1000 : 0} max={max}
          readOnly={name === 'price' && plan.id === 'free'} value={draft[name]} onChange={event => setDraft(current => ({ ...current, [name]: event.target.value }))} />
      </label>)}
      <label className="block text-sm font-medium sm:col-span-2">Đặc quyền bổ sung hiển thị (mỗi dòng một quyền)
        <textarea className={field + ' py-2'} rows={3} maxLength={1410} value={draft.features}
          onChange={event => setDraft(current => ({ ...current, features: event.target.value }))} />
      </label>
      <div className="sm:col-span-2"><button type="submit" className="study-action study-action-primary">{busy ? 'Đang lưu…' : 'Lưu cấu hình gói'}</button></div>
    </fieldset>
    {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
    {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
  </form>;
}

export default function AdminPlans({ token }) {
  const [plans, setPlans] = useState([]);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => fetch(endpoint, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Không tải được danh sách gói.');
        const { items } = await response.json();
        setPlans(items);
        setSelected(current => items.some(item => item.id === current) ? current : items[0]?.id || '');
        setError('');
      }).catch(err => { if (!controller.signal.aborted) setError(err.message); });
    refresh();
    const timer = setInterval(() => { if (!document.hidden) refresh(); }, 5000);
    return () => { clearInterval(timer); controller.abort(); };
  }, [token]);

  const plan = plans.find(item => item.id === selected);
  return <section className="ui-card space-y-3 p-4 sm:p-5">
    <h2 className="text-base font-bold">Giá và đặc quyền gói</h2>
    {error && <p role="alert" className="text-sm text-rose-800">{error}</p>}
    {plan && <>
      <label className="block max-w-sm text-sm font-medium">Gói cần chỉnh
        <select className={field} value={selected} onChange={event => setSelected(event.target.value)}>
          {plans.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <PlanEditor key={selected} plan={plan} token={token} onSaved={item => setPlans(current => current.map(row => row.id === item.id ? item : row))} />
    </>}
  </section>;
}
