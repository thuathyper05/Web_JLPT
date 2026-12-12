import ResourceCover from '../components/ResourceCover';
import React, { useEffect, useState } from 'react';
import { BookOpen, Download, FileText, Lock, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];

function authHeaders() {
  const token = localStorage.getItem('nihongo_token');
  return token ? { Authorization: 'Bearer ' + token } : {};
}

export default function ResourcesPage() {
  const { user, openAuth, setActiveTab } = useApp();
  const [items, setItems] = useState(null);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('');
  const [access, setAccess] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState('');
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    setItems(null);
    setError('');
    fetch('/api/resources', { headers: authHeaders(), signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(data => setItems(data.items))
      .catch(() => {
        if (!controller.signal.aborted) setError('Chưa tải được kho tài liệu.');
      });
    return () => controller.abort();
  }, [user, attempt]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  const documents = (items || []).filter(item =>
    item.kind === 'document' && (!level || item.level === level) &&
    (!access || item.access === access) &&
    (item.title + ' ' + item.description).toLocaleLowerCase('vi').includes(query.trim().toLocaleLowerCase('vi'))
  );
  const books = (items || []).filter(item => item.kind === 'book');

  async function openPDF(item, download) {
    if (busy) return;
    setBusy(item.id);
    setError('');
    try {
      const response = await fetch('/api/resources/' + item.id + '/pdf', { headers: authHeaders() });
      if (!response.ok || !response.headers.get('content-type')?.startsWith('application/pdf')) {
        throw new Error(response.status === 401 || response.status === 403 ? 'Kiểm tra lại quyền truy cập gói học.' : 'Chưa mở được tệp PDF.');
      }
      const url = URL.createObjectURL(await response.blob());
      if (!download) {
        setPreview({ title: item.title, url });
        return;
      }
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = item.title + '.pdf';
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (err) {
      setError(err.message || 'Chưa mở được tệp PDF.');
    } finally {
      setBusy('');
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-10 page-reveal">
      <header className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Tài liệu học tiếng Nhật</h1>
        <p className="mt-2 text-sm text-slate-600">Xem và tải học liệu PDF, hoặc chọn sách từ các cửa hàng liên kết.</p>
      </header>
      <section className="space-y-4" aria-labelledby="document-heading">
        <h2 id="document-heading" className="text-lg font-bold">Học liệu PDF</h2>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <label className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3">
            <Search size={17} aria-hidden="true" />
            <input aria-label="Tìm học liệu" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Tìm học liệu…" className="min-h-11 w-full bg-transparent text-sm" />
          </label>
          <select aria-label="Cấp độ" value={level} onChange={e => setLevel(e.target.value)} className="min-h-11 rounded-md border border-slate-200 bg-white px-3 text-sm">
            <option value="">Tất cả cấp độ</option>
            {LEVELS.map(lv => <option key={lv}>{lv}</option>)}
          </select>
          <select aria-label="Quyền truy cập" value={access} onChange={e => setAccess(e.target.value)} className="min-h-11 rounded-md border border-slate-200 bg-white px-3 text-sm">
            <option value="">Tất cả học liệu</option>
            <option value="free">Miễn phí</option>
            <option value="premium">Gói nâng cấp</option>
          </select>
        </div>
        {error && <div role="alert" className="study-notice">{error}
          {!items && <button type="button" className="study-action" onClick={() => setAttempt(a => a + 1)}>Thử lại</button>}
        </div>}
        {!items && !error && <p role="status">Đang tải học liệu…</p>}
        {items && !documents.length && <p className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">Chưa có học liệu phù hợp.</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {documents.map(item => (
            <li key={item.id} className="ui-card flex flex-col gap-3 p-4">
              <div className="flex gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-md bg-rose-50 text-rose-700"><FileText size={20} /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="break-words font-bold">{item.title}</h3>
                  <p className="text-xs text-slate-600">{[item.level, 'PDF', item.access === 'free' ? 'Miễn phí' : 'Gói nâng cấp'].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
              {item.image && <div className="w-24"><ResourceCover image={item.image} crop={item.imageCrop} alt={item.title} loading="lazy" /></div>}
              {item.description && <p className="break-words text-sm leading-relaxed text-slate-600">{item.description}</p>}
              <div className="mt-auto flex flex-wrap gap-2">
                {item.locked ? <button type="button" className="study-action study-action-primary" onClick={() => user ? setActiveTab('pricing') : openAuth('login')}>
                  <Lock size={15} /> {user ? 'Xem gói học' : 'Đăng nhập'}
                </button> : <>
                  <button type="button" className="study-action" disabled={Boolean(busy) || !item.hasFile} onClick={() => openPDF(item, false)}><BookOpen size={15} /> Xem PDF</button>
                  <button type="button" className="study-action study-action-primary" disabled={Boolean(busy) || !item.hasFile} onClick={() => openPDF(item, true)}><Download size={15} /> Tải về</button>
                </>}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="space-y-4" aria-labelledby="book-heading">
        <h2 id="book-heading" className="text-lg font-bold">Sách học tiếng Nhật</h2>
        {items && !books.length && <p className="text-sm text-slate-600">Chưa có sách được giới thiệu.</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {books.map(book => <a key={book.id} href={book.shop} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer"
            aria-label={book.title + ' (mở cửa hàng trong tab mới)'} className="ui-card-interactive block overflow-hidden">
            <ResourceCover image={book.image} crop={book.imageCrop} alt={book.title} loading="lazy" />
          </a>)}
        </div>
      </section>
      {preview && <PDFPreview preview={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}

function PDFPreview({ preview, onClose }) {
  return (
    <dialog ref={node => { if (node && !node.open) node.showModal(); }} onCancel={onClose}
      aria-label={preview.title} className="resource-preview w-[min(94vw,66rem)] rounded-xl bg-white p-4 shadow-xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <strong>{preview.title}</strong>
        <div className="flex gap-2">
          <a href={preview.url} target="_blank" rel="noopener noreferrer" className="study-action">Mở tab mới</a>
          <button type="button" autoFocus className="study-action" onClick={onClose}>Đóng</button>
        </div>
      </div>
      <iframe title={preview.title} src={preview.url} className="h-[70dvh] w-full rounded-md border border-slate-200" />
    </dialog>
  );
}
