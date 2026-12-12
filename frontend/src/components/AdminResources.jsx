import React, { useEffect, useState } from 'react';
import ResourceCover from './ResourceCover';

const DEFAULT_CROP = { x: 50, y: 50, zoom: 1 };

const EMPTY = { kind: 'document', title: '', level: '', description: '', access: 'free', published: false, image: '', shop: '' };
const fieldClass = 'min-h-11 w-full rounded-md border border-slate-300 bg-white px-3 text-slate-900';

function encodePdf(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function AdminResources({ token }) {
  const [items, setItems] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [revision, setRevision] = useState(0);
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/resources', { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
      .then(response => {
        if (!response.ok) throw Error('Không tải được danh sách tài liệu.');
        return response.json();
      })
      .then(data => setItems(data.items))
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [token, revision]);

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden && !busy) setRevision(value => value + 1);
    };
    const timer = setInterval(refresh, 10000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [busy]);

  function select(item) {
    setDraft(item);
    setFile(null);
    setVersion(value => value + 1);
    setStatus('');
    setError('');
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setStatus('');
    setBusy(true);
    try {
      if (file && file.size > 8 * 1024 * 1024) throw Error('Tệp PDF tối đa 8 MB.');
      const pdf = draft.kind === 'document' && file ? await encodePdf(file) : undefined;
      const response = await fetch('/api/admin/resources/' + (draft.id || 'new'), {
        method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, pdf })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(payload.message || 'Không lưu được. Kiểm tra phiên quản trị và dung lượng tệp.');
      setDraft({ ...draft, id: payload.id, hasFile: draft.kind === 'document' && Boolean(file || draft.hasFile) });
      setFile(null);
      setVersion(value => value + 1);
      setRevision(value => value + 1);
      setStatus(draft.published ? 'Đã lưu và hiển thị.' : 'Đã lưu ở trạng thái ẩn.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function setField(name, value) {
    setDraft(current => ({ ...current, [name]: value }));
  }

  return (
    <section className="rounded-xl bg-white p-4 text-slate-900 sm:p-6">
      <h2 className="text-lg font-bold">Quản lý tài liệu và sách</h2>
      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_2fr]">
        <div className="space-y-2">
          <button type="button" className="study-action study-action-primary" disabled={busy} onClick={() => select(EMPTY)}>Thêm tài liệu hoặc sách</button>
          {!items && !error && <p role="status">Đang tải…</p>}
          {items?.length === 0 && <p className="text-sm text-slate-600">Chưa có mục nào.</p>}
          <ul className="max-h-96 space-y-2 overflow-auto">
            {items?.map(item => <li key={item.id}>
              <button type="button" disabled={busy} aria-pressed={draft.id === item.id} className={'w-full break-words border p-2 text-left text-sm ' + (draft.id === item.id ? 'border-primary bg-rose-50' : 'border-slate-200')}
                onClick={() => select(item)}>{item.title} · {item.published ? 'Đang hiện' : 'Đang ẩn'}</button>
            </li>)}
          </ul>
        </div>
        <form onSubmit={save} className="space-y-3 text-sm">
          <fieldset disabled={busy} className="space-y-3">
            <label className="block">Tên<input required maxLength={120} className={fieldClass} value={draft.title} onChange={e => setField('title', e.target.value)} /></label>
            <label className="block">Loại
              <select className={fieldClass} value={draft.kind} onChange={e => { setField('kind', e.target.value); setFile(null); }}>
                <option value="document">Học liệu PDF</option><option value="book">Sách liên kết</option>
              </select>
            </label>
            {draft.kind === 'document' ? <>
              <label className="block">Cấp độ
                <select className={fieldClass} value={draft.level} onChange={e => setField('level', e.target.value)}>
                  <option value="">Chung</option>{['N5', 'N4', 'N3', 'N2', 'N1'].map(level => <option key={level}>{level}</option>)}
                </select>
              </label>
              <label className="block">Quyền xem và tải
                <select className={fieldClass} value={draft.access} onChange={e => setField('access', e.target.value)}>
                  <option value="free">Miễn phí</option><option value="premium">Gói nâng cấp</option>
                </select>
              </label>
              <label className="block">Mô tả<textarea maxLength={600} className={fieldClass + ' py-2'} value={draft.description} onChange={e => setField('description', e.target.value)} /></label>
              <label className="block">{draft.hasFile ? 'Thay PDF hiện tại' : 'Tệp PDF'} (tối đa 8 MB)
                <input key={version} type="file" required={!draft.hasFile} accept=".pdf,application/pdf" className="block w-full" onChange={e => setFile(e.target.files[0] || null)} />
              </label>
            </> : <>

              <label className="block">Liên kết Shopee hoặc TikTok Shop<input type="url" required className={fieldClass} value={draft.shop} onChange={e => setField('shop', e.target.value)} /></label>
            </>}
            <label className="block">Đường dẫn ảnh bìa (HTTPS)
              <input type="url" required={draft.kind === 'book'} className={fieldClass} value={draft.image || ''}
                onChange={event => setDraft(current => ({ ...current, image: event.target.value.trim(), imageCrop: null }))} />
            </label>
            {draft.image?.startsWith('https://') && <div className="grid min-w-0 gap-3 rounded-lg border border-rose-100 p-3 sm:grid-cols-[8.25rem_minmax(0,1fr)]">
              <div className="mx-auto w-full max-w-40"><ResourceCover image={draft.image} crop={draft.imageCrop} alt="Xem trước ảnh bìa" /></div>
              <div className="min-w-0 space-y-2">
                <p className="font-semibold">Cắt ảnh bìa · 3:4</p>
                <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(draft.imageCrop)}
                  onChange={event => setField('imageCrop', event.target.checked ? { ...DEFAULT_CROP } : null)} /> Cắt theo khung</label>
                {draft.imageCrop && [['zoom', 'Thu phóng', 1, 3, 0.05], ['x', 'Vị trí ngang', 0, 100, 1], ['y', 'Vị trí dọc', 0, 100, 1]].map(([key, label, min, max, step]) =>
                  <label key={key} className="block">{label}
                    <input type="range" className="block w-full accent-rose-600" min={min} max={max} step={step} value={draft.imageCrop[key]}
                      onChange={event => setField('imageCrop', { ...draft.imageCrop, [key]: Number(event.target.value) })} />
                  </label>)}
              </div>
            </div>}
            <label className="flex items-center gap-2"><input type="checkbox" checked={draft.published} onChange={e => setField('published', e.target.checked)} /> Hiển thị ngoài trang Tài liệu</label>
            <button type="submit" className="study-action study-action-primary" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
          </fieldset>
          {error && <p role="alert" className="text-rose-700">{error}</p>}
          {status && <p role="status" className="text-emerald-700">{status}</p>}
        </form>
      </div>
    </section>
  );
}
