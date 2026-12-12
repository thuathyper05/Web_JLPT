import React, { useEffect, useState } from 'react';
import { JLPT_OFFICIAL_SPECS } from '../data/jlptPastExams';

function template(level) {
  return JLPT_OFFICIAL_SPECS[level].sections.map(section => ({
    id: section.id,
    minutes: section.minutes,
    questions: [{
      q: '', opts: ['', '', '', ''], ans: '',
      scoreGroup: section.id === 'listen' ? 'listen' : 'lang',
      ...(section.id === 'listen' ? { audioScript: '' } : {}),
      ex: ''
    }]
  }));
}

export default function AdminExams({ token }) {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState({ level: 'N5', title: '', published: false, access: 'free' });
  const [content, setContent] = useState(() => JSON.stringify(template('N5'), null, 2));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [paper, setPaper] = useState(null);
  const [audio, setAudio] = useState(null);
  const [fileVersion, setFileVersion] = useState(0);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/admin/custom-exams', { headers: { Authorization: 'Bearer ' + token }, signal: controller.signal })
      .then(r => { if (!r.ok) throw Error('Chưa tải được danh sách đề.'); return r.json(); })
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
    const next = item || { level: 'N5', title: '', published: false, access: 'free' };
    setDraft(next);
    setPaper(null);
    setAudio(null);
    setFileVersion(v => v + 1);
    setContent(JSON.stringify(next.sections || template(next.level), null, 2));
    setMessage('');
    setError('');
  }

  async function change(method) {
    if (busy) return;
    if (method === 'DELETE' && !window.confirm('Xóa đề này khỏi danh sách thi thử?')) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const sections = method === 'PUT' ? JSON.parse(content) : undefined;
      const hasAttachments = Boolean(paper || audio);
      const response = await fetch('/api/admin/custom-exams/' + (draft.id || 'new'), {
        method,
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: method === 'PUT' ? JSON.stringify({ ...draft, sections, published: hasAttachments ? false : draft.published }) : undefined
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw Error(data.message || 'Không lưu được thay đổi.');
      }
      if (method === 'DELETE') select(null);
      else {
        const { id } = await response.json();
        setDraft(current => ({ ...current, id }));
        for (const [type, file] of [['paper', paper], ['audio', audio]]) {
          if (!file) continue;
          const upload = await fetch('/api/admin/custom-exams/' + id + '/file/' + type, {
            method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/octet-stream' }, body: file
          });
          if (!upload.ok) {
            const data = await upload.json().catch(() => ({}));
            throw Error(data.message || 'Tải tệp thất bại. Đề đã lưu ở trạng thái ẩn, có thể thử lại.');
          }
        }
        if (hasAttachments && draft.published) {
          const publish = await fetch('/api/admin/custom-exams/' + id, {
            method: 'PUT', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...draft, sections })
          });
          if (!publish.ok) {
            const data = await publish.json().catch(() => ({}));
            throw Error(data.message || 'Tệp đã lưu nhưng đề chưa xuất bản.');
          }
        }
        setPaper(null);
        setAudio(null);
        setFileVersion(v => v + 1);
      }
      setRevision(r => r + 1);
      setMessage(method === 'DELETE' ? 'Đã gỡ đề.' : 'Đã lưu đề.');
    } catch (err) {
      setError(err instanceof SyntaxError ? 'Nội dung đề chưa đúng cú pháp JSON.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="grid gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
    <div className="ui-card space-y-2 p-4">
      <button type="button" className="study-action study-action-primary" disabled={busy} onClick={() => select(null)}>Thêm đề</button>
      {items.length === 0 && <p className="text-sm text-slate-600">Chưa có đề do quản trị viên tạo.</p>}
      <ul className="space-y-1">
        {items.map(item => <li key={item.id}><button type="button" disabled={busy} aria-pressed={draft.id === item.id}
          onClick={() => select(item)} className="w-full rounded-md border border-slate-200 px-3 py-2 text-left text-sm hover:bg-rose-50">
          {item.level} · {item.title} <span className="block text-xs text-slate-500">{item.published ? 'Đang hiện' : 'Đang ẩn'}</span>
        </button></li>)}
      </ul>
    </div>
    <form className="ui-card space-y-4 p-4" onSubmit={event => { event.preventDefault(); change('PUT'); }}>
      <fieldset disabled={busy} className="space-y-4">
        <label className="block text-sm font-semibold">Tên đề<input required maxLength={120} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} className="mt-1 block min-h-11 w-full rounded border border-slate-300 px-3" /></label>
        <div className="flex flex-wrap gap-3">
          <label className="text-sm">Cấp độ
            <select className="ml-2 rounded border border-slate-300 p-2" value={draft.level} onChange={e => setDraft({ ...draft, level: e.target.value })}>
              {Object.keys(JLPT_OFFICIAL_SPECS).map(level => <option key={level}>{level}</option>)}
            </select>
          </label>
          <label className="text-sm">Quyền thi
            <select className="ml-2 rounded border border-slate-300 p-2" value={draft.access} onChange={e => setDraft({ ...draft, access: e.target.value })}>
              <option value="free">Miễn phí</option><option value="premium">Gói nâng cấp</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.published} onChange={e => setDraft({ ...draft, published: e.target.checked })} /> Hiển thị</label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="study-action" onClick={() => {
            if (window.confirm('Thay nội dung trong ô soạn bằng mẫu của ' + draft.level + '?')) setContent(JSON.stringify(template(draft.level), null, 2));
          }}>Chèn mẫu cấp độ</button>
          <label className="study-action">Nhập JSON<input type="file" accept=".json,application/json" className="sr-only" onChange={async e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            if (file.size > 750000) { setError('Tệp JSON quá lớn.'); return; }
            try {
              const parsed = JSON.parse(await file.text());
              const sections = Array.isArray(parsed) ? parsed : parsed?.sections;
              if (!Array.isArray(sections)) throw Error();
              setContent(JSON.stringify(sections, null, 2));
            } catch { setError('Tệp phải chứa danh sách mục thi hợp lệ.'); }
          }} /></label>
        </div>
        <label className="block text-sm font-semibold">Các mục thi (JSON)
          <textarea required rows={16} spellCheck={false} value={content} onChange={e => setContent(e.target.value)} className="mt-1 w-full rounded border border-slate-300 p-3 font-mono text-sm" />
        </label>
        <p className="text-sm text-slate-600">Mỗi câu có 4 lựa chọn. Giá trị ans phải khớp với một lựa chọn. Phần nghe dùng audioScript. Với N3–N1, dùng scoreGroup “read” cho câu đọc hiểu.</p>
        <div key={fileVersion} className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Đề PDF (tối đa 8 MB)
            <input type="file" accept=".pdf,application/pdf" className="mt-1 block w-full" onChange={e => setPaper(e.target.files[0] || null)} />
          </label>
          <label className="block text-sm font-semibold">File nghe MP3/WAV (tối đa 24 MB)
            <input type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" className="mt-1 block w-full" onChange={e => setAudio(e.target.files[0] || null)} />
          </label>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="study-action study-action-primary">Lưu đề</button>
          {draft.id && <button type="button" className="study-action" onClick={() => change('DELETE')}>Xóa đề</button>}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
    </form>
  </section>;
}
