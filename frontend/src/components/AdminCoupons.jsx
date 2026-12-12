import React, { useEffect, useRef, useState } from 'react';

const blank = { code: '', label: '', percent: 10, expiryDate: '', enabled: true, maxUses: '', planIds: [] };
const field = 'mt-1 min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-sm';
const dateInVietnam = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });

export default function AdminCoupons({ token }) {
  const [plans, setPlans] = useState([]);
  const [planFilter, setPlanFilter] = useState('');
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(blank);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const saveRevision = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    let fetching = false;
    async function load() {
      if (fetching || document.hidden) return;
      fetching = true;
      const revision = saveRevision.current;
      try {
        const response = await fetch('/api/admin/billing/coupons', { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal });
        if (response.status === 404) throw Error('Backend đang chạy chưa có API mã giảm giá. Cần chạy phiên bản mới.');
        if (!response.ok) throw Error('Không tải được danh sách mã giảm giá.');
        const result = await response.json();
        if (!Array.isArray(result.items)) throw Error('Máy chủ không trả về danh sách mã giảm giá.');
        if (!controller.signal.aborted && revision === saveRevision.current) {
          setItems(result.items);
          setPlans(result.plans || []);
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      } finally { fetching = false; }
    }
    load();
    const timer = setInterval(load, 10000);
    document.addEventListener('visibilitychange', load);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
    };
  }, [token, refresh]);

  function select(item) {
    setEditing(Boolean(item));
    setDraft(item ? { ...item, maxUses: item.maxUses ?? '', planIds: item.planIds || [], expiryDate: dateInVietnam.format(new Date(item.expiresAt)) } : blank);
    setError('');
    setNotice('');
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    const code = draft.code.trim().toUpperCase();
    try {
      const response = await fetch('/api/admin/billing/coupons/' + encodeURIComponent(code), {
        method: 'PUT',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, percent: Number(draft.percent), maxUses: draft.maxUses === '' ? null : Number(draft.maxUses), create: !editing })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 404 && !data.message) throw Error('Backend đang chạy chưa có API lưu mã. Cần chạy phiên bản mới.');
      if (!response.ok) throw Error(data.message || 'Không lưu được mã giảm giá.');
      if (data.coupon?.code !== code || !data.coupon.status) throw Error('Máy chủ chưa xác nhận lưu mã. Tải lại danh sách để kiểm tra.');
      saveRevision.current += 1;
      setItems(current => [data.coupon, ...(current || []).filter(item => item.code !== code)]);
      setQuery('');
      setFilter('');
      setPlanFilter('');
      setEditing(true);
      setDraft(current => ({ ...current, code }));
      setNotice('Đã lưu mã ' + code + '.');
      setRefresh(value => value + 1);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function remove(item) {
    if (busy || !window.confirm('Xóa mã ' + item.code + '? Mã sẽ ngừng áp dụng cho đơn mới.')) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/billing/coupons/' + encodeURIComponent(item.code), {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + token }
      });
      if (response.status !== 204) {
        const data = await response.json().catch(() => ({}));
        throw Error(data.message || 'Chưa xóa được mã giảm giá.');
      }
      saveRevision.current += 1;
      setItems(current => (current || []).filter(row => row.code !== item.code));
      if (editing && draft.code === item.code) select(null);
      setNotice('Đã xóa mã ' + item.code + '.');
      setRefresh(value => value + 1);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  const visible = (items || []).filter(item => (!filter || filter === item.status) &&
    (!planFilter || !item.planIds?.length || item.planIds.includes(planFilter)) &&
    (item.code + ' ' + item.label).toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')));
  const labels = { active: 'Đang bật', disabled: 'Đã tắt', expired: 'Hết hạn', exhausted: 'Hết lượt' };

  return <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
    <section className="ui-card overflow-hidden">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 p-4">
        <input aria-label="Tìm mã giảm giá" placeholder="Tìm mã hoặc tên chương trình" value={query} onChange={e => setQuery(e.target.value)}
          className="min-h-11 flex-1 rounded-md border border-slate-300 px-3 text-sm" />
        <select aria-label="Trạng thái" value={filter} onChange={e => setFilter(e.target.value)} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm">
          <option value="">Tất cả trạng thái</option>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select aria-label="Lọc theo gói áp dụng" value={planFilter} onChange={e => setPlanFilter(e.target.value)} className="min-h-11 rounded-md border border-slate-300 px-3 text-sm">
          <option value="">Mọi gói áp dụng</option>
          {plans.map(plan => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
        </select>
        <button type="button" className="study-action study-action-primary" disabled={busy} onClick={() => select(null)}>Thêm mã</button>
      </div>
      {items === null && !error && <p className="p-4 text-sm" role="status">Đang tải mã giảm giá…</p>}
      {items && !visible.length && <p className="p-4 text-sm">Chưa có mã phù hợp.</p>}
      {visible.length > 0 && <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50"><tr>{['Mã', 'Mức giảm', 'Hạn dùng', 'Trạng thái', 'Đã dùng', 'Đang giữ', 'Còn lại', 'Gói áp dụng', ''].map((label, i) => <th key={i} scope="col" className="whitespace-nowrap p-3">{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {visible.map(item => <tr key={item.code} className={item.code === draft.code && editing ? 'bg-rose-50/60' : undefined}>
              <th scope="row" className="p-3 text-left"><span className="font-mono">{item.code}</span><span className="block font-normal text-slate-600">{item.label}</span></th>
              <td className="p-3 tabular-nums">{item.percent}%</td>
              <td className="whitespace-nowrap p-3">{dateInVietnam.format(new Date(item.expiresAt))}</td>
              <td className="whitespace-nowrap p-3">{labels[item.status]}</td>
              <td className="p-3 tabular-nums">{item.paidUses}</td>
              <td className="p-3 tabular-nums">{item.heldUses ?? 0}</td>
              <td className="whitespace-nowrap p-3 tabular-nums">{item.remainingUses ?? 'Không giới hạn'}</td>
              <td className="min-w-32 p-3">{item.planIds?.length ? item.planIds.map(id => plans.find(plan => plan.id === id)?.name || id).join(", ") : "Mọi gói trả phí"}</td>
              <td className="p-3"><div className="flex gap-2">
                <button type="button" className="study-action" disabled={busy} onClick={() => select(item)} aria-label={'Sửa mã ' + item.code}>Sửa</button>
                <button type="button" className="study-action text-rose-700" disabled={busy} onClick={() => remove(item)} aria-label={'Xóa mã ' + item.code}>Xóa</button>
              </div></td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    </section>
    <form className="ui-card self-start p-4" onSubmit={save}>
      <h2 className="text-base font-bold">{editing ? 'Sửa mã giảm giá' : 'Tạo mã giảm giá'}</h2>
      <fieldset className="mt-4 space-y-3" disabled={busy}>
        <label className="block text-sm font-semibold">Mã
          <input required readOnly={editing} pattern="[A-Z0-9_\-]{3,30}" title="Từ 3 đến 30 ký tự in hoa, số, gạch ngang hoặc gạch dưới."
            value={draft.code} onChange={e => setDraft({ ...draft, code: e.target.value.toUpperCase() })} className={field + ' font-mono'} />
        </label>
        <label className="block text-sm font-semibold">Tên chương trình
          <input required maxLength={100} value={draft.label} onChange={e => setDraft({ ...draft, label: e.target.value })} className={field} />
        </label>
        <label className="block text-sm font-semibold">Mức giảm (%)
          <input required type="number" min={1} max={99} step={1} value={draft.percent} onChange={e => setDraft({ ...draft, percent: e.target.value })} className={field} />
        </label>
        <label className="block text-sm font-semibold">Số lượt sử dụng tối đa
          <input type="number" min={1} max={1000000} step={1} placeholder="Để trống nếu không giới hạn"
            value={draft.maxUses} onChange={e => setDraft({ ...draft, maxUses: e.target.value })} className={field} />
          <span className="mt-1 block text-xs font-normal text-slate-600">Đơn chờ thanh toán giữ một lượt đến khi hết hạn hoặc bị hủy.</span>
        </label>
        <label className="block text-sm font-semibold">Hạn dùng (đến hết ngày, giờ Việt Nam)
          <input required type="date" value={draft.expiryDate} onChange={e => setDraft({ ...draft, expiryDate: e.target.value })} className={field} />
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.enabled} onChange={e => setDraft({ ...draft, enabled: e.target.checked })} /> Cho phép dùng tại trang thanh toán</label>
        <fieldset className="space-y-2 rounded-md border border-slate-200 p-3">
          <legend className="px-1 text-sm font-semibold">Gói áp dụng</legend>
          <p className="text-xs text-slate-600">Để trống để áp dụng cho mọi gói trả phí.</p>
          {plans.map(({ id, name }) => <label key={id} className="flex min-h-8 items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.planIds.includes(id)} onChange={event => {
              const checked = event.target.checked;
              setDraft(current => ({ ...current, planIds: checked ? [...current.planIds, id] : current.planIds.filter(value => value !== id) }));
            }} />
            {name}
          </label>)}
        </fieldset>
        <button type="submit" className="study-action study-action-primary">{busy ? 'Đang lưu…' : 'Lưu mã'}</button>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-emerald-700">{notice}</p>}
    </form>
  </div>;
}
