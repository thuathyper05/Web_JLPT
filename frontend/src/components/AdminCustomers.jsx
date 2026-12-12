import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';

const PAGE_SIZE = 20;
const inputClass = 'min-h-11 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900';
const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });
const count = new Intl.NumberFormat('vi-VN');
const providers = { local: 'Email', google: 'Google', facebook: 'Facebook' };

function dateLabel(value) {
  if (!value) return 'Chưa ghi nhận';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? 'Chưa ghi nhận' : date.format(parsed);
}
function getRole(user, adminEmail) {
  if (user.role === 'superadmin' || (adminEmail && user.email === adminEmail)) return 'superadmin';
  return user.role || 'user';
}
function statusOf(user) {
  return user.status === 'banned' ? 'banned' : user.status === 'active' || !user.status ? 'active' : 'other';
}
const stateLabels = { active: 'Hoạt động', banned: 'Đã khóa', other: 'Khác' };

function Status({ user }) {
  const state = statusOf(user);
  return <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
    <span aria-hidden="true" className={'size-1.5 rounded-full ' + (state === 'active' ? 'bg-emerald-600' : state === 'banned' ? 'bg-primary' : 'bg-slate-400')} />
    {stateLabels[state]}
  </span>;
}

function Identity({ user }) {
  const name = user.username || 'Chưa đặt tên';
  return <div className="flex min-w-0 items-start gap-3">
    <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border border-rose-100 bg-rose-50 text-sm font-bold text-rose-700">
      {user.avatar_url ? <img src={user.avatar_url} alt="" loading="lazy" referrerPolicy="no-referrer"
        className="size-full object-cover" /> : (user.username || user.email || 'H').charAt(0).toUpperCase()}
    </span>
    <span className="min-w-0">
      <span className="block break-words font-bold text-slate-900">{name}</span>
      <span className="block break-all text-xs text-slate-600">{user.email || 'Chưa có email'}</span>
    </span>
  </div>;
}

function InfoGroup({ title, rows }) {
  return <section>
    <h3 className="border-b border-slate-200 pb-2 text-sm font-bold text-slate-900">{title}</h3>
    <dl className="divide-y divide-slate-100">
      {rows.map(([label, value]) => <div key={label} className="grid grid-cols-[minmax(6rem,2fr)_minmax(0,3fr)] gap-3 py-2.5 text-sm">
        <dt className="text-slate-600">{label}</dt><dd className="break-words font-medium text-slate-900">{value}</dd>
      </div>)}
    </dl>
  </section>;
}

function UserDetails({ user, adminEmail, onClose, onToggleBan, onDelete }) {
  const dialog = useRef(null);
  const close = useRef(null);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const locked = statusOf(user) === 'banned';

  async function submitLock() {
    setSaving(true);
    try {
      if (await onToggleBan(user.id, user.status, reason.trim())) setReason('');
    } finally {
      setSaving(false);
    }
  }
  const isAdmin = getRole(user, adminEmail) === 'superadmin';
  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    close.current.focus();
    return () => { if (element.open) element.close(); };
  }, []);
  return <dialog ref={dialog} aria-labelledby="customer-dialog-title" onCancel={onClose}
    className="max-h-[90dvh] w-[min(94vw,38rem)] overflow-auto rounded-xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-950/35">
    <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4">
      <h2 id="customer-dialog-title" className="text-base font-bold">Hồ sơ khách hàng</h2>
      <button ref={close} type="button" aria-label="Đóng hồ sơ" onClick={onClose} className="study-action"><X size={17} /></button>
    </header>
    <div className="space-y-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
        <Identity user={user} /><Status user={user} />
      </div>
      <InfoGroup title="Tài khoản" rows={[
        ['Mã tài khoản', user.id], ['Đăng nhập qua', providers[user.auth_provider] || user.auth_provider || 'Email'],
        ['Vai trò', isAdmin ? 'Quản trị viên' : getRole(user, adminEmail)], ['Ngày tạo', dateLabel(user.created_at)]
      ]} />
      <InfoGroup title="Gói học và tiến độ" rows={[
        ['Gói hiện tại', user.subscription?.name || 'Chưa có thông tin'],
        ['Ngày kích hoạt', dateLabel(user.subscription?.activatedAt)],
        ['Hạn gói', user.subscription?.expiresAt ? dateLabel(user.subscription.expiresAt) : user.subscription?.planId === 'lifetime' ? 'Vĩnh viễn' : '—'],
        ['Mã đơn', user.subscription?.orderCode || '—'], ['Cấp độ', user.level_tier || '—'],
        ['Điểm XP', count.format(user.total_xp || 0)], ['Chuỗi học', count.format(user.current_streak || 0) + ' ngày']
      ]} />
      <InfoGroup title="Đăng nhập gần nhất" rows={[
        ['Thời điểm', dateLabel(user.last_login_at)], ['Thiết bị', user.last_device || 'Chưa ghi nhận'], ['IP', user.last_ip || 'Chưa ghi nhận']
      ]} />
      {!isAdmin && <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4">
        {locked ? <p className="w-full break-words text-sm">Lý do khóa: {user.lock_reason || 'Chưa có lý do.'}</p> :
          <label className="w-full text-sm font-semibold">Lý do khóa (người dùng sẽ thấy)
            <textarea rows={3} maxLength={500} value={reason} onChange={event => setReason(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 p-2 font-normal" />
          </label>}
        <button type="button" className="study-action" disabled={saving || (!locked && !reason.trim())} onClick={submitLock}>
          {statusOf(user) === 'banned' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
        </button>
        <button type="button" className="study-action text-rose-700" onClick={() => onDelete(user.id, user.email)}>Xóa tài khoản</button>
      </div>}
    </div>
  </dialog>;
}

export default function AdminCustomers({ users, adminEmail, onToggleBan, onDelete }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [plan, setPlan] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const search = query.trim().toLocaleLowerCase('vi');
  const matching = users.filter(user => (!status || statusOf(user) === status) &&
    (!plan || user.subscription?.planId === plan) &&
    [user.username, user.email, user.id, user.last_ip].some(value => String(value ?? '').toLocaleLowerCase('vi').includes(search)));
  const planOptions = new Map();
  for (const user of users) {
    if (user.subscription?.planId) planOptions.set(user.subscription.planId, user.subscription.name || user.subscription.planId);
  }
  const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const offset = (current - 1) * PAGE_SIZE;
  const selectedUser = users.find(user => user.id === selected);
  function update(setter, value) { setter(value); setPage(1); }

  return <section className="overflow-hidden rounded-xl border border-slate-200 bg-white page-reveal">
    <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-4 sm:p-5">
      <label className="min-w-[12rem] flex-1 text-xs font-semibold text-slate-700">
        Tìm tài khoản
        <span className="relative mt-1 block">
          <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 text-slate-500" />
          <input type="search" className={inputClass + ' w-full pl-9'} placeholder="Tên, email, mã tài khoản hoặc IP" value={query}
            onChange={event => update(setQuery, event.target.value)} />
        </span>
      </label>
      <label className="text-xs font-semibold text-slate-700">Trạng thái
        <select className={inputClass + ' mt-1 block'} value={status} onChange={event => update(setStatus, event.target.value)}>
          <option value="">Tất cả trạng thái</option>{Object.entries(stateLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="text-xs font-semibold text-slate-700">Gói học
        <select className={inputClass + ' mt-1 block'} value={plan} onChange={event => update(setPlan, event.target.value)}>
          <option value="">Tất cả gói</option>{Array.from(planOptions, ([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      {(query || status || plan) && <button type="button" className="study-action" onClick={() => { setQuery(''); setStatus(''); setPlan(''); setPage(1); }}>Xóa bộ lọc</button>}
    </div>
    {matching.length === 0 ? <div className="p-8 text-sm text-slate-600">{users.length ? 'Không có tài khoản khớp bộ lọc.' : 'Chưa có tài khoản để hiển thị.'}</div> :
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"><tr>
            <th scope="col" className="px-4 py-3">Khách hàng</th>
            <th scope="col" className="hidden px-4 py-3 sm:table-cell">Gói học</th>
            <th scope="col" className="hidden px-4 py-3 md:table-cell">Trạng thái</th>
            <th scope="col" className="hidden px-4 py-3 lg:table-cell">Đăng nhập gần nhất</th>
            <th scope="col" className="px-4 py-3 text-right">Hồ sơ</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {matching.slice(offset, offset + PAGE_SIZE).map(user => <tr key={user.id} className="hover:bg-slate-50">
              <th scope="row" className="p-4 text-left">
                <Identity user={user} />
                <div className="mt-2 font-normal md:hidden"><Status user={user} /></div>
              </th>
              <td className="hidden px-4 py-3 sm:table-cell">
                <span className="font-semibold">{user.subscription?.name || '—'}</span>
                {user.subscription?.expiresAt && <span className="block text-xs text-slate-600">Đến {dateLabel(user.subscription.expiresAt)}</span>}
              </td>
              <td className="hidden px-4 py-3 md:table-cell"><Status user={user} /></td>
              <td className="hidden px-4 py-3 text-xs text-slate-600 lg:table-cell">{dateLabel(user.last_login_at)}</td>
              <td className="px-4 py-3 text-right">
                <button type="button" onClick={() => setSelected(user.id)} className="study-action"
                  aria-label={'Xem hồ sơ ' + (user.email || user.username || user.id)}>Xem <ArrowUpRight size={14} aria-hidden="true" /></button>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
      <p role="status">{matching.length ? count.format(offset + 1) + '–' + count.format(Math.min(offset + PAGE_SIZE, matching.length)) : '0'} / {count.format(matching.length)} tài khoản</p>
      {pages > 1 && <div className="flex items-center gap-2">
        <button type="button" className="study-action" disabled={current === 1} onClick={() => setPage(current - 1)}>Trước</button>
        <span className="tabular-nums">{current} / {pages}</span>
        <button type="button" className="study-action" disabled={current === pages} onClick={() => setPage(current + 1)}>Sau</button>
      </div>}
    </div>
    {selectedUser && <UserDetails user={selectedUser} adminEmail={adminEmail} onClose={() => setSelected(null)}
      onToggleBan={onToggleBan} onDelete={onDelete} />}
  </section>;
}
