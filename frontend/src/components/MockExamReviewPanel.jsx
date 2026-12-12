import React, { useEffect, useRef, useState } from 'react';
import { aiService, speakJapanese } from '../services/api';
import ChoukaiAudioPlayer from './ChoukaiAudioPlayer';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Volume2,
  AlertTriangle,
  Loader2,
  BookOpen,
  ChevronLeft,
  RotateCcw
} from 'lucide-react';

// TRANG XEM ĐÁP ÁN & GIẢI THÍCH — THIẾT KẾ NHƯ TỜ ĐỀ THI THẬT (2 CỘT ĐỒNG BỘ + AI GIẢI THÍCH)
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

function renderJlptText(raw) {
  const text = String(raw || '');
  const parts = text.split(/(【[^】]+】|<u>[^<]*<[/]u>|<b>[^<]*<[/]b>)/g);
  return parts.map(function (part, idx) {
    if (part.startsWith('<b>')) return <strong key={idx}>{part.slice(3, -4)}</strong>;
    if (part.startsWith('<u>') || (part.startsWith('【') && part.endsWith('】'))) {
      return (
        <span
          key={idx}
          className="underline decoration-2 decoration-[#b51f37] underline-offset-4 font-extrabold text-[#14274e] mx-0.5"
        >
          {part.startsWith('<u>') ? part.slice(3, -4) : part.slice(1, -1)}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function buildErrorSummary(exam, answers) {
  let totalQ = 0;
  let totalCorrect = 0;
  let totalWrong = 0;
  let totalSkipped = 0;
  const sectionStats = [];

  exam.sections.forEach(function (sec) {
    let secCorrect = 0;
    let secWrong = 0;
    let secSkipped = 0;
    const mondaiMap = {};

    sec.questions.forEach(function (q) {
      totalQ += 1;
      const picked = answers[q.uid];
      const ok = picked === q.ans;
      const mKey = q.mondai || 'Khác';
      if (!mondaiMap[mKey]) {
        mondaiMap[mKey] = {
          mondai: mKey,
          title: q.mondaiTitle || '',
          total: 0,
          correct: 0,
          wrong: 0,
          skipped: 0
        };
      }
      mondaiMap[mKey].total += 1;

      if (!picked) {
        totalSkipped += 1;
        secSkipped += 1;
        mondaiMap[mKey].skipped += 1;
      } else if (ok) {
        totalCorrect += 1;
        secCorrect += 1;
        mondaiMap[mKey].correct += 1;
      } else {
        totalWrong += 1;
        secWrong += 1;
        mondaiMap[mKey].wrong += 1;
      }
    });

    sectionStats.push({
      id: sec.id,
      name: sec.name,
      jpName: sec.jpName,
      total: sec.questions.length,
      correct: secCorrect,
      wrong: secWrong,
      skipped: secSkipped,
      mondais: Object.values(mondaiMap)
    });
  });

  return {
    totalQ: totalQ,
    totalCorrect: totalCorrect,
    totalWrong: totalWrong,
    totalSkipped: totalSkipped,
    accuracy: totalQ > 0 ? Math.round((totalCorrect / totalQ) * 100) : 0,
    sectionStats: sectionStats
  };
}

export default function MockExamReviewPanel({ exam, answers, result, onBackToCert, onRetake }) {
  const reviewAudio = useRef(null);
  useEffect(() => () => reviewAudio.current?.pause(), []);

  function playReviewAudio(question) {
    reviewAudio.current?.pause();
    if (!question.audioUrl) {
      speakJapanese(question.audioScript, null, 0.94);
      return;
    }
    const audio = new Audio(question.audioUrl);
    reviewAudio.current = audio;
    audio.play().catch(() => {});
  }
  const [activeSecIdx, setActiveSecIdx] = useState(0);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'wrong'

  const [overallAiLoading, setOverallAiLoading] = useState(false);
  const [overallAiText, setOverallAiText] = useState('');
  const [overallAiError, setOverallAiError] = useState('');
  const [qAiMap, setQAiMap] = useState({});

  const summary = buildErrorSummary(exam, answers);
  const activeSection = exam.sections[activeSecIdx] || exam.sections[0];

  const secCorrectCount = activeSection.questions.filter(function (q) { return answers[q.uid] === q.ans; }).length;
  const secWrongCount = activeSection.questions.filter(function (q) { return answers[q.uid] && answers[q.uid] !== q.ans; }).length;
  const secSkippedCount = activeSection.questions.length - secCorrectCount - secWrongCount;

  const filteredQuestions = activeSection.questions.filter(function (q) {
    if (filterMode === 'wrong') return answers[q.uid] !== q.ans;
    return true;
  });

  // Nhóm câu hỏi cho Phiếu kết quả bên phải
  const mondaiGroups = [];
  activeSection.questions.forEach(function (q, idx) {
    let grp = mondaiGroups.find(function (g) { return g.mondai === q.mondai; });
    if (!grp) {
      grp = { mondai: q.mondai, items: [] };
      mondaiGroups.push(grp);
    }
    grp.items.push({ q: q, idx: idx });
  });

  function scrollToReviewQuestion(uid) {
    if (filterMode === 'wrong') {
      const targetQ = activeSection.questions.find(function (item) { return item.uid === uid; });
      if (targetQ && answers[targetQ.uid] === targetQ.ans) {
        setFilterMode('all');
      }
    }
    setTimeout(function () {
      if (typeof document !== 'undefined') {
        const el = document.getElementById('review-q-' + uid);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 30);
  }

  async function handleOverallAiAnalysis() {
    setOverallAiLoading(true);
    setOverallAiError('');
    try {
      const lines = [];
      lines.push('Hãy đóng vai giáo viên luyện thi JLPT và phân tích bài thi thử sau bằng tiếng Việt ngắn gọn, súc tích, rõ ý:');
      lines.push('Kỳ thi: ' + (exam.sessionLabel || ('JLPT ' + exam.level)) + ' (Cấp độ ' + exam.level + ')');
      lines.push('Tổng điểm: ' + result.totalScore + '/' + result.maxTotal + ' (' + (result.passed ? 'Đỗ' : 'Chưa đạt, chuẩn đỗ ' + result.passTotal) + ')');
      lines.push('Tổng số câu: đúng ' + summary.totalCorrect + '/' + summary.totalQ + ' (' + summary.accuracy + '%), sai ' + summary.totalWrong + ', bỏ trống ' + summary.totalSkipped + '.');
      summary.sectionStats.forEach(function (st) {
        lines.push('- ' + st.name + ': đúng ' + st.correct + '/' + st.total);
        st.mondais.forEach(function (m) {
          if (m.wrong + m.skipped > 0) {
            lines.push('  * ' + m.mondai + (m.title ? ' (' + m.title + ')' : '') + ': đúng ' + m.correct + '/' + m.total);
          }
        });
      });
      lines.push('Trả lời gồm 3 phần ngắn: (1) Điểm mạnh và phần mất điểm nhiều nhất; (2) Nguyên nhân thường gặp ở các Mondai bị sai; (3) Kế hoạch ôn tập trọng tâm 7 ngày tới.');

      const res = await aiService.query({ action: 'chat', quotaType: 'analysis', prompt: lines.join('\n') });
      const d = res && res.data && res.data.data;
      const reply = (d && (d.explanation || d.reply || d.answer || d.nuance)) || '';
      if (!reply) throw new Error('Empty AI reply');
      setOverallAiText(reply);
    } catch (err) {
      setOverallAiError('Không thể kết nối trợ lý AI lúc này. Vui lòng thử lại.');
    } finally {
      setOverallAiLoading(false);
    }
  }

  async function handleAskAiForQuestion(q, labelNum) {
    const uid = q.uid;
    const picked = answers[uid];

    setQAiMap(function (prev) {
      const next = Object.assign({}, prev);
      next[uid] = { loading: true, text: '', error: '' };
      return next;
    });

    try {
      const promptLines = [];
      promptLines.push('Hãy giải thích chi tiết câu hỏi JLPT ' + exam.level + ' sau đây bằng tiếng Việt dễ hiểu:');
      promptLines.push('Phần: ' + activeSection.name + ' (' + q.mondai + '), Câu ' + labelNum);
      if (q.passage) promptLines.push('Đoạn văn: ' + q.passage);
      if (q.q) promptLines.push('Câu hỏi: ' + q.q);
      if (q.audioScript) promptLines.push('Script nghe: ' + q.audioScript);
      if (q.opts && q.opts.length > 0) {
        promptLines.push('4 phương án: ' + q.opts.map(function (o, i) { return '(' + (i + 1) + ') ' + o; }).join(' | '));
      }
      promptLines.push('Người học chọn: ' + (picked || 'Chưa chọn'));
      promptLines.push('Đáp án đúng: ' + q.ans);
      promptLines.push('Phân tích ngắn gọn: (1) Nghĩa câu và vì sao đáp án đúng chính xác; (2) Vì sao phương án người học chọn bị sai (nếu sai); (3) Mẹo ghi nhớ nhanh.');

      const res = await aiService.query({ action: 'chat', quotaType: 'analysis', prompt: promptLines.join('\n') });
      const d = res && res.data && res.data.data;
      const reply = (d && (d.explanation || d.reply || d.answer || d.nuance)) || '';
      if (!reply) throw new Error('Empty AI reply');

      setQAiMap(function (prev) {
        const next = Object.assign({}, prev);
        next[uid] = { loading: false, text: reply, error: '' };
        return next;
      });
    } catch (err) {
      setQAiMap(function (prev) {
        const next = Object.assign({}, prev);
        next[uid] = { loading: false, text: '', error: 'Chưa thể kết nối trợ lý AI. Bấm thử lại.' };
        return next;
      });
    }
  }

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-24 page-reveal">
      {/* Thanh điều hướng phía trên cố định — đồng bộ hoàn toàn với phòng thi */}
      <div className="sticky top-2 z-30 rounded-xl border border-stone-300 bg-white/95 backdrop-blur-md shadow-sm px-4 sm:px-5 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBackToCert && (
            <button
              type="button"
              onClick={onBackToCert}
              className="min-h-[34px] px-3 rounded-lg bg-[#faf7f0] hover:bg-stone-100 border border-stone-300 text-[#14274e] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
            >
              <ChevronLeft size={14} />
              <span>Chứng chỉ</span>
            </button>
          )}
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-[#14274e] truncate">
              Đáp án & Giải thích | JLPT {exam.level}{exam.sessionCode ? ' ' + exam.sessionCode : ''}
            </div>
            <div className="text-[11px] font-semibold text-stone-500 truncate">
              Điểm: {result.totalScore}/{result.maxTotal} | Đúng {summary.totalCorrect}/{summary.totalQ} câu ({summary.accuracy}%)
            </div>
          </div>
        </div>

        {/* Chuyển phần thi 1 - 2 - 3 */}
        <div className="inline-flex items-center gap-1 bg-stone-100 p-1 rounded-lg">
          {exam.sections.map(function (sec, idx) {
            const active = idx === activeSecIdx;
            const shortName = sec.id === 'listening' || sec.id === 'listen'
              ? 'Nghe hiểu'
              : sec.id === 'vocab'
              ? 'Từ vựng'
              : 'Ngữ pháp & Đọc';
            return (
              <button
                key={sec.id}
                type="button"
                onClick={function () { setActiveSecIdx(idx); }}
                className={
                  'px-2.5 py-1.5 rounded-md text-xs font-extrabold transition-colors cursor-pointer ' +
                  (active ? 'bg-[#14274e] text-white' : 'text-stone-600 hover:text-[#14274e]')
                }
              >
                P{idx + 1}: {shortName}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={function () { setFilterMode(filterMode === 'all' ? 'wrong' : 'all'); }}
            className={
              'min-h-[34px] px-3 rounded-lg text-xs font-extrabold border cursor-pointer transition-colors ' +
              (filterMode === 'wrong'
                ? 'bg-rose-50 border-rose-400 text-rose-700'
                : 'bg-white border-stone-300 text-stone-700 hover:border-[#14274e]')
            }
          >
            {filterMode === 'wrong' ? 'Đang lọc: Câu sai' : 'Chỉ xem câu sai'}
          </button>

          {onRetake && (
            <button
              type="button"
              onClick={onRetake}
              className="min-h-[34px] px-3 rounded-lg bg-[#14274e] hover:bg-[#1e3a6e] text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RotateCcw size={13} />
              <span>Thi lại</span>
            </button>
          )}
        </div>
      </div>

      {/* Nhận xét toàn bài bằng AI (hiện gọn ngay phía trên tờ đề khi người dùng bấm) */}
      {overallAiError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <AlertTriangle size={15} className="shrink-0" />
          <span>{overallAiError}</span>
        </div>
      )}

      {overallAiText && (
        <div className="rounded-xl bg-[#faf7f0] border border-stone-300 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-extrabold text-[#14274e] inline-flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#b51f37]" />
              <span>Phân tích tổng quan & Lộ trình ôn tập từ AI</span>
            </span>
            <button
              type="button"
              onClick={function () { setOverallAiText(''); }}
              className="text-[11px] font-bold text-stone-500 hover:text-slate-800 cursor-pointer"
            >
              Đóng
            </button>
          </div>
          <div className="text-xs sm:text-[13px] text-slate-800 leading-relaxed whitespace-pre-line">
            {overallAiText}
          </div>
        </div>
      )}

      {/* BỐ CỤC 2 CỘT CHUẨN ĐỀ THI: TỜ ĐỀ & ĐÁP ÁN TRÁI (8 CỘT) + PHIẾU CHẤM ĐIỂM PHẢI (4 CỘT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* CỘT TRÁI: TỜ ĐỀ GIẤY ẢO ĐẦY ĐỦ CÂU HỎI, ĐÁP ÁN XANH/ĐỎ, GIẢI THÍCH & NÚT AI */}
        <div className="lg:col-span-8 space-y-3.5">
          {activeSection.audioUrl && (
            <div className="sticky top-20 z-20">
              <ChoukaiAudioPlayer
                src={activeSection.audioUrl}
                title={'Nghe lại băng thi ' + (exam.sessionCode || exam.level)}
              />
            </div>
          )}

          <div className="rounded-xl bg-[#fffefb] border border-stone-300 shadow-xs overflow-hidden">
            {/* Đầu tờ đề giải thích */}
            <div className="px-5 sm:px-7 py-4 border-b-2 border-[#14274e] bg-[#faf7f0] flex items-center justify-between gap-2 flex-wrap">
              <div>
                <span className="text-[11px] font-extrabold text-[#14274e] uppercase tracking-widest block">
                  HYPER JAPANESE TEST | 解答・解説 | JLPT {exam.level}
                </span>
                <h2 className="font-jp text-lg sm:text-xl font-black text-slate-900 mt-0.5 mb-0">
                  {activeSection.jpName}
                </h2>
                <p className="text-xs font-semibold text-stone-600 mt-0.5 mb-0">
                  {activeSection.name} | Đúng {secCorrectCount}/{activeSection.questions.length} câu
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-extrabold text-[#14274e]">
                {exam.sessionCode || 'Đề chính thức'}
              </div>
            </div>

            {filteredQuestions.length === 0 ? (
              <div className="px-6 py-12 text-center text-xs font-bold text-stone-500">
                Bạn không có câu sai nào trong phần này.
              </div>
            ) : (
              <div className="divide-y divide-stone-200/90">
                {filteredQuestions.map(function (q, idx) {
                  const prevQ = idx > 0 ? filteredQuestions[idx - 1] : null;
                  const showMondaiBanner = !prevQ || prevQ.mondai !== q.mondai;
                  const picked = answers[q.uid];
                  const isRight = picked === q.ans;
                  const labelNum = q.displayNum || q.num || (idx + 1);
                  const aiState = qAiMap[q.uid];

                  return (
                    <div key={q.uid} id={'review-q-' + q.uid} className="px-5 sm:px-7 py-5 space-y-3.5 scroll-mt-24">
                      {showMondaiBanner && (
                        <div className="p-3 rounded-xl bg-[#faf7f0] border border-stone-300/90 mb-2">
                          <div className="font-jp text-sm font-black text-[#14274e]">{q.mondai}</div>
                          {q.mondaiTitle && (
                            <div className="text-xs text-stone-600 font-medium mt-0.5">{q.mondaiTitle}</div>
                          )}
                        </div>
                      )}

                      {q.passage && (
                        <div className="p-4 sm:p-5 rounded-xl bg-[#faf6ec] border border-stone-200 space-y-2">
                          {q.passageTitle && (
                            <div className="font-jp text-xs font-extrabold text-[#14274e] flex items-center gap-1.5">
                              <BookOpen size={13} />
                              <span>{q.passageTitle}</span>
                            </div>
                          )}
                          <p className="font-jp text-sm sm:text-[15px] text-slate-800 leading-8 whitespace-pre-line mb-0">
                            {q.passage}
                          </p>
                        </div>
                      )}

                      {q.audioScript && (
                        <div className="p-3 rounded-xl bg-[#faf7f0] border border-stone-300 flex items-start justify-between gap-3">
                          <p className="font-jp text-xs sm:text-sm text-slate-800 mb-0 leading-relaxed whitespace-pre-line">
                            <strong className="text-[#14274e]">Script nghe:</strong> {q.audioScript}
                          </p>
                          <button
                            type="button"
                            onClick={function () { playReviewAudio(q); }}
                            className="w-8 h-8 rounded-lg bg-white border border-stone-300 text-[#14274e] hover:bg-stone-100 flex items-center justify-center cursor-pointer shrink-0"
                            aria-label="Nghe lại câu này"
                            title="Nghe lại"
                          >
                            <Volume2 size={15} />
                          </button>
                        </div>
                      )}

                      {/* Số câu + Nội dung câu hỏi + Trạng thái Đúng/Sai */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <span
                            className={
                              'min-w-[32px] h-7 px-2 rounded-lg font-mono text-xs font-black flex items-center justify-center shrink-0 mt-0.5 border ' +
                              (isRight
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-rose-600 border-rose-600 text-white')
                            }
                          >
                            {String(labelNum).padStart(2, '0')}
                          </span>
                          <div className="font-jp text-[15px] sm:text-base font-bold text-slate-900 leading-relaxed whitespace-pre-line flex-1">
                            {renderJlptText(q.q)}
                          </div>
                        </div>

                        <span
                          className={
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 border ' +
                            (isRight
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                              : 'bg-rose-50 border-rose-300 text-rose-700')
                          }
                        >
                          {isRight ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                          <span>{isRight ? 'Đúng' : picked ? 'Sai' : 'Bỏ trống'}</span>
                        </span>
                      </div>

                      {/* Tranh minh họa riêng của câu nghe (nếu có) */}
                      {q.image && (
                        <div className="pl-0 sm:pl-11">
                          <div className="rounded-xl border border-stone-200 bg-white p-2.5 overflow-hidden max-w-2xl">
                            <img
                              src={q.image}
                              alt={q.mondai + ' - Câu ' + labelNum}
                              loading="lazy"
                              className="w-full h-auto block"
                            />
                          </div>
                        </div>
                      )}

                      {/* 4 phương án trả lời: Đúng màu xanh lá, Sai người dùng chọn màu đỏ */}
                      {q.opts && q.opts.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-0 sm:pl-11">
                          {q.opts.map(function (opt, oIdx) {
                            const isCorrectOpt = opt === q.ans;
                            const isWrongPicked = opt === picked && !isCorrectOpt;

                            let boxStyle = 'bg-white border-stone-200 text-slate-700';
                            let numStyle = 'bg-white border-stone-300 text-stone-500';
                            if (isCorrectOpt) {
                              boxStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-1 ring-emerald-300/70';
                              numStyle = 'bg-emerald-600 border-emerald-600 text-white';
                            } else if (isWrongPicked) {
                              boxStyle = 'bg-rose-50 border-rose-500 text-rose-950 ring-1 ring-rose-300/70';
                              numStyle = 'bg-rose-600 border-rose-600 text-white';
                            }

                            return (
                              <div
                                key={oIdx}
                                className={'min-h-[44px] px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 ' + boxStyle}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className={'w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 border ' + numStyle}>
                                    {oIdx + 1}
                                  </span>
                                  <span className="font-jp text-sm font-semibold leading-snug">{opt}</span>
                                </div>
                                {isCorrectOpt && (
                                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded shrink-0">
                                    Đáp án đúng
                                  </span>
                                )}
                                {isWrongPicked && (
                                  <span className="text-[10px] font-extrabold text-rose-700 bg-rose-100/90 px-2 py-0.5 rounded shrink-0">
                                    Bạn chọn
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Khung Giải thích ngay dưới câu hỏi + Nút Giải thích thêm bằng AI */}
                      <div className="pl-0 sm:pl-11 space-y-2.5">
                        <div className="p-3 rounded-xl bg-[#faf7f0] border border-stone-200 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="text-xs text-slate-700 leading-relaxed flex-1">
                            <strong className="text-[#14274e]">Giải thích:</strong>{' '}
                            {q.ex || ('Đáp án đúng là "' + q.ans + '".')}
                          </div>
                          <button
                            type="button"
                            disabled={aiState && aiState.loading}
                            onClick={function () { handleAskAiForQuestion(q, labelNum); }}
                            className="min-h-[34px] px-3 rounded-lg bg-white hover:bg-[#14274e] hover:text-white border border-[#14274e]/40 text-[#14274e] disabled:opacity-60 text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                          >
                            {aiState && aiState.loading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                            <span>{aiState && aiState.loading ? 'Đang phân tích...' : 'Giải thích thêm bằng AI'}</span>
                          </button>
                        </div>

                        {aiState && aiState.error && (
                          <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                            {aiState.error}
                          </div>
                        )}

                        {aiState && aiState.text && (
                          <div className="p-3.5 rounded-xl bg-white border border-stone-300 text-xs sm:text-[13px] text-slate-800 leading-relaxed whitespace-pre-line space-y-1.5">
                            <div className="font-extrabold text-[#14274e] inline-flex items-center gap-1.5 text-xs">
                              <Sparkles size={12} className="text-[#b51f37]" />
                              <span>Giải thích chi tiết từ AI</span>
                            </div>
                            <div>{aiState.text}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="px-5 sm:px-7 py-3.5 bg-[#faf7f0] border-t border-stone-200 flex items-center justify-between text-[11px] font-bold text-stone-500">
              <span>© HYPER JAPANESE TEST | 解答・解説</span>
              <span>{exam.level} {exam.sessionCode || ''}</span>
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: PHIẾU CHẤM ĐÁP ÁN CỐ ĐỊNH (ĐỒNG BỘ VỚI PHIẾU LÀM BÀI) */}
        <aside className="order-first min-w-0 lg:sticky lg:top-20 lg:order-none lg:col-span-4">
          <div className="rounded-xl bg-white border border-stone-300 p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between pb-2.5 border-b border-stone-200">
              <div>
                <span className="font-jp text-[10px] font-black text-[#b51f37] tracking-widest block">
                  解答結果
                </span>
                <h3 className="text-sm font-extrabold text-[#14274e] mb-0">
                  Bảng chấm Phần {activeSecIdx + 1}
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-xs font-mono font-extrabold text-emerald-700">
                {secCorrectCount}/{activeSection.questions.length}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-bold">
              <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700">
                Đúng: {secCorrectCount}
              </div>
              <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                Sai: {secWrongCount}
              </div>
              <div className="p-2 rounded-lg bg-stone-50 border border-stone-200 text-stone-600">
                Trống: {secSkippedCount}
              </div>
            </div>

            <div className="space-y-3 max-h-36 overflow-y-auto overscroll-contain pr-1 lg:max-h-[48vh]">
              {mondaiGroups.map(function (grp) {
                return (
                  <div key={grp.mondai} className="space-y-1.5">
                    <div className="px-2 py-1 rounded bg-[#faf7f0] border border-stone-200/90 font-jp text-[11px] font-black text-[#14274e]">
                      {grp.mondai}
                    </div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {grp.items.map(function (it) {
                        const q = it.q;
                        const picked = answers[q.uid];
                        const ok = picked === q.ans;
                        const labelNum = q.displayNum || (it.idx + 1);
                        return (
                          <button
                            key={q.uid}
                            type="button"
                            onClick={function () { scrollToReviewQuestion(q.uid); }}
                            className={
                              'h-9 rounded-lg font-mono text-xs font-bold border transition-all cursor-pointer flex items-center justify-center ' +
                              (ok
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : picked
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'bg-stone-100 border-stone-300 text-stone-500')
                            }
                          >
                            {String(labelNum).padStart(2, '0')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-stone-200">
              <button
                type="button"
                disabled={overallAiLoading}
                onClick={handleOverallAiAnalysis}
                className="w-full min-h-[40px] rounded-xl bg-[#14274e] hover:bg-[#1e3a6e] disabled:opacity-60 text-white font-extrabold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {overallAiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                <span>{overallAiLoading ? 'Đang phân tích bài thi...' : 'AI phân tích lỗi sai toàn bài'}</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
