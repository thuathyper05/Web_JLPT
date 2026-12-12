import React, { useId, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, Layers, Search, X } from 'lucide-react';

const formatNumber = number => String(number).padStart(2, '0');
const searchable = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
const arrowStyle = 'grid min-h-11 w-10 shrink-0 place-items-center text-slate-600 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500 focus-visible:-outline-offset-2';

export default function LessonPicker({ level, lessons, selected, onSelect, allowAll = true, allLabel = 'Tất cả bài học', onClear }) {
  const dialog = useRef(null);
  const trigger = useRef(null);
  const titleId = useId();
  const multiple = Array.isArray(selected);
  const isSelected = value => multiple ? selected.includes(value) : selected === value;
  const [query, setQuery] = useState('');
  const index = lessons.findIndex(lesson => lesson.lesson_number === selected);
  const current = lessons[index];
  const previous = lessons[index - 1];
  const next = index >= 0 ? lessons[index + 1] : undefined;
  const q = searchable(query.trim());
  const numberQuery = /^(?:bai\s*)?(\d+)$/.exec(q);
  const results = lessons.filter(lesson => numberQuery
    ? lesson.lesson_number === Number(numberQuery[1])
    : searchable(lesson.title).includes(q));
  const number = multiple ? (selected.length ? `${selected.length} bài đã chọn` : 'Chọn các bài muốn ôn')
    : selected === 'all' ? allLabel : selected ? `Bài ${formatNumber(selected)}` : 'Chọn bài';

  function choose(value) {
    onSelect(value);
    if (!multiple) dialog.current.close();
  }

  return (
    <>
      <nav aria-label={multiple ? 'Chọn nhiều bài học' : 'Chuyển bài học'} className="flex min-w-0 items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white">
        {!multiple && <button type="button" className={arrowStyle} aria-label="Bài trước" disabled={!previous}
          onClick={() => onSelect(previous.lesson_number)}>
          <ChevronLeft size={19} aria-hidden="true" />
        </button>}
        <button type="button" ref={trigger} aria-haspopup="dialog"
          onClick={() => { setQuery(''); dialog.current.showModal(); }}
          className={'flex min-h-11 min-w-0 flex-1 items-center gap-2 bg-slate-50 px-2.5 text-left hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-500 focus-visible:-outline-offset-2 ' + (multiple ? '' : 'border-x border-slate-200')}>
          <span className="shrink-0 text-xs font-bold text-rose-800">{number}</span>
          {current?.title && <span className="min-w-0 flex-1 truncate text-xs text-slate-600">{current.title}</span>}
          <ChevronDown size={16} className="shrink-0 text-rose-700" aria-hidden="true" />
        </button>
        {!multiple && <button type="button" className={arrowStyle} aria-label="Bài sau" disabled={!next}
          onClick={() => onSelect(next.lesson_number)}>
          <ChevronRight size={19} aria-hidden="true" />
        </button>}
      </nav>

      <dialog ref={dialog} aria-labelledby={titleId}
        onClose={() => trigger.current?.focus()}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/45 open:flex open:flex-col sm:inset-0 sm:m-auto sm:max-h-[80dvh] sm:w-[min(92vw,44rem)] sm:rounded-3xl">
        <header className="shrink-0 border-b border-slate-100 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id={titleId} className="text-lg font-bold">{multiple ? 'Chọn bài ôn tập' : 'Chọn bài học'}</h2>
              <p className="text-xs text-slate-600">JLPT {level} · {lessons.length} bài</p>
            </div>
            <button type="button" autoFocus aria-label="Đóng bộ chọn bài" onClick={() => dialog.current.close()}
              className="grid size-11 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <label className="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-rose-400">
            <Search size={17} className="shrink-0 text-slate-500" aria-hidden="true" />
            <input type="search" value={query} onChange={event => setQuery(event.target.value)}
              aria-label="Tìm theo số hoặc tên bài" placeholder="Tìm theo số hoặc tên bài"
              className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm" />
          </label>
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5">
          {!q && !multiple && allowAll && (
            <button type="button" aria-pressed={isSelected('all')} onClick={() => choose('all')}
              className="mb-2 flex min-h-11 w-full items-center gap-2 rounded-lg border border-slate-200 px-3 text-left text-sm font-bold hover:bg-rose-50 aria-pressed:border-rose-400 aria-pressed:bg-rose-50 aria-pressed:text-rose-800">
              <Layers size={16} className="text-rose-700" aria-hidden="true" /> {allLabel}
            </button>
          )}
          {results.length ? (
            <ul className="grid gap-2 sm:grid-cols-2">
              {results.map(lesson => (
                <li key={lesson.lesson_number} className="min-w-0">
                  <button type="button" aria-pressed={isSelected(lesson.lesson_number)} onClick={() => choose(lesson.lesson_number)}
                    className="flex h-full min-h-12 w-full items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-2 text-left hover:border-rose-300 hover:bg-rose-50 aria-pressed:border-rose-400 aria-pressed:bg-rose-50">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-rose-100 text-xs font-extrabold text-rose-800">{formatNumber(lesson.lesson_number)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold leading-snug">{lesson.title}</span>
                      {lesson.vocab_count != null && <span className="block text-xs text-slate-600">{lesson.vocab_count} từ</span>}
                    </span>
                    {isSelected(lesson.lesson_number) && <Check size={15} className="shrink-0 text-rose-700" aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="py-5 text-center text-sm text-slate-600">{q ? 'Không tìm thấy bài phù hợp.' : 'Chưa có danh sách bài học.'}</p>}
        </div>
        {multiple && <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button type="button" disabled={!selected.length} onClick={onClear} className="min-h-11 px-2 text-sm font-semibold text-slate-700 disabled:opacity-40">Bỏ chọn tất cả</button>
          <button type="button" onClick={() => dialog.current.close()} className="min-h-11 rounded-lg bg-rose-700 px-4 text-sm font-bold text-white">Xong · {selected.length} bài</button>
        </footer>}
      </dialog>
    </>
  );
}
