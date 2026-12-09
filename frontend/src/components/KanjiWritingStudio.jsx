import React, { useState, useEffect, useMemo } from 'react';
import { speakJapanese } from '../services/api';
import { sounds } from '../services/sounds';
import KanjiStrokeCanvas from './KanjiStrokeCanvas.jsx';
import { getKanjiMnemonicInfo } from '../data/kanjiTopics.js';
import {
  Eye,
  PenTool,
  Brain,
  ClipboardCheck,
  Volume2,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  Trophy,
  Flame
} from 'lucide-react';

// Phòng Tập Viết Chữ Hán tuần tự từ đầu: gọn gàng, hiện đại, bấm Tiếp tục sang chữ kế tiếp
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

const STORAGE_KEY = 'jlpt_kanji_writing_log_v1';

const STEPS = [
  { id: 'see', label: '1. Xem mẫu', icon: Eye },
  { id: 'trace', label: '2. Tô nét', icon: PenTool },
  { id: 'recall', label: '3. Tự nhớ', icon: Brain },
  { id: 'rate', label: '4. Tự chấm', icon: ClipboardCheck }
];

function readLog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function todayKey() {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

export default function KanjiWritingStudio({ kanjiList, onMasterWord }) {
  const fullList = Array.isArray(kanjiList) ? kanjiList : [];
  const [log, setLog] = useState({});
  const [mode, setMode] = useState('sequence'); // 'sequence' (từ đầu) | 'weak' (chữ hay quên)
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState('see');
  const [revealed, setRevealed] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0);
  const [sessionDone, setSessionDone] = useState(0);

  useEffect(function () {
    setLog(readLog());
  }, []);

  const list = useMemo(function () {
    if (mode === 'weak') {
      return fullList.filter(function (k) {
        const e = log[k.kanji];
        return e && e.lastResult !== 'good';
      });
    }
    return fullList;
  }, [fullList, mode, log]);

  const safeIndex = list.length > 0 ? Math.min(index, list.length - 1) : 0;
  const item = list[safeIndex] || null;

  const weakCount = fullList.filter(function (k) {
    const e = log[k.kanji];
    return e && e.lastResult !== 'good';
  }).length;

  const goodCount = fullList.filter(function (k) {
    const e = log[k.kanji];
    return e && e.lastResult === 'good';
  }).length;

  const todayCount = Object.keys(log).filter(function (key) {
    return log[key] && log[key].lastDay === todayKey();
  }).length;

  function goToWord(nextIdx) {
    setIndex(nextIdx);
    setStep('see');
    setRevealed(false);
    setCanvasKey(function (v) { return v + 1; });
    sounds.playFlip();
  }

  function handleContinueWord() {
    if (list.length === 0) return;
    if (safeIndex < list.length - 1) {
      goToWord(safeIndex + 1);
    } else {
      goToWord(0);
    }
  }

  function handlePrevWord() {
    if (list.length === 0) return;
    if (safeIndex > 0) {
      goToWord(safeIndex - 1);
    } else {
      goToWord(list.length - 1);
    }
  }

  function changeStep(id) {
    setStep(id);
    setRevealed(false);
    setCanvasKey(function (v) { return v + 1; });
    sounds.playFlip();
  }

  function saveResult(result) {
    if (!item) return;
    const next = Object.assign({}, log);
    const prev = next[item.kanji] || { good: 0, fail: 0 };
    next[item.kanji] = {
      good: prev.good + (result === 'good' ? 1 : 0),
      fail: prev.fail + (result === 'bad' ? 1 : 0),
      lastResult: result,
      lastDay: todayKey()
    };
    setLog(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {}
    setSessionDone(function (v) { return v + 1; });

    if (result === 'good') {
      sounds.playCorrect();
      if (typeof onMasterWord === 'function') onMasterWord(item, 'mastered');
    } else {
      sounds.playWrong();
      if (typeof onMasterWord === 'function' && result === 'bad') onMasterWord(item, 'needs_review');
    }

    handleContinueWord();
  }

  if (fullList.length === 0) {
    return (
      <div className="ui-card p-10 text-center">
        <p className="text-sm text-slate-500">Chưa có dữ liệu chữ Hán để luyện viết.</p>
      </div>
    );
  }

  const info = item ? getKanjiMnemonicInfo(item.kanji, item.han_viet, item.meaning) : null;
  const strokeCount = item ? (item.stroke_count || item.stroke || 1) : 1;
  const stepIndex = STEPS.findIndex(function (s) { return s.id === step; });
  const progressPercent = list.length > 0 ? Math.round(((safeIndex + 1) / list.length) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Thanh tiến độ & điều khiển gọn gàng */}
      <div className="ui-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-xs font-black text-slate-900">
              Bài viết {list.length > 0 ? safeIndex + 1 : 0} / {list.length}
            </span>
            <span className="text-xs font-bold text-pink-700 bg-pink-50 border border-pink-100 px-2.5 py-0.5 inline-flex items-center gap-1">
              <Flame size={12} />
              <span>Hôm nay: {todayCount} chữ</span>
            </span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5">
              Nhớ tốt: {goodCount}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={function () {
                sounds.playFlip();
                setMode('sequence');
                setIndex(0);
                setStep('see');
              }}
              className={'min-h-[36px] px-3 text-xs font-bold border transition-colors cursor-pointer ' + (mode === 'sequence' ? 'bg-pink-600 text-white border-pink-600' : 'bg-white text-slate-600 border-slate-200 hover:border-pink-300')}
            >
              Viết từ đầu
            </button>
            <button
              type="button"
              onClick={function () {
                sounds.playFlip();
                setMode('weak');
                setIndex(0);
                setStep('see');
              }}
              className={'min-h-[36px] px-3 text-xs font-bold border transition-colors cursor-pointer ' + (mode === 'weak' ? 'bg-amber-600 text-white border-amber-600' : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300')}
            >
              Chữ hay quên ({weakCount})
            </button>
          </div>
        </div>

        <div className="w-full h-1.5 bg-pink-100/70 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-pink-600 to-rose-500 transition-all duration-300"
            style={{ width: progressPercent + '%' }}
          />
        </div>
      </div>

      {!item ? (
        <div className="ui-card p-10 text-center space-y-3">
          <Trophy size={32} className="mx-auto text-amber-500" />
          <p className="text-sm font-bold text-slate-700">Bạn không còn chữ nào trong danh sách hay quên.</p>
          <button
            type="button"
            onClick={function () { setMode('sequence'); setIndex(0); }}
            className="min-h-[42px] px-5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-black cursor-pointer"
          >
            Quay về viết từ đầu
          </button>
        </div>
      ) : (
        <div className="ui-card p-5 sm:p-6 space-y-5">
          {/* 4 bước học viết gọn đẹp */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STEPS.map(function (s, i) {
              const Icon = s.icon;
              const active = s.id === step;
              const passed = i < stepIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={function () { changeStep(s.id); }}
                  className={
                    'min-h-[44px] px-3 border flex items-center justify-center gap-1.5 text-xs font-extrabold transition-all cursor-pointer ' +
                    (active
                      ? 'bg-pink-600 border-pink-600 text-white shadow-sm'
                      : passed
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-pink-50')
                  }
                >
                  <Icon size={14} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Cột trái (7/12): Bảng thực hành viết */}
            <div className="lg:col-span-7 space-y-4">
              {step === 'see' && (
                <div className="bg-pink-50/40 border border-pink-100 p-6 sm:p-8 text-center space-y-3">
                  <div className="text-8xl sm:text-9xl font-black font-jp text-slate-900 leading-none select-none">
                    {item.kanji}
                  </div>
                  <div className="text-base font-black text-amber-700">
                    {item.han_viet} <span className="text-sm font-bold text-slate-600">— {item.meaning}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {strokeCount} nét | Quan sát mặt chữ và đọc to trước khi chuyển sang bước tô nét.
                  </p>
                  <button
                    type="button"
                    onClick={function () { speakJapanese(item.kanji); }}
                    className="min-h-[40px] px-4 bg-white border border-pink-200 hover:bg-pink-50 text-pink-700 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 size={14} />
                    <span>Nghe phát âm</span>
                  </button>
                </div>
              )}

              {step === 'trace' && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-slate-600">
                    Tô theo nét mờ (trên xuống dưới, trái sang phải). Lặp lại 2 đến 3 lần để tay quen nét.
                  </div>
                  <KanjiStrokeCanvas key={'t' + canvasKey} kanjiChar={item.kanji} strokeCount={strokeCount} strokeTip={info ? info.strokeOrderTip : ''} />
                </div>
              )}

              {step === 'recall' && (
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-slate-600">
                    Viết lại từ trí nhớ cho nghĩa <strong className="text-pink-700">{item.meaning}</strong> (âm Hán Việt: <strong className="text-amber-700">{item.han_viet}</strong>).
                  </div>
                  <KanjiStrokeCanvas key={'r' + canvasKey} kanjiChar="" strokeCount={strokeCount} strokeTip="" />
                  {revealed ? (
                    <div className="bg-emerald-50 border border-emerald-200 p-3 text-center">
                      <span className="block text-[11px] font-bold text-emerald-700">Chữ mẫu đối chiếu</span>
                      <span className="text-6xl font-black font-jp text-slate-900">{item.kanji}</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={function () { setRevealed(true); sounds.playFlip(); }}
                      className="w-full min-h-[42px] bg-amber-500 hover:bg-amber-600 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye size={14} />
                      <span>Hiện chữ mẫu đối chiếu</span>
                    </button>
                  )}
                </div>
              )}

              {step === 'rate' && (
                <div className="space-y-2.5 bg-slate-50/70 border border-slate-200 p-5">
                  <p className="text-xs font-bold text-slate-700 mb-3">
                    Đánh giá mức độ nhớ nét chữ <strong className="font-jp text-base text-pink-700">{item.kanji}</strong> để tự động chuyển sang chữ tiếp theo:
                  </p>
                  <button
                    type="button"
                    onClick={function () { saveResult('good'); }}
                    className="w-full min-h-[46px] bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 size={16} />
                    <span>Nhớ chắc, viết đúng nét — Tiếp tục chữ sau</span>
                  </button>
                  <button
                    type="button"
                    onClick={function () { saveResult('ok'); }}
                    className="w-full min-h-[46px] bg-sky-600 hover:bg-sky-700 text-white font-black text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Brain size={16} />
                    <span>Còn hơi ngập ngừng — Lưu nhắc ôn và Tiếp tục</span>
                  </button>
                  <button
                    type="button"
                    onClick={function () { saveResult('bad'); }}
                    className="w-full min-h-[46px] bg-amber-500 hover:bg-amber-600 text-white font-black text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw size={16} />
                    <span>Chưa nhớ rõ — Thêm vào Chữ hay quên và Tiếp tục</span>
                  </button>
                </div>
              )}

              {/* Thanh điều hướng bước & chuyển chữ Tiếp tục */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-pink-100">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrevWord}
                    className="min-h-[42px] px-3.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft size={14} />
                    <span>Chữ trước</span>
                  </button>
                  {stepIndex > 0 && (
                    <button
                      type="button"
                      onClick={function () { changeStep(STEPS[stepIndex - 1].id); }}
                      className="min-h-[42px] px-3.5 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Bước trước
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {stepIndex < STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={function () { changeStep(STEPS[stepIndex + 1].id); }}
                      className="min-h-[42px] px-5 bg-pink-600 hover:bg-pink-700 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Bước tiếp theo</span>
                      <ChevronRight size={14} />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={handleContinueWord}
                    className="min-h-[42px] px-5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Tiếp tục chữ sau</span>
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Cột phải (5/12): Thẻ kiến thức chiết tự & mẹo nhớ */}
            <div className="lg:col-span-5 space-y-3">
              <div className="p-4 bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-extrabold text-amber-700 uppercase">{item.han_viet || 'HÁN TỰ'}</span>
                    <h3 className="text-base font-black text-slate-900 leading-tight">{item.meaning}</h3>
                  </div>
                  <span className="text-xs font-extrabold text-pink-700 bg-pink-50 border border-pink-100 px-2.5 py-1">
                    {strokeCount} nét
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-center">
                  <div className="bg-white border border-slate-200 p-2">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">Âm On</span>
                    <span className="font-jp font-black text-pink-700 text-sm">{item.onyomi || '-'}</span>
                  </div>
                  <div className="bg-white border border-slate-200 p-2">
                    <span className="block text-[10px] font-bold uppercase text-slate-400">Âm Kun</span>
                    <span className="font-jp font-black text-emerald-700 text-sm">{item.kunyomi || '-'}</span>
                  </div>
                </div>
              </div>

              {info && info.radicals && info.radicals.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-extrabold text-slate-700 inline-flex items-center gap-1.5">
                    <BookOpen size={14} className="text-pink-600" />
                    <span>Bộ thủ cấu tạo</span>
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {info.radicals.map(function (rad, i) {
                      return (
                        <div key={i} className="p-2.5 bg-white border border-slate-200 flex items-center gap-2">
                          <span className="text-xl font-black font-jp text-pink-600">{rad.char}</span>
                          <div className="min-w-0">
                            <strong className="block text-[11px] text-slate-800 truncate">{rad.name}</strong>
                            <span className="block text-[10px] text-slate-500 truncate">{rad.meaning}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {info && info.mnemonic && (
                <div className="bg-amber-50 border border-amber-200 p-3.5 space-y-1">
                  <span className="text-xs font-black text-amber-800 inline-flex items-center gap-1">
                    <Sparkles size={13} />
                    <span>Mẹo nhớ mặt chữ</span>
                  </span>
                  <p className="text-xs text-amber-900 leading-relaxed mb-0">{info.mnemonic}</p>
                </div>
              )}

              {info && info.strokeOrderTip && (
                <div className="bg-sky-50 border border-sky-200 p-3.5">
                  <span className="text-xs font-black text-sky-800 block mb-0.5">Quy tắc thứ tự nét</span>
                  <p className="text-xs text-sky-900 leading-relaxed mb-0">{info.strokeOrderTip}</p>
                </div>
              )}

              <div className="text-[11px] font-bold text-slate-400 text-right">
                Đã hoàn thành phiên này: {sessionDone} chữ
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
