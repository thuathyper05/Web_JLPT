import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { speakJapanese, stopSpeaking } from '../services/api';
import { sounds } from '../services/sounds';
import JlptListeningArtwork from '../components/JlptListeningArtwork';
import HyperJlptCertificate from '../components/HyperJlptCertificate';
import MockExamReviewPanel from '../components/MockExamReviewPanel';
import ChoukaiAudioPlayer from '../components/ChoukaiAudioPlayer';
import {
  JLPT_OFFICIAL_SPECS,
  calculateOfficialJlptScore
} from '../data/jlptPastExams';
import { importedExamsForLevel, loadImportedExam } from '../data/importedJlptExams';
import { canAccessJlptExam, subscribePlanChanges } from '../services/subscription';
import { billingService } from '../services/api';
import {
  Award,
  Clock,
  CheckCircle2,
  XCircle,
  Volume2,
  Play,
  RotateCcw,
  BookOpen,
  Headphones,
  FileText,
  Printer,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  X,
  Coffee,
  Lock
} from 'lucide-react';

// TRANG THI THỬ JLPT — THIẾT KẾ MỚI TỐI GIẢN SÁNG CAO CẤP (CHUẨN THI THẬT TỪNG PHẦN)
// Không dùng màu tối, không dùng banner dài dòng kiểu AI, responsive gọn đẹp mọi thiết bị
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const HISTORY_KEY = 'jlpt_mock_history_v1';

function loadMockHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function saveMockHistory(level, sessionId, score, passed) {
  try {
    const map = loadMockHistory();
    const key = level + '_' + sessionId;
    const prev = map[key];
    if (!prev || score >= prev.score) {
      map[key] = { score: score, passed: passed, date: new Date().toLocaleDateString('vi-VN') };
      localStorage.setItem(HISTORY_KEY, JSON.stringify(map));
    }
  } catch (e) {}
}

function formatClock(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

function playJlptChime(onDone) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { if (onDone) onDone(); return; }
    const ctx = new AC();
    const now = ctx.currentTime;
    [659.25, 880].forEach(function (freq, idx) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.08, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.28);
    });
    setTimeout(function () {
      try { ctx.close(); } catch (e) {}
      if (onDone) onDone();
    }, 400);
  } catch (e) {
    if (onDone) onDone();
  }
}

function renderJlptText(raw) {
  const text = String(raw || '');
  const parts = text.split(/(【[^】]+】|<u>[^<]*<[/]u>|<b>[^<]*<[/]b>)/g);
  return parts.map(function (part, idx) {
    if (part.startsWith('<b>')) return <strong key={idx}>{part.slice(3, -4)}</strong>;
    if (part.startsWith('<u>') || (part.startsWith('【') && part.endsWith('】'))) {
      return (
        <span
          key={idx}
          className="underline decoration-2 decoration-pink-600 underline-offset-4 font-extrabold text-pink-900 mx-0.5"
        >
          {part.startsWith('<u>') ? part.slice(3, -4) : part.slice(1, -1)}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function examHeaders() {
  const token = localStorage.getItem('nihongo_token');
  return token ? { Authorization: 'Bearer ' + token } : {};
}

export default function MockExamPage() {
  const { currentLevel, user, setActiveTab } = useApp();
  const [examAudioUrl, setExamAudioUrl] = useState('');
  useEffect(() => () => { if (examAudioUrl) URL.revokeObjectURL(examAudioUrl); }, [examAudioUrl]);
  const [customExams, setCustomExams] = useState([]);
  const [loadingExam, setLoadingExam] = useState('');
  const [examError, setExamError] = useState('');
  const requestRef = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/custom-exams', { headers: examHeaders(), signal: controller.signal })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => setCustomExams(data.items))
      .catch(() => { if (!controller.signal.aborted) setExamError('Chưa tải được danh sách đề do quản trị viên thêm.'); });
    return () => { controller.abort(); requestRef.current += 1; };
  }, [user]);
  const [examLevel, setExamLevel] = useState(currentLevel || 'N5');
  const [phase, setPhase] = useState('lobby'); // 'lobby' | 'exam' | 'transition' | 'result'
  const [exam, setExam] = useState(null);
  const [sectionIdx, setSectionIdx] = useState(0);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [sectionTimeLeft, setSectionTimeLeft] = useState(0);
  const [breakTimeLeft, setBreakTimeLeft] = useState(300);
  const [deadline, setDeadline] = useState(0);
  const [playCountMap, setPlayCountMap] = useState({});
  const [playingUid, setPlayingUid] = useState(null);
  const playbackVersion = useRef(0);
  const playbackTimer = useRef(null);
  const questionAudio = useRef(null);
  const [showReview, setShowReview] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [historyMap, setHistoryMap] = useState(loadMockHistory);

  const spec = JLPT_OFFICIAL_SPECS[examLevel] || JLPT_OFFICIAL_SPECS.N5;
  const totalMinutes = spec.sections.reduce(function (sum, s) { return sum + s.minutes; }, 0);

  useEffect(function () {
    billingService.getStatus().catch(function () {});
    const unsub = subscribePlanChanges(function () {
      setHistoryMap(loadMockHistory());
    });
    return function () { unsub(); cancelListening(); };
  }, [user]);

  useEffect(function () {
    if (!deadline || (phase !== 'exam' && phase !== 'transition')) return;
    const setTimeLeft = phase === 'exam' ? setSectionTimeLeft : setBreakTimeLeft;
    function updateClock() {
      setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }
    updateClock();
    const timer = setInterval(updateClock, 250);
    document.addEventListener('visibilitychange', updateClock);
    return function () {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', updateClock);
    };
  }, [phase, deadline]);

  useEffect(function () {
    if (phase === 'exam' && sectionTimeLeft === 0) handleFinishCurrentSection(true);
    if (phase === 'transition' && breakTimeLeft === 0) handleEnterNextSection();
  }, [phase, sectionTimeLeft, breakTimeLeft]);

  async function startOfficialExam(targetSessionId) {
    const sid = targetSessionId;
    if (loadingExam) return;
    setExamError('');
    const custom = customExams.find(item => item.id === sid && item.level === examLevel);
    const list = importedExamsForLevel(examLevel);
    const targetIdx = list.findIndex(function (item) { return item.id === sid; });
    if (targetIdx >= 0 && !canAccessJlptExam(targetIdx)) {
      sounds.playWrong();
      setActiveTab('pricing');
      return;
    }
    sounds.playLevelUp();
    cancelListening();
    let built;
    let audioUrl = '';
    if (custom || targetIdx >= 0) {
      const requestId = ++requestRef.current;
      setLoadingExam(sid);
      try {
        if (!custom) {
          built = await loadImportedExam(list[targetIdx], examHeaders());
          if (requestId !== requestRef.current) return;
        } else {
          const response = await fetch('/api/custom-exams/' + sid, { headers: examHeaders() });
          if (requestId !== requestRef.current) return;
          if (response.status === 401 || response.status === 403) { setActiveTab('pricing'); return; }
          if (!response.ok) throw Error();
          const { item, files } = await response.json();
          if (requestId !== requestRef.current) return;
          if (files?.audio) {
            const audio = await fetch('/api/custom-exams/' + sid + '/file/audio', { headers: examHeaders() });
            if (!audio.ok) throw Error();
            const blob = await audio.blob();
            if (requestId !== requestRef.current) return;
            audioUrl = URL.createObjectURL(blob);
          }
          const customSpec = JLPT_OFFICIAL_SPECS[item.level];
          built = {
            paperAvailable: Boolean(files?.paper), level: item.level, sessionId: sid, sessionCode: 'HYPER', sessionLabel: item.title, spec: customSpec,
            sections: item.sections.map(section => ({
              ...customSpec.sections.find(spec => spec.id === section.id), ...section,
              ...(section.id === 'listen' && audioUrl ? { audioUrl } : {}),
              questions: section.questions.map((q, index) => ({
                ...q, uid: section.id + '_' + index, num: index + 1, sectionId: section.id
              }))
            }))
          };
        }
      } catch (error) {
        if (requestId === requestRef.current && (error.status === 401 || error.status === 403)) {
          setActiveTab('pricing');
          return;
        }
        if (requestId === requestRef.current) setExamError('Không mở được đề. Đề có thể đã được ẩn hoặc đã xóa.');
        return;
      } finally {
        if (requestId === requestRef.current) setLoadingExam('');
      }
    } else {
      return;
    }
    setExamAudioUrl(audioUrl);
    setExam(built);
    setSectionIdx(0);
    setQuestionIdx(0);
    setAnswers({});
    setPlayCountMap({});
    setPlayingUid(null);
    setShowReview(false);
    setMobileSheetOpen(false);
    setSectionTimeLeft(built.sections[0].minutes * 60);
    setDeadline(Date.now() + built.sections[0].minutes * 60000);
    setPhase('exam');
  }

  async function downloadExamPaper() {
    try {
      const response = await fetch('/api/custom-exams/' + exam.sessionId + '/file/paper', { headers: examHeaders() });
      if (!response.ok) throw Error();
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'de-jlpt-' + exam.level.toLowerCase() + '.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch { setExamError('Chưa tải được bản đề PDF.'); }
  }

  function handleSelectAnswer(uid, opt) {
    if (Date.now() >= deadline) return;
    sounds.playFlip();
    setAnswers(function (prev) {
      const next = Object.assign({}, prev);
      next[uid] = opt;
      return next;
    });
  }

  function cancelListening() {
    playbackVersion.current += 1;
    clearTimeout(playbackTimer.current);
    questionAudio.current?.pause();
    questionAudio.current = null;
    stopSpeaking();
  }

  function handlePlayListening(q) {
    const used = playCountMap[q.uid] || 0;
    if (used >= 2 || Date.now() >= deadline) return;
    cancelListening();
    const version = playbackVersion.current;
    setPlayingUid(q.uid);
    setPlayCountMap(function (prev) {
      const next = Object.assign({}, prev);
      next[q.uid] = used + 1;
      return next;
    });
    if (q.audioUrl) {
      const audio = new Audio(q.audioUrl);
      questionAudio.current = audio;
      const finish = () => {
        if (version === playbackVersion.current) setPlayingUid(null);
      };
      audio.addEventListener('ended', finish, { once: true });
      audio.addEventListener('error', finish, { once: true });
      audio.play().catch(finish);
      return;
    }
    playJlptChime(function () {
      if (version !== playbackVersion.current) return;
      speakJapanese(q.audioScript, null, 0.94);
      playbackTimer.current = setTimeout(function () {
        setPlayingUid(function (cur) { return cur === q.uid ? null : cur; });
      }, 9000);
    });
  }

  function handleFinishCurrentSection(autoTimeout) {
    if (!exam) return;
    if (!autoTimeout) {
      const remaining = exam.sections[sectionIdx].questions.filter(q => !answers[q.uid]).length;
      if (remaining && !window.confirm('Còn ' + remaining + ' câu chưa trả lời. Bạn muốn kết thúc phần này?')) return;
    }
    cancelListening();
    setPlayingUid(null);
    setMobileSheetOpen(false);
    if (!autoTimeout) sounds.playCorrect();

    if (sectionIdx + 1 < exam.sections.length) {
      setBreakTimeLeft(300);
      setDeadline(Date.now() + 300000);
      setPhase('transition');
    } else {
      sounds.playLevelUp();
      const res = calculateOfficialJlptScore(exam, answers);
      saveMockHistory(exam.level, exam.sessionId, res.totalScore, res.passed);
      setHistoryMap(loadMockHistory());
      setShowReview(false);
      setPhase('result');
    }
  }

  function handleEnterNextSection() {
    if (!exam) return;
    const nextIdx = sectionIdx + 1;
    if (nextIdx >= exam.sections.length) {
      setPhase('result');
      return;
    }
    sounds.playFlip();
    setSectionIdx(nextIdx);
    setQuestionIdx(0);
    setSectionTimeLeft(exam.sections[nextIdx].minutes * 60);
    setDeadline(Date.now() + exam.sections[nextIdx].minutes * 60000);
    setPhase('exam');
  }

  const currentSection = exam && exam.sections[sectionIdx] ? exam.sections[sectionIdx] : null;
  const currentQ = currentSection && currentSection.questions[questionIdx] ? currentSection.questions[questionIdx] : null;
  const result = phase === 'result' && exam ? calculateOfficialJlptScore(exam, answers) : null;

  // ══════════════════ 1. SẢNH CHỌN ĐỀ THI TỐI GIẢN, TINH TẾ ══════════════════
  if (phase === 'lobby') {
    const activeSessions = [...importedExamsForLevel(examLevel), ...customExams.filter(item => item.level === examLevel)];
    let completedCount = 0;
    activeSessions.forEach(function (ss) {
      if (historyMap[examLevel + '_' + ss.id]) completedCount += 1;
    });

    return (
      <div className="space-y-5 max-w-5xl mx-auto pb-20 page-reveal">
        {/* Thanh tiêu đề + Chuyển cấp độ 1 hàng gọn sạch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
              Thi thử JLPT {examLevel}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">
              {activeSessions.length + ' đề thi thử | Đã làm ' + completedCount + '/' + activeSessions.length}
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl self-start sm:self-auto">
            {LEVELS.map(function (lv) {
              const active = examLevel === lv;
              return (
                <button
                  key={lv}
                  type="button"
                  disabled={Boolean(loadingExam)}
                  onClick={function () { sounds.playFlip(); setExamLevel(lv); }}
                  className={
                    'min-w-[46px] min-h-[34px] px-3 text-xs font-extrabold transition-all cursor-pointer ' +
                    (active ? 'bg-white text-pink-600 shadow-xs' : 'text-slate-600 hover:text-slate-900')
                  }
                >
                  {lv}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dải quy chuẩn thi thật 1 dòng thanh lịch */}
        <div className="ui-card p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {spec.sections.map(function (sec, idx) {
              return (
                <div key={sec.id} className="inline-flex items-center gap-1.5 text-slate-700 font-semibold">
                  <span className="w-5 h-5 rounded-full bg-pink-50 text-pink-600 text-[11px] font-extrabold inline-flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span>{sec.id === 'listen' ? 'Nghe' : sec.id === 'vocab' ? 'Từ vựng' : sec.id === 'grammar_read' ? 'Ngữ pháp & Đọc' : 'Ngôn ngữ & Đọc'}</span>
                  <span className="text-slate-400">({sec.minutes}p)</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-slate-600 font-bold shrink-0">
            <span className="inline-flex items-center gap-1">
              <Clock size={13} className="text-slate-400" />
              {totalMinutes} phút
            </span>
            <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
              Đỗ {spec.passTotal}/180
            </span>
          </div>
        </div>

        {/* Lưới thẻ đề thi thật sáng sạch, áp dụng mở khóa theo gói nâng cấp */}
        {examError && <p className="study-notice" role="alert">{examError}</p>}
        {loadingExam && <p role="status">Đang mở đề thi…</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {activeSessions.map(function (ss, idx) {
            const unlocked = ss.custom ? !ss.locked : canAccessJlptExam(idx);
            const record = historyMap[examLevel + '_' + ss.id];
            const cardMinutes = ss.sections
              ? ss.sections.reduce(function (acc, sc) { return acc + sc.minutes; }, 0)
              : ss.minutes ?? totalMinutes;
            const cardQCount = ss.sections
              ? ss.sections.reduce(function (acc, sc) { return acc + sc.questions.length; }, 0)
              : ss.questionCount ?? null;
            return (
              <div
                key={ss.id}
                className={'ui-card-interactive p-4 sm:p-5 flex flex-col justify-between gap-4 relative overflow-hidden group ' + (!unlocked ? 'opacity-90' : '')}
              >
                <div
                  className={
                    'absolute left-0 top-0 bottom-0 w-1 ' +
                    (!unlocked ? 'bg-stone-300' : record ? (record.passed ? 'bg-emerald-500' : 'bg-rose-400') : 'bg-[#14274e]')
                  }
                />

                <div className="pl-2 space-y-2">
                  <div className="flex items-center justify-between gap-2 min-h-[22px]">
                    <span className="text-[11px] font-bold text-slate-400">{ss.code}{ss.year ? ' | ' + ss.year : ''}</span>
                    <div className="flex items-center gap-1.5">
                      {!unlocked ? (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-extrabold inline-flex items-center gap-1">
                          <Lock size={10} />
                          <span>Gói nâng cấp</span>
                        </span>
                      ) : record ? (
                        <span className={'px-2 py-0.5 rounded text-[10px] font-extrabold ' + (record.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700')}>
                          {record.score}/180
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-900 leading-snug mb-0 group-hover:text-[#14274e] transition-colors">
                    {ss.label}
                  </h3>

                  <div className="text-[11px] text-slate-500 font-medium">
                    {(ss.sections ? ss.sections.length : spec.sections.length)} phần thi | {cardMinutes} phút{cardQCount ? ' | ' + cardQCount + ' câu' : ''}
                  </div>
                </div>

                <div className="pl-2">
                  {unlocked ? (
                    <button
                      type="button"
                      disabled={Boolean(loadingExam)}
                      onClick={function () { startOfficialExam(ss.id); }}
                      className="w-full min-h-[40px] rounded-xl bg-[#faf7f0] group-hover:bg-[#14274e] text-[#14274e] group-hover:text-white border border-stone-300 group-hover:border-[#14274e] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Play size={13} fill="currentColor" />
                      <span>{record ? 'Thi lại' : 'Vào phòng thi'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={function () { sounds.playFlip(); setActiveTab('pricing'); }}
                      className="w-full min-h-[40px] rounded-xl bg-white hover:bg-[#14274e] text-[#14274e] hover:text-white border border-stone-300 hover:border-[#14274e] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <Lock size={13} />
                      <span>Mở khóa đề thi</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ══════════════════ 2. MÀN NGHỈ GIẢI LAO 5 PHÚT GỌN ĐẸP GIỮA CÁC PHẦN THI ══════════════════
  if (phase === 'transition' && exam) {
    const doneSec = exam.sections[sectionIdx];
    const nextSec = exam.sections[sectionIdx + 1];
    const breakPercent = Math.round(((300 - breakTimeLeft) / 300) * 100);
    return (
      <div className="max-w-md mx-auto py-6 sm:py-10 page-reveal">
        <div className="ui-card p-5 sm:p-6 space-y-4 border-rose-200/80 shadow-md bg-white">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <Coffee size={19} />
              </div>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                  <CheckCircle2 size={12} />
                  <span className="truncate">Xong {doneSec.name}</span>
                </span>
                <h2 className="text-base font-extrabold text-slate-900 mb-0 leading-tight">
                  Nghỉ giải lao 5 phút
                </h2>
              </div>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-[#fffaf5] border border-amber-200 font-mono text-lg font-black text-rose-600 shrink-0">
              {formatClock(breakTimeLeft)}
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-amber-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
              style={{ width: breakPercent + '%' }}
            />
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Phần tiếp theo</span>
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">{nextSec.name}</div>
              <div className="font-jp text-[11px] text-slate-500 truncate">{nextSec.jpName}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs font-extrabold text-rose-600">{nextSec.minutes} phút</div>
              <div className="text-[11px] font-semibold text-slate-500">{nextSec.questions.length} câu</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnterNextSection}
            className="w-full min-h-[42px] rounded-xl ui-button-primary text-white font-extrabold text-xs sm:text-sm shadow-lotus inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all"
          >
            <span>Bỏ qua giải lao, thi phần tiếp ngay</span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    );
  }


  if (phase === 'exam' && exam && currentSection) {
    const answeredInSection = currentSection.questions.filter(function (q) { return Boolean(answers[q.uid]); }).length;
    const isLastSection = sectionIdx === exam.sections.length - 1;
    const sectionProgress = currentSection.questions.length > 0
      ? Math.round((answeredInSection / currentSection.questions.length) * 100)
      : 0;
    const isListeningPaper = Boolean(currentSection.pages && currentSection.pages.length > 0);

    // Nhóm câu hỏi theo từng 問題 cho Phiếu trả lời đồng bộ (解答用紙)
    const mondaiGroups = [];
    currentSection.questions.forEach(function (q, idx) {
      let grp = mondaiGroups.find(function (g) { return g.mondai === q.mondai; });
      if (!grp) {
        grp = { mondai: q.mondai, title: q.mondaiTitle, items: [] };
        mondaiGroups.push(grp);
      }
      grp.items.push({ q: q, idx: idx });
    });

    // Phân bổ câu hỏi Nghe có tranh (問題 1-3) đều dưới từng trang ảnh + 問題 4 (không tranh) ở cuối tờ đề
    const listeningPageBlocks = [];
    const listeningNoPicQuestions = [];
    if (isListeningPaper) {
      const picQuestions = [];
      currentSection.questions.forEach(function (q) {
        if (q.mondai === '問題 4') {
          listeningNoPicQuestions.push(q);
        } else {
          picQuestions.push(q);
        }
      });
      const pageCount = currentSection.pages.length;
      const basePerPage = Math.floor(picQuestions.length / pageCount);
      const extraCount = picQuestions.length % pageCount;
      let cursor = 0;
      for (let pIdx = 0; pIdx < pageCount; pIdx++) {
        const take = basePerPage + (pIdx < extraCount ? 1 : 0);
        listeningPageBlocks.push({
          imgUrl: currentSection.pages[pIdx],
          pageIndex: pIdx,
          questions: picQuestions.slice(cursor, cursor + take)
        });
        cursor += take;
      }
    }

    function scrollToQuestion(uid, idx) {
      sounds.playFlip();
      setQuestionIdx(idx);
      setMobileSheetOpen(false);
      if (typeof document !== 'undefined') {
        const el = document.getElementById('jlpt-q-' + uid);
        if (el) {
          el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
        }
      }
    }

    function scrollToListeningPage(pIdx) {
      if (typeof document !== 'undefined') {
        const el = document.getElementById('choukai-page-' + pIdx);
        if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }
    }

    function renderUnifiedAnswerSheet() {
      return (
        <div className="space-y-3.5">
          <div className="space-y-1">
            <div className="w-full h-1.5 rounded-full bg-stone-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#14274e] transition-all duration-300"
                style={{ width: sectionProgress + '%' }}
              />
            </div>
            <div className="flex justify-between text-[11px] font-semibold text-stone-500">
              <span>Đã chọn {answeredInSection}/{currentSection.questions.length} câu</span>
              <span>{sectionProgress}%</span>
            </div>
          </div>

          <div className="space-y-3 max-h-[54vh] overflow-y-auto pr-1">
            {mondaiGroups.map(function (grp) {
              return (
                <div key={grp.mondai} className="space-y-1.5">
                  <div className="flex items-center justify-between px-2 py-1 rounded bg-[#faf7f0] border border-stone-200/90">
                    <span className="font-jp text-[11px] font-black text-[#14274e]">{grp.mondai}</span>
                    <span className="text-[10px] font-semibold text-stone-400">
                      {grp.items.filter(function (it) { return Boolean(answers[it.q.uid]); }).length}/{grp.items.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {grp.items.map(function (it) {
                      const q = it.q;
                      const idx = it.idx;
                      const selectedOpt = answers[q.uid];
                      const optNum = selectedOpt
                        ? (isListeningPaper ? parseInt(selectedOpt, 10) : (q.opts.indexOf(selectedOpt) + 1))
                        : 0;
                      const labelNum = q.displayNum || (idx + 1);
                      const isCurrent = idx === questionIdx;
                      return (
                        <button
                          key={q.uid}
                          type="button"
                          onClick={function () { scrollToQuestion(q.uid, idx); }}
                          title={optNum > 0 ? 'Câu ' + labelNum + ': Đã chọn (' + optNum + ')' : 'Câu ' + labelNum + ': Chưa chọn'}
                          className={
                            'h-9 rounded-lg font-mono text-xs font-bold border transition-all cursor-pointer flex flex-col items-center justify-center leading-none ' +
                            (optNum > 0
                              ? 'bg-[#14274e] border-[#14274e] text-white'
                              : isCurrent
                              ? 'bg-rose-50 border-[#b51f37] text-[#b51f37]'
                              : 'bg-white border-stone-300 text-stone-600 hover:border-[#14274e] hover:text-[#14274e]')
                          }
                        >
                          <span>{String(labelNum).padStart(2, '0')}</span>
                          {optNum > 0 && (
                            <span className="text-[9px] font-extrabold text-amber-200 mt-0.5">({optNum})</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2.5 border-t border-stone-200 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-stone-500 font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#14274e]" />
                Đã chọn ({answeredInSection})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-200 border border-stone-300" />
                Chưa chọn ({currentSection.questions.length - answeredInSection})
              </span>
            </div>

            <button
              type="button"
              onClick={function () { handleFinishCurrentSection(false); }}
              className="w-full min-h-[40px] rounded-xl bg-[#14274e] hover:bg-[#1e3a6e] text-white font-extrabold text-xs shadow-xs transition-colors cursor-pointer"
            >
              {isLastSection ? 'Nộp bài thi JLPT' : 'Sang phần ' + (sectionIdx + 2)}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="exam-room space-y-4 max-w-7xl mx-auto pb-24 page-reveal">
        {exam.paperAvailable && <button type="button" className="study-action" onClick={downloadExamPaper}>Tải bản đề PDF</button>}
        {examError && <p role="alert" className="study-notice">{examError}</p>}
        {/* Thanh trạng thái & Bộ đếm thời gian đồng bộ cho cả 3 phần */}
        <div className="exam-toolbar z-20 rounded-xl border border-stone-300 bg-white/95 backdrop-blur-md shadow-sm px-4 sm:px-5 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#14274e] text-white text-xs font-black shrink-0">
              HYPER {exam.level}{exam.sessionCode ? ' | ' + exam.sessionCode : ''}
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                Phần {sectionIdx + 1}/{exam.sections.length}: {currentSection.name}
              </div>
              <div className="font-jp text-[11px] text-stone-500 truncate hidden sm:block">
                {currentSection.jpName}
              </div>
            </div>
          </div>

          {/* Đồng hồ đếm ngược chuẩn phòng thi */}
          <div
            className={
              'px-3.5 py-1.5 rounded-xl font-mono text-sm sm:text-base font-black inline-flex items-center gap-2 border transition-colors ' +
              (sectionTimeLeft <= 120
                ? 'bg-rose-50 border-[#b51f37] text-[#b51f37] animate-pulse'
                : 'bg-[#faf7f0] border-stone-300 text-[#14274e]')
            }
          >
            <Clock size={15} className={sectionTimeLeft <= 120 ? 'text-[#b51f37]' : 'text-[#14274e]'} />
            <span>{formatClock(sectionTimeLeft)}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-expanded={mobileSheetOpen}
              onClick={function () { setMobileSheetOpen(!mobileSheetOpen); }}
              className="lg:hidden min-h-[36px] px-3 rounded-lg bg-[#faf7f0] border border-stone-300 text-[#14274e] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LayoutGrid size={14} />
              <span>Phiếu ({answeredInSection}/{currentSection.questions.length})</span>
            </button>

            <button
              type="button"
              onClick={function () { handleFinishCurrentSection(false); }}
              className="min-h-[36px] px-4 rounded-lg bg-[#14274e] hover:bg-[#1e3a6e] text-white text-xs font-extrabold cursor-pointer transition-colors"
            >
              {isLastSection ? 'Nộp bài' : 'Qua phần ' + (sectionIdx + 2)}
            </button>
          </div>
        </div>

        {/* Phiếu trả lời trên Mobile */}
        {mobileSheetOpen && (
          <div className="lg:hidden rounded-xl bg-white border border-stone-300 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200">
              <span className="text-xs font-extrabold text-[#14274e]">Phiếu trả lời Phần {sectionIdx + 1} (解答用紙)</span>
              <button type="button" aria-label="Đóng phiếu trả lời" onClick={function () { setMobileSheetOpen(false); }} className="p-1 text-stone-500 cursor-pointer">
                <X size={16} />
              </button>
            </div>
            {renderUnifiedAnswerSheet()}
          </div>
        )}

        {/* BỐ CỤC ĐỒNG BỘ: TỜ ĐỀ GIẤY ẢO HYPER TRÁI (8 CỘT) + PHIẾU TRẢ LỜI CỐ ĐỊNH PHẢI (4 CỘT) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-3.5">
            {/* Trình phát băng nghe Choukai cố định khi ở Phần 3 có file nghe gốc */}
            {currentSection.audioUrl && (
              <div className="exam-audio z-10">
                <ChoukaiAudioPlayer
                  src={currentSection.audioUrl}
                  title={exam.sessionLabel}
                  code={exam.sessionCode}
                />
              </div>
            )}

            {/* TỜ ĐỀ THI GIẤY ẢO HYPER CHUẨN THỐNG NHẤT CHO CẢ 3 PHẦN */}
            <div className="rounded-xl bg-[#fffefb] border border-stone-300 shadow-xs overflow-hidden">
              {/* Tiêu đề trang giấy đề thi HYPER chuẩn JEES */}
              <div className="px-5 sm:px-7 py-4 border-b-2 border-[#14274e] bg-[#faf7f0] space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span className="text-[11px] font-extrabold text-[#14274e] uppercase tracking-widest block">
                      HYPER JAPANESE TEST | 問題用紙 | JLPT {exam.level}
                    </span>
                    <h2 className="font-jp text-lg sm:text-xl font-black text-slate-900 mt-0.5 mb-0">
                      {currentSection.jpName}
                    </h2>
                    <p className="text-xs font-semibold text-stone-600 mt-0.5 mb-0">
                      {currentSection.name} ({currentSection.minutes} phút | {currentSection.questions.length} câu hỏi)
                    </p>
                  </div>
                  <div className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-extrabold text-[#14274e]">
                    {exam.sessionCode || 'Đề chính thức'}
                  </div>
                </div>

                {/* Dãy nút chuyển trang nhanh nếu là phần Nghe có tranh */}
                {isListeningPaper && (
                  <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-stone-200/80">
                    <span className="text-[11px] font-bold text-stone-500 mr-1">Chuyển nhanh trang:</span>
                    {currentSection.pages.map(function (_, pIdx) {
                      return (
                        <button
                          key={pIdx}
                          type="button"
                          onClick={function () { scrollToListeningPage(pIdx); }}
                          className="w-6 h-6 rounded text-[11px] font-mono font-bold bg-white border border-stone-300 text-stone-700 hover:border-[#14274e] hover:text-[#14274e] cursor-pointer transition-colors"
                        >
                          {pIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* NỘI DUNG PHẦN NGHE (CÓ CHỌN ĐÁP ÁN TRỰC TIẾP NGAY DƯỚI MỖI TRANG ĐỀ & PHẦN MONDAI 4) */}
              {isListeningPaper ? (
                <div className="divide-y divide-stone-300">
                  {listeningPageBlocks.map(function (blk) {
                    return (
                      <div key={blk.imgUrl} id={'choukai-page-' + blk.pageIndex} className="scroll-mt-40 bg-white">
                        <div className="px-5 py-1.5 bg-[#fcfbf7] border-b border-stone-100 flex items-center justify-between text-[11px] font-semibold text-stone-400">
                          <span>Trang {blk.pageIndex + 1} / {currentSection.pages.length}</span>
                          <span>© HYPER JAPANESE TEST</span>
                        </div>

                        <img
                          src={blk.imgUrl}
                          alt={exam.sessionLabel + ' - Trang ' + (blk.pageIndex + 1)}
                          loading={blk.pageIndex < 2 ? 'eager' : 'lazy'}
                          className="w-full h-auto block select-none bg-white"
                        />

                        {/* Chọn đáp án riêng biệt dưới từng câu (mỗi câu 1 dòng rõ ràng, không gộp 2 câu chung hàng) */}
                        {blk.questions.length > 0 && (
                          <div className="px-5 sm:px-7 py-4 bg-[#faf7f0]/80 border-t border-stone-200 divide-y divide-stone-200/90">
                            {blk.questions.map(function (q) {
                              const chosen = answers[q.uid];
                              return (
                                <div
                                  key={q.uid}
                                  id={'jlpt-q-' + q.uid}
                                  className="scroll-mt-40 py-3 first:pt-1 last:pb-1 space-y-2"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <span className="font-jp text-[11px] font-black text-[#b51f37] px-2 py-0.5 rounded bg-white border border-stone-200">
                                        {q.mondai}
                                      </span>
                                      <span className="text-xs sm:text-sm font-extrabold text-[#14274e]">
                                        Câu {q.displayNum} <span className="font-jp text-stone-400 font-semibold">({q.displayNum}ばん)</span>
                                      </span>
                                    </div>
                                    {chosen && (
                                      <span className="text-[11px] font-bold text-[#14274e]">
                                        Đã chọn: ({chosen})
                                      </span>
                                    )}
                                  </div>
                                  <div className="grid grid-cols-4 gap-2">
                                    {['1', '2', '3', '4'].map(function (num) {
                                      const active = chosen === num;
                                      return (
                                        <button
                                          key={num}
                                          type="button"
                                          aria-pressed={answers[q.uid] === num}
                                          onClick={function () { handleSelectAnswer(q.uid, num); }}
                                          className={
                                            'h-10 rounded-xl text-xs font-extrabold border transition-all cursor-pointer flex items-center justify-center gap-1.5 ' +
                                            (active
                                              ? 'bg-[#14274e] border-[#14274e] text-white'
                                              : 'bg-white border-stone-300 text-stone-700 hover:border-[#14274e] hover:text-[#14274e]')
                                          }
                                        >
                                          <span>Đáp án {num}</span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* 問題 4: Phần nghe phản xạ đối đáp nhanh (mỗi câu 1 khối riêng biệt rõ ràng) */}
                  {listeningNoPicQuestions.length > 0 && (
                    <div className="px-5 sm:px-7 py-5 bg-[#fffefb] space-y-3">
                      <div className="p-3 rounded-xl bg-[#faf7f0] border border-stone-300">
                        <div className="font-jp text-sm font-black text-[#14274e]">問題 4</div>
                        <div className="text-xs font-medium text-stone-600 mt-0.5">
                          Phản xạ đối đáp nhanh (nghe câu ngắn và chọn câu đáp lại phù hợp nhất — không có hình vẽ trên đề)
                        </div>
                      </div>
                      <div className="divide-y divide-stone-200/90">
                        {listeningNoPicQuestions.map(function (q) {
                          const chosen = answers[q.uid];
                          return (
                            <div
                              key={q.uid}
                              id={'jlpt-q-' + q.uid}
                              className="scroll-mt-40 py-3.5 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs sm:text-sm font-extrabold text-[#14274e]">
                                  Câu {q.displayNum} <span className="font-jp text-stone-400 font-semibold">({q.displayNum}ばん)</span>
                                </span>
                                {chosen && (
                                  <span className="text-[11px] font-bold text-[#14274e]">
                                    Đã chọn: ({chosen})
                                  </span>
                                )}
                              </div>
                              <div className="grid grid-cols-4 gap-2">
                                {['1', '2', '3', '4'].map(function (num) {
                                  const active = chosen === num;
                                  return (
                                    <button
                                      key={num}
                                      type="button"
                                      aria-pressed={answers[q.uid] === num}
                                          onClick={function () { handleSelectAnswer(q.uid, num); }}
                                      className={
                                        'h-10 rounded-xl text-xs font-extrabold border transition-all cursor-pointer flex items-center justify-center ' +
                                        (active
                                          ? 'bg-[#14274e] border-[#14274e] text-white'
                                          : 'bg-white border-stone-300 text-stone-700 hover:border-[#14274e] hover:text-[#14274e]')
                                      }
                                    >
                                      Đáp án {num}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* NỘI DUNG PHẦN 1 (TỪ VỰNG), PHẦN 2 (NGỮ PHÁP - ĐỌC HIỂU) & ĐỀ N4 - N1 */
                <div className="divide-y divide-stone-200/90">
                  {currentSection.questions.map(function (q, idx) {
                    const prevQ = idx > 0 ? currentSection.questions[idx - 1] : null;
                    const showMondaiBanner = !prevQ || prevQ.mondai !== q.mondai;
                    const usedAudio = playCountMap[q.uid] || 0;
                    const selectedOpt = answers[q.uid];
                    const labelNum = q.displayNum || (idx + 1);

                    return (
                      <div key={q.uid} id={'jlpt-q-' + q.uid} className="px-5 sm:px-7 py-5 space-y-3.5 scroll-mt-24">
                        {showMondaiBanner && (
                          <div className="p-3 rounded-xl bg-[#faf7f0] border border-stone-300/90 mb-2">
                            <div className="font-jp text-sm font-black text-[#14274e]">
                              {q.mondai}
                            </div>
                            {q.mondaiTitle && (
                              <div className="text-xs text-stone-600 font-medium mt-0.5">
                                {q.mondaiTitle}
                              </div>
                            )}
                          </div>
                        )}

                        {showMondaiBanner && q.instruction && (
                          <p className="font-jp text-xs text-slate-600">{q.instruction}</p>
                        )}

                        {q.passage && (
                          <div className="p-4 sm:p-5 rounded-xl bg-[#faf6ec] border border-stone-200 space-y-2">
                            {q.passageTitle && (
                              <div className="font-jp text-xs font-extrabold text-[#14274e] flex items-center gap-1.5">
                                <BookOpen size={13} className="text-[#14274e]" />
                                <span>{q.passageTitle}</span>
                              </div>
                            )}
                            <p className="font-jp text-sm sm:text-[15px] text-slate-800 leading-8 whitespace-pre-line mb-0">
                              {q.passage}
                            </p>
                          </div>
                        )}

                        {q.audioScript && (
                          <div className="space-y-3">
                            <div className="px-3.5 py-2.5 rounded-xl bg-[#faf7f0] border border-stone-300 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <button
                                  type="button"
                                  disabled={usedAudio >= 2}
                                  onClick={function () { handlePlayListening(q); }}
                                  aria-label={usedAudio === 0 ? 'Phát băng câu ' + labelNum : 'Nghe lại câu ' + labelNum}
                                  className={
                                    'w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ' +
                                    (usedAudio >= 2
                                      ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                                      : playingUid === q.uid
                                      ? 'bg-[#b51f37] text-white'
                                      : 'bg-[#14274e] hover:bg-[#1e3a6e] text-white')
                                  }
                                >
                                  <Volume2 size={14} />
                                </button>
                                <div className="min-w-0">
                                  <span className="text-xs font-extrabold text-[#14274e] block truncate">
                                    {playingUid === q.uid ? 'Đang phát câu ' + labelNum + '...' : 'Băng nghe câu ' + labelNum}
                                  </span>
                                  <span className="text-[11px] font-semibold text-stone-500 block">
                                    Số lượt đã nghe: {usedAudio}/2
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={usedAudio >= 2}
                                onClick={function () { handlePlayListening(q); }}
                                className={
                                  'min-h-[32px] px-3 rounded-lg font-bold text-xs cursor-pointer shrink-0 transition-colors ' +
                                  (usedAudio >= 2
                                    ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                                    : 'bg-white border border-stone-300 hover:border-[#14274e] text-[#14274e]')
                                }
                              >
                                {usedAudio === 0 ? 'Nghe' : usedAudio === 1 ? 'Nghe lại' : 'Hết lượt'}
                              </button>
                            </div>
                            {!q.audioUrl && <JlptListeningArtwork question={q} />}
                          </div>
                        )}

                        <div className="flex items-start gap-3">
                          <span className={'min-w-[32px] h-7 px-2 rounded-lg font-mono text-xs font-black flex items-center justify-center shrink-0 mt-0.5 border ' + (selectedOpt ? 'bg-[#14274e] border-[#14274e] text-white' : 'bg-[#faf7f0] border-stone-300 text-stone-700')}>
                            {String(labelNum).padStart(2, '0')}
                          </span>
                          <div className="font-jp text-[15px] sm:text-base font-bold text-slate-900 leading-relaxed whitespace-pre-line flex-1">
                            {renderJlptText(q.q)}
                          </div>
                        </div>

                        {/* Tranh minh họa riêng của từng câu nghe (nếu có) */}
                        {q.image && (
                          <div className="pl-0 sm:pl-11">
                            <div className="rounded-xl border border-stone-200 bg-white p-2.5 overflow-hidden max-w-2xl">
                              <img
                                src={q.image}
                                alt={q.mondai + ' - Câu ' + labelNum}
                                loading="lazy"
                                className="w-full h-auto block select-none"
                              />
                            </div>
                          </div>
                        )}

                        {/* 4 phương án trả lời chọn trực tiếp ngay dưới câu hỏi */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-0 sm:pl-11">
                          {q.opts.map(function (opt, oIdx) {
                            const isSelected = selectedOpt === opt;
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={function () {
                                  setQuestionIdx(idx);
                                  handleSelectAnswer(q.uid, opt);
                                }}
                                className={
                                  'min-h-[44px] px-3.5 py-2 rounded-xl text-left border transition-all cursor-pointer flex items-center gap-3 ' +
                                  (isSelected
                                    ? 'bg-[#f3f6fb] border-[#14274e] text-[#14274e] ring-1 ring-[#14274e]/25'
                                    : 'bg-white border-stone-200 hover:border-stone-400 hover:bg-stone-50/70 text-slate-800')
                                }
                              >
                                <span className={'w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 border ' + (isSelected ? 'bg-[#14274e] border-[#14274e] text-white' : 'bg-white border-stone-300 text-stone-600')}>
                                  {oIdx + 1}
                                </span>
                                <span className="font-jp text-sm font-semibold leading-snug">{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Footer tờ đề giấy ảo HYPER đồng bộ cho cả 3 phần */}
              <div className="px-5 sm:px-7 py-4 bg-[#faf7f0] border-t border-stone-200 flex items-center justify-between gap-3 flex-wrap">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-stone-700 block">
                    Đã hoàn thành <strong className="text-[#14274e]">{answeredInSection}/{currentSection.questions.length}</strong> câu của phần này
                  </span>
                  <span className="text-[10px] font-bold text-stone-400 tracking-wider block">
                    © HYPER JAPANESE TEST | {exam.level} {exam.sessionCode || ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={function () { handleFinishCurrentSection(false); }}
                  className="min-h-[40px] px-5 rounded-xl bg-[#14274e] hover:bg-[#1e3a6e] text-white font-extrabold text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <span>{isLastSection ? 'Nộp bài thi JLPT' : 'Hoàn thành & Sang phần ' + (sectionIdx + 2)}</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: PHIẾU TRẢ LỜI ĐỒNG BỘ HOÀN CHỈNH (解答用紙) CHO CẢ 3 PHẦN */}
          <aside className="hidden lg:block lg:col-span-4 exam-sheet">
            <div className="rounded-xl bg-white border border-stone-300 p-4 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between pb-2.5 border-b border-stone-200">
                <div>
                  <span className="font-jp text-[10px] font-black text-[#b51f37] tracking-widest block">
                    解答用紙
                  </span>
                  <h3 className="text-sm font-extrabold text-[#14274e] mb-0">
                    Phiếu trả lời Phần {sectionIdx + 1}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#faf7f0] border border-stone-300 text-xs font-mono font-extrabold text-[#14274e]">
                  {answeredInSection}/{currentSection.questions.length}
                </span>
              </div>
              {renderUnifiedAnswerSheet()}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ══════════════════ 4. TRANG KẾT QUẢ THI: CHỨNG CHỈ GỌN ĐẸP HOẶC TRANG XEM ĐÁP ÁN 2 CỘT ══════════════════
  if (phase === 'result' && exam && result) {
    if (showReview) {
      return (
        <MockExamReviewPanel
          exam={exam}
          answers={answers}
          result={result}
          onBackToCert={function () { setShowReview(false); }}
          onRetake={function () { startOfficialExam(exam.sessionId); }}
        />
      );
    }

    return (
      <div className="space-y-4 max-w-4xl mx-auto pt-2 pb-16 page-reveal">
        <HyperJlptCertificate
          exam={exam}
          result={result}
          user={user}
          onViewAnswers={function () { setShowReview(true); }}
          onRetake={function () { startOfficialExam(exam.sessionId); }}
        />

        <div className="print:hidden text-center pt-1">
          <button
            type="button"
            onClick={function () { setPhase('lobby'); }}
            className="text-xs font-bold text-stone-500 hover:text-[#14274e] underline underline-offset-4 cursor-pointer transition-colors"
          >
            Quay lại danh sách đề thi
          </button>
        </div>
      </div>
    );
  }

  return null;
}
