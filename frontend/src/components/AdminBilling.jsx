import React, { useEffect, useState } from 'react';

const statuses = { pending: 'Chờ thanh toán', paid: 'Đã thanh toán', cancelled: 'Đã hủy', expired: 'Hết hạn' };
const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const dateTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
const control = 'min-h-11 rounded-md border border-slate-300 px-3 text-sm';

export default function AdminBilling({ token }) {
  const [orders, setOrders] = useState(null);
  const [plans, setPlans] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('');
  const [plan, setPlan] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [recovering, setRecovering] = useState('');
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const response = await fetch('/api/admin/billing/orders', { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal });
        if (!response.ok) throw Error('Chưa tải được đơn hàng. Đang giữ dữ liệu lần cập nhật trước.');
        const data = await response.json();
        if (controller.signal.aborted) return;
        setOrders(data.orders);
        setPlans(data.plans || []);
        setUpdatedAt(new Date());
        setError('');
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message);
      } finally { loading = false; }
    }
    load();
    const timer = setInterval(load, 10000);
    document.addEventListener('visibilitychange', load);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', load);
      controller.abort();
    };
  }, [token, attempt]);

  const search = query.trim().toLowerCase();
  const filtered = (orders || []).filter(order => {
    const day = localDay.format(new Date(order.paidAt || order.createdAt));
    return (!status || order.status === status) && (!plan || order.planId === plan)
      && (!from || day >= from) && (!to || day <= to)
      && [order.orderCode, order.userEmail, order.planName, order.transactionId, order.coupon].some(value => String(value || '').toLowerCase().includes(search));
  });
  const paid = filtered.filter(order => order.status === 'paid');
  const revenue = paid.reduce((sum, order) => sum + Number(order.amount || 0), 0);
  const discount = paid.reduce((sum, order) => sum + Number(order.discountAmount || 0), 0);

  async function recover(order) {
    if (recovering || !window.confirm('Khôi phục quyền gói theo đơn ' + order.orderCode + '? Hạn gói giữ nguyên theo ngày đã thanh toán.')) return;
    setRecovering(order.orderCode);
    setNotice('');
    try {
      const response = await fetch('/api/admin/billing/orders/' + encodeURIComponent(order.orderCode) + '/recover', {
        method: 'POST', headers: { Authorization: 'Bearer ' + token }
      });
      const data = await response.json();
      setNotice(response.ok ? 'Đã khôi phục quyền gói từ đơn ' + order.orderCode + '.' : data.message);
      if (response.ok) setAttempt(value => value + 1);
    } catch { setNotice('Chưa khôi phục được quyền gói.'); }
    finally { setRecovering(''); }
  }

  return <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="space-y-4 border-b border-slate-200 p-4 sm:p-5">
      <dl className="grid gap-3 sm:grid-cols-3">
        {[['Doanh thu đã xác nhận', currency.format(revenue)], ['Đơn đã thanh toán', paid.length], ['Mã giảm giá đã dùng', currency.format(discount)]].map(([label, value]) =>
          <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-3"><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-lg font-bold tabular-nums">{orders ? value : '—'}</dd></div>
        )}
      </dl>
      {plans.length > 0 && <dl className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
        {plans.map(item => <div key={item.id} className="rounded border border-slate-200 p-3 text-sm">
          <dt className="font-bold">{item.name}</dt>
          <dd>{currency.format(item.price)}{item.durationDays ? ' / ' + item.durationDays + ' ngày' : ''}</dd>
          <dd className="text-xs text-slate-600">{item.aiChatWeekly} Chat · {item.aiAnalysisWeekly} phân tích / tuần · {item.jlptLimit >= 999 ? 'Toàn bộ đề' : item.jlptLimit + ' đề'}</dd>
          {item.id !== 'free' && <dd className="text-xs text-slate-600">{item.activeCount} thuê bao đang dùng</dd>}
        </div>)}
      </dl>}
      <div className="flex flex-wrap items-center gap-2">
        <input className={control + ' flex-1'} aria-label="Tìm đơn hàng" placeholder="Mã đơn, email, mã GD hoặc mã giảm giá" value={query} onChange={e => setQuery(e.target.value)} />
        <select className={control} aria-label="Trạng thái" value={status} onChange={e => setStatus(e.target.value)}>
          <option value="">Tất cả trạng thái</option>{Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <select className={control} aria-label="Gói" value={plan} onChange={e => setPlan(e.target.value)}>
          <option value="">Tất cả gói</option>{plans.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <label className="text-sm">Từ <input type="date" className={control} value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /></label>
        <label className="text-sm">Đến <input type="date" className={control} value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></label>
        <button type="button" className="study-action" onClick={() => setAttempt(v => v + 1)}>Làm mới</button>
      </div>
      <p aria-live="polite" className="text-xs text-slate-600">{filtered.length} / {orders?.length ?? '—'} đơn · Lọc theo ngày thanh toán hoặc ngày tạo nếu chưa trả.{updatedAt && ' Cập nhật ' + dateTime.format(updatedAt)}</p>
    </div>
    {error && <p role="alert" className="p-4 text-sm text-rose-700">{error}</p>}
    {notice && <p role="status" className="p-4 text-sm">{notice}</p>}
    {!orders && !error && <p role="status" className="p-4 text-sm">Đang tải đơn hàng…</p>}
    {orders && !filtered.length && <p className="p-4 text-sm">Chưa có đơn phù hợp.</p>}
    {filtered.length > 0 && <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="bg-slate-50"><tr>{['Đơn và tài khoản', 'Gói', 'Thanh toán', 'Trạng thái', 'Thời gian', 'Thao tác'].map(label => <th scope="col" className="p-3" key={label}>{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {filtered.map(order => <tr key={order.orderCode}>
            <th scope="row" className="p-3 text-left"><span className="block font-mono text-xs">{order.orderCode}</span><span className="text-xs font-normal text-slate-600">{order.userEmail || '—'}</span></th>
            <td className="p-3">{order.planName}</td>
            <td className="p-3">{currency.format(order.amount)}{order.coupon && <span className="block text-xs">{order.coupon} · −{currency.format(order.discountAmount)}</span>}</td>
            <td className="p-3">{statuses[order.status] || order.status}{order.transactionId && <span className="block text-xs">GD {order.transactionId}</span>}</td>
            <td className="p-3 text-xs">Tạo {dateTime.format(new Date(order.createdAt))}{order.paidAt && <span className="block">Trả {dateTime.format(new Date(order.paidAt))}</span>}</td>
            <td className="p-3">{order.status === 'paid' && <button type="button" className="study-action" disabled={Boolean(recovering)} onClick={() => recover(order)}>Khôi phục gói</button>}</td>
          </tr>)}
        </tbody>
      </table>
    </div>}
  </section>;
}
