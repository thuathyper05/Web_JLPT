import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { lessonService, vocabService, speakJapanese } from '../services/api';
import FuriganaWord from '../components/FuriganaWord';
import SakuraPulse from '../components/SakuraPulse';
import {
  AnimatedVocabScrollIcon,
  AnimatedMasterCrestIcon,
  AnimatedReviewLanternIcon,
  AnimatedKanjiBrushIcon,
  AnimatedAiCoachMascot,
  AnimatedStreakFlame
} from '../components/ExclusiveAnimatedIcons';
import {
  Play,
  Sparkles,
  BookOpen,
  Trophy,
  Flame,
  PenTool,
  Layers,
  CheckSquare,
  Keyboard,
  Volume2,
  ChevronRight,
  Target,
  Headphones,
  Newspaper,
  RotateCw,
  Clock,
  Check,
  X
} from 'lucide-react';
import { sounds } from '../services/sounds';

export default function DashboardPage() {
  const { user, currentLevel = 'N5', setActiveTab, setSelectedLesson, selectedLesson, gamification, guestProgress, askAi, setDailyTarget } = useApp();
  const [stats, setStats] = useState({
    studied: 0,
    mastered: 0,
    needsReview: 0,
    totalKanji: 80,
    totalVocab: 1512
  });

  const [levelVocabs, setLevelVocabs] = useState([]);
  const [manualOffset, setManualOffset] = useState(0);
  const [hourIndex, setHourIndex] = useState(Math.floor(Date.now() / (1000 * 60 * 60)));

  // Fallback word if network fails
  const fallbackWord = {
    kanji: '銀行員',
    kana: 'ぎんこういん',
    clean_kana: 'ぎんこういん',
    vietnamese: 'Nhân viên ngân hàng',
    meaning: 'Nhân viên ngân hàng',
    lesson_number: 1,
    romaji: 'ginkouin'
  };

  // Fetch vocabs dynamically for the active level
  useEffect(() => {
    let isMounted = true;
    const fetchVocabs = async () => {
      try {
        const res = await vocabService.getVocabularies({ level: currentLevel || 'N5' });
        const list = res.data?.data || [];
        if (isMounted) {
          setLevelVocabs(list);
        }
      } catch (err) {
        console.error('Error fetching dashboard vocabs:', err);
      }
    };
    fetchVocabs();
    return () => { isMounted = false; };
  }, [currentLevel]);

  // Hourly word timer: checks every 60s if clock hour changed
  useEffect(() => {
    const timer = setInterval(() => {
      const currentH = Math.floor(Date.now() / (1000 * 60 * 60));
      if (currentH !== hourIndex) {
        setHourIndex(currentH);
        setManualOffset(0); // Reset manual rotation at top of new hour
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [hourIndex]);

  // Pick the deterministic hourly word
  const currentHourlyWord = levelVocabs.length > 0
    ? levelVocabs[Math.abs((hourIndex + manualOffset) % levelVocabs.length)]
    : fallbackWord;

  // Real-time stats based on user learning data
  useEffect(function () {
    const safeProgress = (guestProgress && typeof guestProgress === 'object') ? guestProgress : {};

    let studiedCount = 0;
    let masteredCount = 0;
    let needsReviewCount = 0;

    if (Array.isArray(levelVocabs) && levelVocabs.length > 0) {
      const levelIdSet = new Set(levelVocabs.map(function (w) { return String(w.id); }));
      for (const [id, item] of Object.entries(safeProgress)) {
        if (levelIdSet.has(String(id))) {
          studiedCount += 1;
          const st = (item && typeof item === 'object') ? item.status : item;
          if (st === 'mastered') masteredCount += 1;
          else if (st === 'needs_review') needsReviewCount += 1;
        }
      }
    } else {
      studiedCount = Object.keys(safeProgress).length;
      masteredCount = Object.values(safeProgress).filter(function (p) { return p && (p.status === 'mastered' || p === 'mastered'); }).length;
      needsReviewCount = Object.values(safeProgress).filter(function (p) { return p && (p.status === 'needs_review' || p === 'needs_review'); }).length;
    }

    const kanjiByLevel = { N5: 108, N4: 180, N3: 119, N2: 100, N1: 100 };

    setStats({
      studied: studiedCount,
      mastered: masteredCount,
      needsReview: needsReviewCount,
      totalKanji: kanjiByLevel[currentLevel] || 108,
      totalVocab: (Array.isArray(levelVocabs) && levelVocabs.length > 0)
        ? levelVocabs.length
        : (currentLevel === 'N1' ? 3070 : currentLevel === 'N2' ? 1778 : currentLevel === 'N3' ? 1659 : currentLevel === 'N4' ? 1488 : 1589)
    });
  }, [guestProgress, currentLevel, levelVocabs]);

  // Tính toán chuẩn 7 ngày trong tuần từ Thứ Hai đến Chủ Nhật
  const weekDays = React.useMemo(() => {
    const now = new Date();
    const currentDay = (now.getDay() + 6) % 7; // Thứ 2 = 0, Chủ nhật = 6
    const monday = new Date(now);
    monday.setDate(now.getDate() - currentDay);

    const dayNames = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
    const fullNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const date = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${date}`;
      week.push({
        shortName: dayNames[i],
        fullName: fullNames[i],
        dateStr,
        dayNum: d.getDate(),
        isToday: i === currentDay,
        isPast: i < currentDay,
        isFuture: i > currentDay
      });
    }
    return week;
  }, []);

  const targetWords = gamification?.target_per_day || 10;
  const todayWords = gamification?.today_words_count || 0;
  const isTargetMet = todayWords >= targetWords;
  const progressPercent = Math.min(100, Math.round((todayWords / Math.max(1, targetWords)) * 100));

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 animate-in fade-in duration-300">
      {/* ── 1. GREETING WITH REAL AVATAR SUPPORT ── */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0 max-w-full">
        {user && (user.avatar_url || user.avatar) ? (
          <div className="relative shrink-0">
            <img
              src={user.avatar_url || user.avatar}
              alt={user.username || 'Avatar'}
              referrerPolicy="no-referrer"
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl object-cover border-2 border-pink-300 shadow-xs"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-emerald-500 rounded-full border-2 border-white" title="Trực tuyến" />
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-baseline gap-1.5 min-w-0 mb-0">
            <span className="font-jp text-pink-600 shrink-0">こんにちは,</span>
            <span className="truncate">{user?.username || 'Bạn'}</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Lộ trình JLPT {currentLevel} | {stats.studied}/{stats.totalVocab} từ đã học
          </p>
        </div>
      </div>

      {/* ── 2. TOP HERO ROW (HOA VĂN NHẬT BẢN CHUYỂN ĐỘNG CAO CẤP, SÁNG TINH TẾ) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Left 2 Cols: Main Learning Hero Card — Seigaiha + Phú Sĩ + Torii + Mây Kumo trôi + Sakura rơi */}
        <div
          className="lg:col-span-2 rounded-3xl p-6 sm:p-8 relative overflow-hidden border border-pink-200/80 shadow-lotus flex flex-col justify-between gap-6"
          style={{
            background: 'linear-gradient(130deg, #fff5f8 0%, #ffffff 48%, #fff8ec 82%, #eff6ff 100%)'
          }}
        >
          {/* Hoa văn sóng biển Seigaiha + Phong cảnh Phú Sĩ / Torii / Mây trôi / Hoa Anh Đào chuyển động */}
          <svg
            viewBox="0 0 680 300"
            className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover"
            preserveAspectRatio="xMaxYMid slice"
            aria-hidden="true"
          >
            <defs>
              <pattern id="seigaihaPattern" x="0" y="0" width="60" height="30" patternUnits="userSpaceOnUse">
                <path d="M0 30 A30 30 0 0 1 60 30" fill="none" stroke="#f472b6" strokeWidth="1" opacity="0.16" />
                <path d="M8 30 A22 22 0 0 1 52 30" fill="none" stroke="#f472b6" strokeWidth="1" opacity="0.14" />
                <path d="M16 30 A14 14 0 0 1 44 30" fill="none" stroke="#f472b6" strokeWidth="1" opacity="0.12" />
                <path d="M-30 15 A30 30 0 0 1 30 15" fill="none" stroke="#f472b6" strokeWidth="1" opacity="0.12" />
                <path d="M30 15 A30 30 0 0 1 90 15" fill="none" stroke="#f472b6" strokeWidth="1" opacity="0.12" />
              </pattern>
              <linearGradient id="fujiBody" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#dbeafe" stopOpacity="0.14" />
              </linearGradient>
              <radialGradient id="hinomaruSun" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fb7185" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#fda4af" stopOpacity="0.04" />
              </radialGradient>
            </defs>

            {/* Nền sóng Seigaiha dịu mắt */}
            <rect width="680" height="300" fill="url(#seigaihaPattern)" />

            {/* Mặt trời bình minh Hinomaru thở sáng liên tục */}
            <g className="jp-sun-breath">
              <circle cx="565" cy="96" r="62" fill="url(#hinomaruSun)" />
              <circle cx="565" cy="96" r="36" fill="#fda4af" opacity="0.26" />
            </g>

            {/* Núi Phú Sĩ thanh lịch phía chân trời phải */}
            <path d="M395 300 L535 128 L575 128 L715 300 Z" fill="url(#fujiBody)" />
            <path d="M510 158 L535 128 L575 128 L600 158 L578 168 L555 152 L532 168 Z" fill="#ffffff" opacity="0.92" />

            {/* Mây Nhật Bản (Kumo) trôi ngang liên tục */}
            <g className="jp-cloud-1">
              <path d="M440 112 H506 A9 9 0 0 1 506 130 H452 A7 7 0 0 1 452 116" fill="#ffffff" opacity="0.82" />
            </g>
            <g className="jp-cloud-2">
              <path d="M582 162 H650 A8 8 0 0 1 650 178 H592" fill="#ffffff" opacity="0.74" />
            </g>

            {/* Cổng Torii đỏ tinh tế góc dưới phải */}
            <g transform="translate(558, 208)" opacity="0.7">
              <path d="M-8 6 Q40 -4 88 6 L84 14 Q40 6 -4 14 Z" fill="#e11d48" />
              <rect x="4" y="22" width="72" height="6" rx="2" fill="#e11d48" />
              <rect x="16" y="13" width="7" height="78" fill="#be123c" />
              <rect x="57" y="13" width="7" height="78" fill="#be123c" />
              <rect x="36" y="10" width="8" height="14" rx="1" fill="#fbbf24" />
            </g>

            {/* Cành hoa anh đào đung đưa nhẹ theo gió */}
            <g className="jp-branch-sway" opacity="0.85">
              <path d="M680 18 Q620 42 575 34 Q545 29 522 48" fill="none" stroke="#be185d" strokeWidth="2.2" strokeLinecap="round" opacity="0.38" />
              <circle cx="628" cy="34" r="7.5" fill="#fbcfe8" />
              <circle cx="628" cy="34" r="2.3" fill="#db2777" />
              <circle cx="596" cy="40" r="6.5" fill="#f9a8d4" />
              <circle cx="596" cy="40" r="2" fill="#be185d" />
              <circle cx="552" cy="36" r="6" fill="#fbcfe8" />
              <circle cx="526" cy="48" r="5" fill="#f472b6" opacity="0.8" />
            </g>

            {/* 3 cánh hoa anh đào bay rơi lả tả liên tục */}
            <g className="jp-petal-1">
              <ellipse cx="545" cy="48" rx="6" ry="3.2" fill="#f472b6" />
            </g>
            <g className="jp-petal-2">
              <ellipse cx="635" cy="64" rx="5.5" ry="3" fill="#fb7185" />
            </g>
            <g className="jp-petal-3">
              <ellipse cx="485" cy="40" rx="5" ry="2.8" fill="#f9a8d4" />
            </g>
          </svg>

          <div className="relative z-10 space-y-4">
            {/* Lesson Tag Pill */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-pink-200/90 text-pink-700 text-xs font-extrabold shadow-2xs backdrop-blur-xs">
              <SakuraPulse size={14} />
              <span>
                {currentLevel === 'N4' ? `Bài ${selectedLesson || 26} Minna no Nihongo II` :
                 currentLevel === 'N3' ? `Bài ${String(selectedLesson || 1).padStart(2, '0')} Giáo trình N3` :
                 currentLevel === 'N2' ? `Bài ${String(selectedLesson || 1).padStart(2, '0')} Giáo trình N2` :
                 currentLevel === 'N1' ? `Bài ${String(selectedLesson || 1).padStart(2, '0')} Giáo trình N1` :
                 `Bài ${String(selectedLesson || 1).padStart(2, '0')} Minna no Nihongo I`}
              </span>
            </div>

            {/* Title */}
            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-slate-900 tracking-tight leading-snug mb-0 max-w-md">
              Tiếp tục hành trình chinh phục cấp độ {currentLevel}
            </h2>

            {/* Progress line */}
            <div className="max-w-md space-y-2">
              <div className="flex justify-between text-xs text-slate-600 font-semibold">
                <span>Tiến độ từ vựng</span>
                <span className="font-extrabold text-pink-600">
                  {stats.studied}/{stats.totalVocab} từ ({Math.round((stats.studied / Math.max(1, stats.totalVocab)) * 100)}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-white/90 border border-pink-100 overflow-hidden p-0.5 shadow-inner">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 transition-all duration-500"
                  style={{ width: `${Math.max(2, Math.min(100, (stats.studied / Math.max(1, stats.totalVocab)) * 100))}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 relative z-10">
            <button
              type="button"
              onClick={function () {
                if (currentLevel === 'N4' && (!selectedLesson || selectedLesson < 26)) {
                  setSelectedLesson(26);
                } else if (!selectedLesson) {
                  setSelectedLesson(1);
                }
                setActiveTab('lessons');
              }}
              className="min-h-[44px] px-5 bg-gradient-to-r from-pink-600 to-rose-500 hover:brightness-105 border-b-2 border-rose-800 text-white font-bold text-xs sm:text-sm shadow-sm flex items-center gap-2 transition-all active:translate-y-0.5 cursor-pointer"
            >
              <Play size={15} fill="white" />
              <span>Học bài {selectedLesson || (currentLevel === 'N4' ? 26 : 1)}</span>
            </button>

            <button
              type="button"
              onClick={function () {
                askAi('explain_vocab', { word: currentHourlyWord.kanji || currentHourlyWord.kana, lesson_title: `Cấp độ ${currentLevel}` }, `Trợ Lý AI: Cấp độ ${currentLevel}`);
              }}
              className="min-h-[44px] px-4 bg-white/95 hover:bg-white text-slate-800 font-bold text-xs sm:text-sm border border-pink-200/90 shadow-2xs flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Sparkles size={15} className="text-pink-600" />
              <span>Hỏi AI Sensei</span>
            </button>
          </div>
        </div>

        {/* Right 1 Col: Chuỗi & Mục Tiêu Hôm Nay (Nâng cấp hoạt ảnh cao cấp) */}
        <div className="ui-card p-5 sm:p-6 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br from-pink-100/70 to-amber-100/50 blur-2xl" aria-hidden="true" />
          <div className="relative z-10">
            <div className="flex justify-between items-center mb-3.5">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-600 flex items-center justify-center">
                  <Target size={15} />
                </span>
                <h3 className="font-extrabold text-sm text-slate-900 tracking-tight mb-0">
                  Chuỗi &amp; Mục tiêu hôm nay
                </h3>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] border ${
                isTargetMet
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200/80'
              }`}>
                {isTargetMet ? 'Đạt chỉ tiêu' : `${progressPercent}%`}
              </span>
            </div>

            {/* Vòng tròn tiến độ SVG mượt không tràn chữ & thẻ Chuỗi ngày có hoạt ảnh */}
            <div className="flex items-center gap-3.5 my-2">
              <div className="relative w-[82px] h-[82px] shrink-0 flex items-center justify-center">
                <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90" aria-hidden="true">
                  <defs>
                    <linearGradient id="goalRingGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor={isTargetMet ? '#10b981' : '#ec4899'} />
                      <stop offset="100%" stopColor={isTargetMet ? '#14b8a6' : '#f59e0b'} />
                    </linearGradient>
                  </defs>
                  <circle cx="42" cy="42" r="35" fill="none" stroke="#fce7f3" strokeWidth="6.5" />
                  <circle
                    cx="42"
                    cy="42"
                    r="35"
                    fill="none"
                    stroke="url(#goalRingGrad)"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 35}
                    strokeDashoffset={(2 * Math.PI * 35) * (1 - progressPercent / 100)}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="inline-flex items-baseline whitespace-nowrap">
                    <span className="text-base font-black text-slate-900 leading-none">{todayWords}</span>
                    <span className="text-[11px] font-bold text-slate-400 leading-none">/{targetWords}</span>
                  </div>
                </div>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className={`relative overflow-hidden flex items-center gap-2 px-3 py-2 rounded-2xl border ${
                  (gamification?.current_streak || 0) > 0
                    ? 'bg-gradient-to-r from-amber-50 via-orange-50/70 to-rose-50/60 border-amber-200/80'
                    : 'bg-slate-50 border-slate-200/80'
                }`}>
                  {(gamification?.current_streak || 0) > 0 && (
                    <span className="pointer-events-none absolute inset-y-0 w-9 bg-white/40 skew-x-[-20deg] jp-anim-shimmer z-0" aria-hidden="true" />
                  )}
                  <div className="relative z-10 flex items-center gap-2 min-w-0">
                    <AnimatedStreakFlame active={(gamification?.current_streak || 0) > 0} />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 leading-tight">
                        {(gamification?.current_streak || 0) > 0
                          ? `Chuỗi ${gamification.current_streak} ngày`
                          : 'Bắt đầu chuỗi mới'}
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium truncate">
                        {isTargetMet
                          ? 'Đã giữ vững chuỗi hôm nay'
                          : `Cần thêm ${Math.max(0, targetWords - todayWords)} từ hôm nay`}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bộ chọn chỉ tiêu ngày gọn gàng theo chuẩn .ui-seg-group */}
            <div className="mt-3 pt-3 border-t border-pink-100/70">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Chỉ tiêu mỗi ngày
                </span>
                <span className="text-[11px] font-extrabold text-rose-600">
                  {targetWords} từ/ngày
                </span>
              </div>
              <div className="ui-seg-group w-full grid grid-cols-5">
                {[5, 10, 15, 20, 30].map(function (num) {
                  const isSelected = targetWords === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={function () {
                        if (setDailyTarget) setDailyTarget(num);
                      }}
                      className={`ui-seg-btn justify-center px-1 py-1 text-[11px] ${isSelected ? 'ui-seg-btn-active' : ''}`}
                    >
                      {num} từ
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 7 Days of the week target tracking (T2 đến CN) */}
          <div className="relative z-10 pt-3 border-t border-pink-100/70 mt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Tiến độ 7 ngày tuần này
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                T2 đến CN
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
              {weekDays.map(function (day) {
                const count = day.isToday
                  ? todayWords
                  : ((gamification?.daily_study_counts && gamification.daily_study_counts[day.dateStr]) || 0);
                const isMet = count >= targetWords;

                return (
                  <div key={day.shortName} className="flex flex-col items-center gap-1">
                    <div
                      className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
                        day.isToday
                          ? isMet
                            ? 'bg-gradient-to-tr from-emerald-500 to-teal-500 text-white shadow-sm ring-4 ring-emerald-100 scale-105'
                            : 'bg-rose-50 text-rose-700 border-2 border-rose-500 ring-4 ring-rose-100/80 scale-105 font-black text-xs'
                          : day.isPast
                          ? isMet
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-300 shadow-2xs'
                            : 'bg-rose-50/70 text-rose-400 border border-rose-200/80'
                          : 'bg-slate-50 text-slate-300 border border-slate-200/80'
                      }`}
                      title={
                        day.isToday
                          ? isMet
                            ? `Hôm nay: Đã hoàn thành (${count}/${targetWords} từ)`
                            : `Hôm nay: Đang học (${count}/${targetWords} từ)`
                          : day.isPast
                          ? isMet
                            ? `${day.fullName} (${day.dayNum}): Đạt chỉ tiêu (${count}/${targetWords} từ)`
                            : `${day.fullName} (${day.dayNum}): Chưa đạt (${count}/${targetWords} từ)`
                          : `${day.fullName} (${day.dayNum}): Sắp tới`
                      }
                    >
                      {day.isToday && !isMet && (
                        <span className="absolute inset-0 rounded-full border border-rose-400 jp-anim-ripple pointer-events-none" aria-hidden="true" />
                      )}
                      {day.isToday ? (
                        isMet ? (
                          <Check size={14} className="stroke-[3]" />
                        ) : (
                          <span className="text-[11px] font-black">{count}</span>
                        )
                      ) : day.isPast ? (
                        isMet ? (
                          <Check size={13} className="stroke-[3]" />
                        ) : (
                          <X size={12} className="stroke-[2.5]" />
                        )
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                      )}
                    </div>

                    <div className="flex flex-col items-center">
                      <span
                        className={`text-[10px] tracking-tight ${
                          day.isToday ? 'text-rose-600 font-black' : 'text-slate-600 font-bold'
                        }`}
                      >
                        {day.shortName}
                      </span>
                      <span className="text-[9px] text-slate-400 font-medium">
                        {day.dayNum}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── AI SENSEI LEARNING COACH (GỌN 1 HÀNG THANH LỊCH + HOA VĂN SÓNG CHUYỂN ĐỘNG) ── */}
      <div
        className="relative overflow-hidden rounded-2xl border border-rose-200/85 shadow-sm px-4 py-3.5 sm:px-5 sm:py-4"
        style={{ background: 'linear-gradient(125deg, #ffffff 0%, #fff7fa 58%, #fffaf2 100%)' }}
      >
        <svg
          viewBox="0 0 600 120"
          className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-55"
          preserveAspectRatio="xMaxYMid slice"
          aria-hidden="true"
        >
          <defs>
            <pattern id="coachSeigaiha" x="0" y="0" width="44" height="22" patternUnits="userSpaceOnUse">
              <path d="M0 22 A22 22 0 0 1 44 22" fill="none" stroke="#fda4af" strokeWidth="0.9" opacity="0.28" />
            </pattern>
          </defs>
          <g className="jp-anim-seigaiha">
            <rect width="640" height="120" fill="url(#coachSeigaiha)" />
          </g>
        </svg>

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-3.5">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <AnimatedAiCoachMascot size="md" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight">
                  Gợi ý từ AI Sensei
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-rose-200 text-rose-700 font-bold text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{currentLevel}</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 mb-0 line-clamp-1 sm:line-clamp-2">
                {stats.needsReview > 0
                  ? `Bạn có ${stats.needsReview} từ cần ôn trong Sổ tay. Ôn nhanh 3 phút để nhớ bền hơn.`
                  : `Đang có ${stats.mastered} từ thành thạo. Thử luyện gõ Kana hoặc nghe hội thoại hôm nay.`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full md:w-auto">
            <button
              type="button"
              onClick={function () { setActiveTab(stats.needsReview > 0 ? 'notebook' : 'practice'); }}
              className="flex-1 md:flex-initial min-h-[38px] px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:brightness-105 text-white text-xs font-extrabold shadow-sm transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
            >
              {stats.needsReview > 0 ? 'Ôn từ ngay' : 'Luyện gõ'}
            </button>
            <button
              type="button"
              onClick={function () {
                askAi(
                  'free_question',
                  {
                    stats,
                    message: `Tôi hiện đã học ${stats.studied} từ, thành thạo ${stats.mastered} từ, cần ôn ${stats.needsReview} từ. Hãy cho tôi lộ trình ôn thi JLPT ${currentLevel} tối ưu nhất.`
                  },
                  `Lộ trình JLPT ${currentLevel}`
                );
              }}
              className="flex-1 md:flex-initial min-h-[38px] px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap"
            >
              Hỏi lộ trình
            </button>
          </div>
        </div>
      </div>

      {/* ── 3. MIDDLE ROW: 4 STATS CARDS VỚI 4 ICON HOẠT ẢNH ĐỘC QUYỀN ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Stat 1: Từ đã học */}
        <button
          type="button"
          onClick={function () { setActiveTab('lessons'); }}
          className="ui-card-interactive p-5 text-left cursor-pointer group"
        >
          <div className="mb-3.5 group-hover:scale-105 transition-transform duration-200">
            <AnimatedVocabScrollIcon />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
            {stats.studied}
          </div>
          <div className="text-xs font-extrabold text-slate-800 mt-1.5">Từ đã học</div>
          <span className="text-[11px] text-slate-500 font-semibold mt-0.5 block">Trên {stats.totalVocab} từ cấp {currentLevel}</span>
        </button>

        {/* Stat 2: Thành thạo */}
        <button
          type="button"
          onClick={function () { setActiveTab('notebook'); }}
          className="ui-card-interactive p-5 text-left cursor-pointer group"
        >
          <div className="mb-3.5 group-hover:scale-105 transition-transform duration-200">
            <AnimatedMasterCrestIcon />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
            {stats.mastered}
          </div>
          <div className="text-xs font-extrabold text-slate-800 mt-1.5">Thành thạo</div>
          <span className="text-[11px] text-emerald-700 font-bold mt-0.5 block">
            {stats.studied > 0 ? Math.round((stats.mastered / stats.studied) * 100) : 0}% hoàn thành
          </span>
        </button>

        {/* Stat 3: Cần ôn lại */}
        <button
          type="button"
          onClick={function () { setActiveTab('notebook'); }}
          className="ui-card-interactive p-5 text-left cursor-pointer group"
        >
          <div className="mb-3.5 group-hover:scale-105 transition-transform duration-200">
            <AnimatedReviewLanternIcon />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
            {stats.needsReview}
          </div>
          <div className="text-xs font-extrabold text-slate-800 mt-1.5">Cần ôn lại</div>
          <span className="text-[11px] text-rose-600 font-bold mt-0.5 block">Ôn ngay trong Sổ tay</span>
        </button>

        {/* Stat 4: Kanji */}
        <button
          type="button"
          onClick={function () { setActiveTab('kanji'); }}
          className="ui-card-interactive p-5 text-left cursor-pointer group"
        >
          <div className="mb-3.5 group-hover:scale-105 transition-transform duration-200">
            <AnimatedKanjiBrushIcon />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
            {stats.totalKanji}
          </div>
          <div className="text-xs font-extrabold text-slate-800 mt-1.5">Kanji {currentLevel}</div>
          <span className="text-[11px] text-pink-700 font-bold mt-0.5 block">Hán tự thông dụng</span>
        </button>
      </div>

      {/* ── 4. BOTTOM ROW: TỪ VỰNG THEO GIỜ + LUYỆN TẬP NHANH ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Từ vựng theo giờ (Lotus Pink Gradient Card) */}
        <div className="rounded-3xl bg-gradient-to-br from-pink-600 via-rose-600 to-fuchsia-700 text-white p-6 sm:p-7 shadow-lotus-lg flex flex-col justify-between relative overflow-hidden">
          <div className="absolute right-0 bottom-0 text-white/10 font-jp font-black text-8xl pointer-events-none select-none -mr-4 -mb-4" aria-hidden="true">
            時
          </div>

          <div>
            <div className="flex justify-between items-center mb-3">
              <div className="flex items-center gap-1.5">
                <Clock size={14} className="text-pink-100" />
                <span className="text-[11px] font-black text-pink-100 uppercase tracking-wider">
                  TỪ THEO GIỜ - CẤP ĐỘ {currentLevel}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Đổi sang từ vựng khác ngẫu nhiên"
                  onClick={function () {
                    sounds.playFlip();
                    setManualOffset(function (prev) { return prev + 1; });
                  }}
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
                  title="Đổi sang từ vựng khác ngẫu nhiên"
                >
                  <RotateCw size={14} />
                </button>
                <button
                  type="button"
                  aria-label="Nghe phát âm chuẩn Tokyo"
                  onClick={function () { speakJapanese(currentHourlyWord.kanji, currentHourlyWord.kana || currentHourlyWord.clean_kana); }}
                  className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
                  title="Nghe phát âm chuẩn Tokyo"
                >
                  <Volume2 size={15} />
                </button>
              </div>
            </div>

            <div className="my-3 flex justify-center">
              <FuriganaWord
                kanji={currentHourlyWord.kanji}
                kana={currentHourlyWord.kana || currentHourlyWord.clean_kana}
                romaji={currentHourlyWord.romaji}
                showRomaji={true}
                size="4xl"
                kanjiClassName="text-white"
                furiganaClassName="text-pink-100"
                romajiClassName="text-pink-100/90 font-mono"
              />
            </div>
            <p className="text-xs text-white font-medium bg-black/20 p-2.5 rounded-xl backdrop-blur-sm mt-2 text-center">
              Ý nghĩa: <strong>{currentHourlyWord.vietnamese || currentHourlyWord.clean_vietnamese || currentHourlyWord.meaning}</strong>
            </p>
          </div>

          <button
            type="button"
            onClick={function () { askAi('explain_vocab', currentHourlyWord, `AI Phân Tích: ${currentHourlyWord.kanji || currentHourlyWord.kana}`); }}
            className="w-full min-h-[44px] mt-4 py-2.5 rounded-xl bg-white text-pink-700 font-extrabold text-xs shadow-md hover:bg-pink-50 flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer"
          >
            <Sparkles size={14} className="text-pink-600" />
            <span>AI giải thích nguồn gốc & ngữ cảnh</span>
          </button>
        </div>

        {/* Right 2 Cols: Luyện tập nhanh */}
        <div className="lg:col-span-2 ui-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 tracking-tight mb-4">
              Luyện tập nhanh
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Option 1: Flashcard 3D */}
              <button
                type="button"
                onClick={function () { setActiveTab('flashcard'); }}
                className="p-4 rounded-2xl border border-purple-100 bg-purple-50/40 hover:bg-purple-50 hover:border-purple-300 hover:shadow-sm cursor-pointer transition-all duration-200 group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white shadow-sm flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Layers size={18} />
                </div>
                <h4 className="font-extrabold text-xs text-slate-900 mb-0.5">Flashcard 3D</h4>
                <p className="text-[11px] text-slate-600 mb-0 leading-snug">Lật thẻ 2 chiều có phát âm</p>
              </button>

              {/* Option 2: Trắc nghiệm */}
              <button
                type="button"
                onClick={function () { setActiveTab('quiz'); }}
                className="p-4 rounded-2xl border border-emerald-100 bg-emerald-50/40 hover:bg-emerald-50 hover:border-emerald-300 hover:shadow-sm cursor-pointer transition-all duration-200 group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <CheckSquare size={18} />
                </div>
                <h4 className="font-extrabold text-xs text-slate-900 mb-0.5">Trắc nghiệm</h4>
                <p className="text-[11px] text-slate-600 mb-0 leading-snug">Đề thi 4 lựa chọn ABCD</p>
              </button>

              {/* Option 3: Luyện gõ */}
              <button
                type="button"
                onClick={function () { setActiveTab('practice'); }}
                className="p-4 rounded-2xl border border-blue-100 bg-blue-50/40 hover:bg-blue-50 hover:border-blue-300 hover:shadow-sm cursor-pointer transition-all duration-200 group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 text-white shadow-sm flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Keyboard size={18} />
                </div>
                <h4 className="font-extrabold text-xs text-slate-900 mb-0.5">Luyện gõ</h4>
                <p className="text-[11px] text-slate-600 mb-0 leading-snug">Gõ Romaji sang Kana</p>
              </button>

              {/* Option 4: Luyện nghe Choukai */}
              <button
                type="button"
                onClick={function () { setActiveTab('listening'); }}
                className="p-4 rounded-2xl border border-rose-100 bg-rose-50/40 hover:bg-rose-50 hover:border-rose-300 hover:shadow-sm cursor-pointer transition-all duration-200 group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-sm flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <Headphones size={18} />
                </div>
                <h4 className="font-extrabold text-xs text-slate-900 mb-0.5">Luyện nghe</h4>
                <p className="text-[11px] text-slate-600 mb-0 leading-snug">Hội thoại thực tế giọng Tokyo</p>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-pink-100/80 mt-4 flex flex-wrap justify-between items-center gap-2 text-xs text-slate-600">
            <span>Muốn ôn tập trợ từ hoặc mini-game nối từ?</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={function () { setActiveTab('forum'); }}
                className="text-slate-600 font-bold hover:text-pink-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Newspaper size={13} />
                <span>Diễn đàn & Tin tức</span>
              </button>
              <button
                type="button"
                onClick={function () { setActiveTab('wordmatch'); }}
                className="text-pink-700 font-extrabold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>Chơi Nối từ</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
