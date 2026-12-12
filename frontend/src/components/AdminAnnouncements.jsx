import React, { useEffect, useMemo, useState } from 'react';
import { ImagePlus, Pencil, Trash2 } from 'lucide-react';

const path = '/api/admin/announcement-popups';
const audienceNames = { all: 'Mọi khách truy cập', guests: 'Khách chưa đăng nhập', members: 'Tài khoản đã đăng nhập', selected: 'Khách hàng được chọn' };
const field = 'mt-1 min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-sm';
const vietnamTime = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' });

function localInput(time) {
  return new Date(new Date(time).getTime() + 7 * 3600000).toISOString().slice(0, 16);
}
function newDraft() {
  return { name: '', alt: '', startsAt: localInput(Date.now()), endsAt: localInput(Date.now() + 86400000), audience: 'all', enabled: true, memberIds: [], image: '' };
}
function statusOf(item) {
  if (!item.enabled) return 'Đã tắt';
  if (Date.parse(item.startsAt) > Date.now()) return 'Đã lên lịch';
  return Date.parse(item.endsAt) <= Date.now() ? 'Đã kết thúc' : 'Đang hiển thị';
}
function toInput(item) {
  return { ...item, startsAt: localInput(item.startsAt), endsAt: localInput(item.endsAt), image: '' };
}

export default function AdminAnnouncements({ token, users }) {
  const [items, setItems] = useState(null);
  const [draft, setDraft] = useState(newDraft);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [preview, setPreview] = useState('');
  const headers = useMemo(() => ({ Authorization: 'Bearer ' + token }), [token]);

  useEffect(() => {
    const controller = new AbortController();
    const refresh = () => fetch(path, { headers, cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Chưa tải được danh sách thông báo ảnh.');
        setItems((await response.json()).items);
      })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    refresh();
    const timer = setInterval(() => { if (!document.hidden) refresh(); }, 5000);
    return () => { clearInterval(timer); controller.abort(); };
  }, [headers]);

  useEffect(() => {
    if (!draft.id || draft.image) return;
    const controller = new AbortController();
    let url;
    fetch(path + '/' + draft.id + '/image', { headers, signal: controller.signal })
      .then(response => response.ok ? response.blob() : null)
      .then(blob => {
        if (!controller.signal.aborted && blob) {
          url = URL.createObjectURL(blob);
          setPreview(url);
        }
      }).catch(() => {});
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [draft.id, draft.image, headers]);

  function change(key, value) {
    setDraft(current => ({ ...current, [key]: value }));
  }
  function select(item) {
    setDraft(item ? toInput(item) : newDraft());
    setPreview('');
    setMemberSearch('');
    setError('');
    setNotice('');
  }
  function pickFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 650 * 1024) {
      event.target.value = '';
      setError('Chọn ảnh PNG, JPG hoặc WebP có dung lượng tối đa 650 KB.');
      return;
    }
    setFileBusy(true);
    const reader = new FileReader();
    reader.onload = () => change('image', reader.result);
    reader.onerror = () => setError('Chưa đọc được tệp ảnh.');
    reader.onloadend = () => setFileBusy(false);
    reader.readAsDataURL(file);
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || fileBusy) return;
    setError('');
    setNotice('');
    if (draft.startsAt >= draft.endsAt) {
      setError('Thời điểm kết thúc phải sau thời điểm bắt đầu.');
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(draft.id ? path + '/' + draft.id : path, {
        method: draft.id ? 'PUT' : 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, startsAt: draft.startsAt + ':00+07:00', endsAt: draft.endsAt + ':00+07:00' })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Chưa lưu được thông báo.');
      setItems(current => [data.item, ...(current || []).filter(item => item.id !== data.item.id)]);
      select(data.item);
      setNotice('Đã lưu thông báo.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(item) {
    if (busy || !window.confirm('Xóa thông báo “' + item.name + '”?')) return;
    setBusy(true);
    setError('');
    try {
      const response = await fetch(path + '/' + item.id, { method: 'DELETE', headers });
      if (!response.ok) throw new Error('Chưa xóa được thông báo.');
      setItems(current => current.filter(row => row.id !== item.id));
      if (draft.id === item.id) select(null);
      setNotice('Đã xóa thông báo.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const filtered = (items || []).filter(item => (!filter || statusOf(item) === filter) &&
    item.name.toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi')));
  const selected = new Set(draft.memberIds);
  const matchingUsers = users.filter(user => user.id && (String(user.email || '') + ' ' + (user.username || '') + ' ' + user.id)
    .toLocaleLowerCase('vi').includes(memberSearch.trim().toLocaleLowerCase('vi'))).slice(0, 40);

  return <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(19rem,24rem)]">
    <section className="ui-card min-w-0 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold">Thông báo ảnh</h2>
        <button className="study-action study-action-primary" type="button" disabled={busy || fileBusy} onClick={() => select(null)}><ImagePlus size={16} /> Tạo thông báo</button>
      </div>
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input className={field} aria-label="Tìm thông báo" placeholder="Tìm theo tên" value={query} onChange={event => setQuery(event.target.value)} />
        <select className={field} aria-label="Lọc trạng thái" value={filter} onChange={event => setFilter(event.target.value)}>
          <option value="">Mọi trạng thái</option>
          {['Đã lên lịch', 'Đang hiển thị', 'Đã kết thúc', 'Đã tắt'].map(status => <option key={status}>{status}</option>)}
        </select>
      </div>
      {!items && !error && <p role="status" className="text-sm text-slate-600">Đang tải thông báo…</p>}
      {items && !filtered.length && <p className="text-sm text-slate-600">Chưa có thông báo phù hợp.</p>}
      <ul className="divide-y divide-rose-100">
        {filtered.map(item => <li key={item.id} className="flex min-w-0 flex-wrap items-start justify-between gap-3 py-4">
          <div className="min-w-0 flex-1 basis-44">
            <p className="font-semibold text-slate-900">{item.name}</p>
            <p className="text-sm text-rose-800">{statusOf(item)} · {audienceNames[item.audience]}{item.audience === 'selected' && ' (' + item.memberIds.length + ')'}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{vietnamTime.format(new Date(item.startsAt))} – {vietnamTime.format(new Date(item.endsAt))}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="study-action" disabled={busy || fileBusy} onClick={() => select(item)}><Pencil size={14} /> Sửa</button>
            <button type="button" className="study-action text-rose-800" disabled={busy || fileBusy} onClick={() => remove(item)}><Trash2 size={14} /> Xóa</button>
          </div>
        </li>)}
      </ul>
    </section>
    <form className="ui-card min-w-0 self-start p-4 sm:p-5" onSubmit={submit}>
      <h2 className="text-base font-bold">{draft.id ? 'Sửa thông báo' : 'Tạo thông báo'}</h2>
      <fieldset className="mt-4 min-w-0 space-y-4" disabled={busy}>
        <label className="block text-sm font-semibold">Tên nội bộ<input className={field} required maxLength={120} value={draft.name} onChange={event => change('name', event.target.value)} /></label>
        <label className="block text-sm font-semibold">Ảnh thông báo
          <input key={draft.id || 'new'} type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block w-full min-w-0 text-sm" required={!draft.id && !draft.image} onChange={pickFile} />
        </label>
        {(draft.image || preview) && <img className="mx-auto max-h-52 max-w-full rounded-lg object-contain" src={draft.image || preview} alt={draft.alt || 'Xem trước ảnh thông báo'} />}
        <label className="block text-sm font-semibold">Mô tả ảnh cho trình đọc màn hình<input className={field} required maxLength={180} value={draft.alt} onChange={event => change('alt', event.target.value)} /></label>
        <div className="space-y-3">
          <p className="text-xs text-slate-600">Lịch theo giờ Việt Nam (UTC+7).</p>
          <label className="block text-sm font-semibold">Bắt đầu<input className={field} type="datetime-local" required value={draft.startsAt} onChange={event => change('startsAt', event.target.value)} /></label>
          <label className="block text-sm font-semibold">Kết thúc<input className={field} type="datetime-local" required value={draft.endsAt} onChange={event => change('endsAt', event.target.value)} /></label>
        </div>
        <label className="block text-sm font-semibold">Đối tượng hiển thị
          <select className={field} value={draft.audience} onChange={event => change('audience', event.target.value)}>
            {Object.entries(audienceNames).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
          </select>
        </label>
        {draft.audience === 'selected' && <div className="rounded-lg border border-rose-100 p-3">
          <label className="block text-sm font-semibold">Tìm khách theo tên hoặc email<input className={field} value={memberSearch} onChange={event => setMemberSearch(event.target.value)} /></label>
          <p className="my-2 text-xs text-slate-600">Đã chọn {selected.size}/200.</p>
          <div className="max-h-48 space-y-1 overflow-y-auto overscroll-contain">
            {matchingUsers.map(user => {
              const id = String(user.id);
              return <label key={id} className="flex min-h-10 items-center gap-2 text-sm">
                <input type="checkbox" checked={selected.has(id)} disabled={!selected.has(id) && selected.size >= 200} onChange={event => {
                  if (event.target.checked) selected.add(id);
                  else selected.delete(id);
                  change('memberIds', [...selected]);
                }} />
                <span className="min-w-0 break-words">{user.email || user.username || id}</span>
              </label>;
            })}
            {!matchingUsers.length && <p className="text-xs text-slate-600">Chưa tìm thấy khách hàng.</p>}
          </div>
        </div>}
        <label className="flex min-h-10 items-center gap-2 text-sm"><input type="checkbox" checked={draft.enabled} onChange={event => change('enabled', event.target.checked)} /> Bật hiển thị theo lịch</label>
        <button type="submit" disabled={fileBusy} className="study-action study-action-primary">{busy ? 'Đang lưu…' : 'Lưu thông báo'}</button>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-slate-700">{notice}</p>}
    </form>
  </div>;
}
