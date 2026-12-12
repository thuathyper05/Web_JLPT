import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import KanjiRoadmap from '../components/KanjiRoadmap.jsx';
import StudyHero from '../components/StudyHero.jsx';
import StudyTabs from '../components/StudyTabs.jsx';
import DailyPlanCard from '../components/DailyPlanCard.jsx';
import KanjiStudyMethod from '../components/KanjiStudyMethod.jsx';
import { kanjiService, speakJapanese } from '../services/api';
import { sounds } from '../services/sounds';
import { KANJI_TOPICS, getKanjiMnemonicInfo, TOPIC_STYLES } from '../data/kanjiTopics.js';
import { generateKanjiQuiz, generateJlptMockExam } from '../services/kanjiQuizGenerator.js';
import KanjiStrokeCanvas from '../components/KanjiStrokeCanvas.jsx';
import KanjiFlashcardMode from '../components/KanjiFlashcardMode.jsx';
import KanjiWritingStudio from '../components/KanjiWritingStudio.jsx';
import ConfusingKanjiStudio from '../components/ConfusingKanjiStudio.jsx';
import KanjiSpeedBlitz from '../components/KanjiSpeedBlitz.jsx';
import {
  PenTool,
  Search,
  Volume2,
  Sparkles,
  X,
  BookOpen,
  RotateCcw,
  Compass,
  Layers,
  ListChecks,
  CheckCircle2,
  XCircle,
  Trophy,
  Award,
  Hash,
  Calendar,
  Users,
  Activity,
  Building,
  Filter,
  Flame,
  Check,
  ChevronRight,
  GraduationCap,
  Timer,
  Edit3,
  GitCompare,
  Zap
  ,Lightbulb
} from 'lucide-react';

const TOPIC_ICON_MAP = {
  Hash: Hash,
  Calendar: Calendar,
  Users: Users,
  Compass: Compass,
  Activity: Activity,
  Building: Building,
  Sparkles: Sparkles
};

export default function KanjiPage() {
  const { currentLevel, askAi, guestProgress, recordWordProgress } = useApp();

  // Dữ liệu Kanji từ API
  const [kanjiList, setKanjiList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Chế độ xem: 'vault' (mặc định), 'writing', 'roadmap', 'practice', 'flashcard', 'blitz', 'confusing', 'method'
  const [activeTab, setActiveTab] = useState('vault');

  // Bộ lọc & Tìm kiếm trong Kho chữ Hán (Vault)
  const [search, setSearch] = useState('');
  const [selectedTopicFilter, setSelectedTopicFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('default');

  // Modal chi tiết chữ Hán
  const [selectedKanji, setSelectedKanji] = useState(null);
  const [exampleResult, setExampleResult] = useState(null);
  const [detailModalTab, setDetailModalTab] = useState('mnemonic');

  // Trạng thái bài tập & thi thử JLPT
  const [quizState, setQuizState] = useState('setup');
  const [quizSettings, setQuizSettings] = useState({
    count: 10,
    topicId: 'all',
    mode: 'all'
  });
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [isMockExam, setIsMockExam] = useState(false);

  const activeLevel = currentLevel || 'N5';
  const exampleKey = selectedKanji ? selectedKanji.level + ':' + selectedKanji.kanji : '';
  const examples = exampleResult?.key === exampleKey ? exampleResult.examples : null;

  useEffect(() => {
    if (!selectedKanji) return;
    const { kanji, level } = selectedKanji;
    const controller = new AbortController();
    kanjiService.getExamples(kanji, level, controller.signal)
      .then(({ data }) => {
        if (!controller.signal.aborted) setExampleResult({ key: exampleKey, examples: data.examples });
      })
      .catch(() => {
        if (!controller.signal.aborted) setExampleResult({ key: exampleKey, examples: selectedKanji.examples || [], failed: true });
      });
    return () => controller.abort();
  }, [selectedKanji, exampleKey]);

  // Tải danh sách Kanji theo cấp độ hiện tại
  useEffect(function () {
    let isMounted = true;
    setSearch('');
    setSelectedTopicFilter('all');
    setStatusFilter('all');
    setKanjiList([]);
    async function fetchKanji() {
      setLoading(true);
      try {
        const res = await kanjiService.getKanji({ level: activeLevel });
        const list = Array.isArray(res.data) ? res.data : (Array.isArray(res) ? res : []);
        if (isMounted) {
          setKanjiList(list);
        }
      } catch (err) {
        console.error('Fetch kanji error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchKanji();
    return function () {
      isMounted = false;
    };
  }, [activeLevel]);

  // Lấy trạng thái của Kanji
  function getKanjiStatus(item) {
    if (!item) return 'unlearned';
    const keyWithId = item.id ? String(item.id) : null;
    const keyWithChar = 'kanji_' + item.kanji;
    const safeProgress = guestProgress && typeof guestProgress === 'object' ? guestProgress : {};

    const progressEntry = (keyWithId && safeProgress[keyWithId]) || safeProgress[keyWithChar] || safeProgress[item.kanji];
    if (progressEntry && progressEntry.status) {
      return progressEntry.status;
    }
    return 'unlearned';
  }

  // Thống kê & Chỉ số sẵn sàng thi đậu JLPT
  const stats = useMemo(function () {
    const total = kanjiList.length;
    let masteredCount = 0;
    let reviewCount = 0;

    for (let i = 0; i < kanjiList.length; i++) {
      const st = getKanjiStatus(kanjiList[i]);
      if (st === 'mastered') masteredCount++;
      else if (st === 'needs_review') reviewCount++;
    }

    const unlearnedCount = Math.max(0, total - masteredCount - reviewCount);
    const masteryRate = total > 0 ? Math.round((masteredCount / total) * 100) : 0;

    let readinessGrade = 'Khởi động';
    let readinessColor = 'text-rose-600 bg-rose-50 border-rose-200';
    if (masteryRate >= 80) {
      readinessGrade = 'Vững vàng đỗ cao';
      readinessColor = 'text-emerald-700 bg-emerald-50 border-emerald-200';
    } else if (masteryRate >= 50) {
      readinessGrade = 'Đạt chuẩn cơ bản';
      readinessColor = 'text-amber-700 bg-amber-50 border-amber-200';
    }

    return {
      total: total,
      mastered: masteredCount,
      review: reviewCount,
      unlearned: unlearnedCount,
      rate: masteryRate,
      grade: readinessGrade,
      badgeClass: readinessColor
    };
  }, [kanjiList, guestProgress]);

  // Danh sách đã lọc và sắp xếp
  const filteredKanjiList = useMemo(function () {
    let result = kanjiList.slice();

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter(function (item) {
        if (!item) return false;
        return (
          (item.kanji && item.kanji.includes(q)) ||
          (item.han_viet && item.han_viet.toLowerCase().includes(q)) ||
          (item.meaning && item.meaning.toLowerCase().includes(q)) ||
          (item.onyomi && item.onyomi.toLowerCase().includes(q)) ||
          (item.kunyomi && item.kunyomi.toLowerCase().includes(q))
        );
      });
    }

    if (selectedTopicFilter !== 'all') {
      const topicObj = KANJI_TOPICS.find(function (t) {
        return t.id === selectedTopicFilter;
      });
      if (topicObj && topicObj.chars) {
        result = result.filter(function (item) {
          return topicObj.chars.indexOf(item.kanji) !== -1;
        });
      }
    }

    if (statusFilter !== 'all') {
      result = result.filter(function (item) {
        return getKanjiStatus(item) === statusFilter;
      });
    }

    if (sortBy === 'strokes_asc') {
      result.sort(function (a, b) {
        return (a.stroke_count || a.stroke || 1) - (b.stroke_count || b.stroke || 1);
      });
    } else if (sortBy === 'strokes_desc') {
      result.sort(function (a, b) {
        return (b.stroke_count || b.stroke || 1) - (a.stroke_count || a.stroke || 1);
      });
    } else if (sortBy === 'han_viet') {
      result.sort(function (a, b) {
        return (a.han_viet || '').localeCompare(b.han_viet || '', 'vi');
      });
    }

    return result;
  }, [kanjiList, search, selectedTopicFilter, statusFilter, sortBy, guestProgress]);

  // Thống kê từng chủ đề
  const topicStats = useMemo(function () {
    const map = {};
    for (let t = 0; t < KANJI_TOPICS.length; t++) {
      const topic = KANJI_TOPICS[t];
      const charsInLevel = kanjiList.filter(function (k) {
        return topic.chars.indexOf(k.kanji) !== -1;
      });

      let mastered = 0;
      let review = 0;
      for (let c = 0; c < charsInLevel.length; c++) {
        const st = getKanjiStatus(charsInLevel[c]);
        if (st === 'mastered') mastered++;
        else if (st === 'needs_review') review++;
      }

      const totalChars = charsInLevel.length;
      const percent = totalChars > 0 ? Math.round((mastered / totalChars) * 100) : 0;

      map[topic.id] = {
        total: totalChars,
        mastered: mastered,
        review: review,
        percent: percent,
        items: charsInLevel
      };
    }
    return map;
  }, [kanjiList, guestProgress]);

  function openDetail(item) {
    sounds.playFlip();
    setSelectedKanji(item);
    setDetailModalTab('mnemonic');
    speakJapanese(item.kanji);
  }

  function handleMarkStatus(item, newStatus) {
    if (!item) return;
    const wordKey = item.id ? item.id : 'kanji_' + item.kanji;
    if (newStatus === 'mastered') {
      sounds.playCorrect();
    } else {
      sounds.playFlip();
    }
    if (typeof recordWordProgress === 'function') {
      recordWordProgress(wordKey, newStatus);
    }
  }

  function handleStartQuiz(customTopicId, forceExam) {
    sounds.playFlip();
    const targetTopicId = customTopicId || quizSettings.topicId;

    let questions = [];
    if (forceExam) {
      setIsMockExam(true);
      questions = generateJlptMockExam(kanjiList, 15);
    } else {
      setIsMockExam(false);
      let targetTopicChars = null;
      if (targetTopicId !== 'all') {
        const topicObj = KANJI_TOPICS.find(function (t) {
          return t.id === targetTopicId;
        });
        if (topicObj) {
          targetTopicChars = topicObj.chars;
        }
      }

      questions = generateKanjiQuiz(kanjiList, {
        count: quizSettings.count,
        topicChars: targetTopicChars,
        quizMode: quizSettings.mode
      });
    }

    if (questions.length === 0) {
      alert('Không đủ dữ liệu Kanji để tạo bài tập cho cấu hình này. Hãy chọn thêm chủ đề hoặc cấp độ khác.');
      return;
    }

    setQuizQuestions(questions);
    setQuizIndex(0);
    setSelectedAnswer(null);
    setIsAnswerSubmitted(false);
    setQuizScore(0);
    setQuizState('playing');
    setActiveTab('practice');
  }

  function handleSelectAnswer(option) {
    if (isAnswerSubmitted) return;

    const currentQ = quizQuestions[quizIndex];
    if (!currentQ) return;

    setSelectedAnswer(option);
    setIsAnswerSubmitted(true);

    const isCorrect = option === currentQ.correctAnswer;
    if (isCorrect) {
      sounds.playCorrect();
      setQuizScore(function (prev) {
        return prev + 1;
      });
      if (currentQ.targetItem) {
        handleMarkStatus(currentQ.targetItem, 'mastered');
      }
    } else {
      sounds.playWrong();
      if (currentQ.targetItem) {
        handleMarkStatus(currentQ.targetItem, 'needs_review');
      }
    }
  }

  function handleNextQuestion() {
    sounds.playFlip();
    if (quizIndex < quizQuestions.length - 1) {
      setQuizIndex(function (prev) {
        return prev + 1;
      });
      setSelectedAnswer(null);
      setIsAnswerSubmitted(false);
    } else {
      sounds.playLevelUp();
      setQuizState('result');
    }
  }

  function handleJumpToTopicVault(topicId) {
    setSelectedTopicFilter(topicId);
    setStatusFilter('all');
    setSearch('');
    setActiveTab('vault');
    sounds.playFlip();
  }

  const selectedKanjiMnemonic = useMemo(function () {
    if (!selectedKanji) return null;
    return getKanjiMnemonicInfo(selectedKanji.kanji, selectedKanji.han_viet, selectedKanji.meaning);
  }, [selectedKanji]);

  const isPracticeGroup = activeTab === 'practice' || activeTab === 'flashcard' || activeTab === 'blitz' || activeTab === 'confusing';

  return (
    <div className="space-y-4 sm:space-y-5 max-w-6xl mx-auto pb-20 page-reveal">
      {/* ════════════════════ 1. HEADER ĐỒNG BỘ MẪU ẢNH 3 ════════════════════ */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
            Chữ Hán Kanji {activeLevel}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            {stats.total} chữ | Đã thuộc {stats.mastered} | Cần ôn {stats.review}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs font-extrabold text-slate-800">
            <GraduationCap size={14} className="text-pink-600" />
            <span>{stats.grade} | {stats.rate}%</span>
          </span>
          <button
            type="button"
            onClick={function () {
              sounds.playFlip();
              setActiveTab(activeTab === 'method' ? 'vault' : 'method');
            }}
            className={'min-h-[34px] px-3 border text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer ' + (activeTab === 'method' ? 'bg-pink-600 text-white border-pink-600' : 'bg-white text-slate-700 border-slate-200 hover:border-pink-300')}
          >
            <Lightbulb size={13} />
            <span>Mẹo nhớ</span>
          </button>
        </div>
      </div>

      {/* Thanh 4 tab chính gọn nhẹ */}
      <div className="ui-card p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg overflow-x-auto no-scrollbar max-w-full">
            {[
              { id: 'vault', label: 'Kho Hán tự', icon: Layers, count: kanjiList.length },
              { id: 'writing', label: 'Tập viết', icon: Edit3 },
              { id: 'roadmap', label: 'Lộ trình', icon: Compass },
              { id: 'practice', label: 'Luyện tập', icon: ListChecks }
            ].map(function (tabItem) {
              const TabIcon = tabItem.icon;
              const isSelected = tabItem.id === 'practice' ? isPracticeGroup : activeTab === tabItem.id;
              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={function () {
                    sounds.playFlip();
                    setActiveTab(tabItem.id);
                  }}
                  className={
                    'min-h-[34px] px-3 py-1 text-xs font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer ' +
                    (isSelected
                      ? 'bg-white text-pink-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900')
                    }
                  >
                    <TabIcon size={14} className={isSelected ? 'text-pink-600' : 'text-slate-400'} />
                    <span>{tabItem.label}</span>
                    {tabItem.count !== undefined && (
                      <span className={'px-1.5 py-0.5 rounded-md text-[10px] font-black ' + (isSelected ? 'bg-pink-100 text-pink-700' : 'bg-white/80 text-slate-500')}>
                        {tabItem.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Sub-bar khi đang ở khu vực Luyện tập */}
            {isPracticeGroup && (
              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'practice', label: 'Đề thi JLPT', icon: GraduationCap },
                  { id: 'flashcard', label: 'Flashcard 3D', icon: Sparkles },
                  { id: 'blitz', label: 'Phản xạ 60s', icon: Zap },
                  { id: 'confusing', label: 'Chữ dễ nhầm', icon: GitCompare }
                ].map(function (sub) {
                  const SubIcon = sub.icon;
                  const activeSub = activeTab === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={function () {
                        sounds.playFlip();
                        setActiveTab(sub.id);
                      }}
                      className={
                        'min-h-[36px] px-3 py-1 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ' +
                        (activeSub
                          ? 'bg-pink-600 text-white border-pink-600 shadow-xs'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-pink-300 hover:text-pink-700')
                      }
                    >
                      <SubIcon size={13} />
                      <span>{sub.label}</span>
                    </button>
                  );
                })}
            </div>
          )}
      </div>

      {activeTab === 'method' && (
        <KanjiStudyMethod
          level={activeLevel}
          onGo={function (id) {
            sounds.playFlip();
            setActiveTab(id);
          }}
        />
      )}

      {/* ════════════════════ TAB 1: LỘ TRÌNH HÁN TỰ (ROADMAP) ════════════════════ */}
      {activeTab === 'roadmap' && (
        <KanjiRoadmap
          topics={KANJI_TOPICS}
          topicStats={topicStats}
          topicStyles={TOPIC_STYLES}
          iconMap={TOPIC_ICON_MAP}
          level={activeLevel}
          getKanjiStatus={getKanjiStatus}
          onOpenDetail={openDetail}
          onVault={handleJumpToTopicVault}
          onQuiz={function (topicId) {
            setQuizSettings(function (prev) {
              return { ...prev, topicId: topicId };
            });
            handleStartQuiz(topicId, false);
          }}
          onGo={function (id) {
            sounds.playFlip();
            setActiveTab(id);
          }}
        />
      )}

      {/* ════════════════════ TAB 2: KHO HÁN TỰ (VAULT) ════════════════════ */}
      {activeTab === 'vault' && (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl bg-white border border-pink-100 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm kiếm Kanji, Hán Việt, On, Kun, nghĩa..."
                  value={search}
                  onChange={function (e) { setSearch(e.target.value); }}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-pink-200 text-xs focus:outline-none focus:ring-2 focus:ring-pink-500 bg-pink-50/30 focus:bg-white transition-all"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 hidden sm:inline">Sắp xếp:</span>
                <select
                  value={sortBy}
                  onChange={function (e) { setSortBy(e.target.value); }}
                  className="px-3 py-2 rounded-xl border border-pink-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-pink-400 cursor-pointer"
                >
                  <option value="default">Thứ tự bài học</option>
                  <option value="strokes_asc">Số nét (Ít đến Nhiều)</option>
                  <option value="strokes_desc">Số nét (Nhiều đến Ít)</option>
                  <option value="han_viet">Âm Hán Việt (A - Z)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
              <div className="ui-seg-group no-scrollbar">
                {[
                  { id: 'all', label: 'Tất cả (' + kanjiList.length + ')' },
                  { id: 'mastered', label: 'Đã thuộc (' + stats.mastered + ')' },
                  { id: 'needs_review', label: 'Cần ôn (' + stats.review + ')' },
                  { id: 'unlearned', label: 'Chưa học (' + stats.unlearned + ')' }
                ].map(function (btn) {
                  const isSelected = statusFilter === btn.id;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={function () { setStatusFilter(btn.id); }}
                      className={isSelected ? 'ui-seg-btn-active' : 'ui-seg-btn'}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>

              <div className="w-full sm:w-auto flex items-center gap-1.5">
                <select
                  value={selectedTopicFilter}
                  onChange={function (e) { setSelectedTopicFilter(e.target.value); }}
                  className="min-h-[34px] px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-pink-400 cursor-pointer"
                >
                  <option value="all">Tất cả chủ đề</option>
                  {KANJI_TOPICS.map(function (t) {
                    return (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-20 text-center ui-card space-y-3">
              <div className="w-9 h-9 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-400">Đang tải dữ liệu Hán tự {activeLevel}...</p>
            </div>
          ) : filteredKanjiList.length === 0 ? (
            <div className="p-12 text-center ui-card space-y-3">
              <PenTool size={32} className="mx-auto text-slate-300" />
              <h3 className="text-sm font-bold text-slate-700">Không tìm thấy chữ Hán phù hợp</h3>
              <button
                type="button"
                onClick={function () {
                  setSearch('');
                  setSelectedTopicFilter('all');
                  setStatusFilter('all');
                }}
                className="min-h-[36px] px-4 bg-pink-50 text-pink-700 border border-pink-200 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-pink-100 transition-colors cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Đặt lại bộ lọc</span>
              </button>
            </div>
          ) : (
            /* LƯỚI 6 CHỮ HÁN / HÀNG TRÊN DESKTOP — Ô GIẤY NHẬT BẢN NÉT CHỮ MỀM MẠI */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {filteredKanjiList.map(function (item, idx) {
                const kStatus = getKanjiStatus(item);
                const isMastered = kStatus === 'mastered';
                const isReview = kStatus === 'needs_review';

                return (
                  <button
                    key={item.id || idx}
                    type="button"
                    onClick={function () { openDetail(item); }}
                    className={
                      'group relative text-center p-3.5 rounded-2xl bg-white border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col items-center justify-between ' +
                      (isMastered
                        ? 'border-emerald-200 hover:border-emerald-400'
                        : isReview
                        ? 'border-amber-200 hover:border-amber-400'
                        : 'border-slate-200/85 hover:border-pink-300')
                    }
                  >
                    {/* Thanh trên cùng siêu gọn: chấm trạng thái + số nét */}
                    <div className="w-full flex items-center justify-between mb-1">
                      <span
                        className={
                          'w-2 h-2 rounded-full ' +
                          (isMastered ? 'bg-emerald-500' : isReview ? 'bg-amber-400' : 'bg-slate-200')
                        }
                        title={isMastered ? 'Đã thuộc' : isReview ? 'Cần ôn' : 'Chưa học'}
                      />
                      <span className="text-[10px] font-semibold text-slate-400">
                        {item.stroke_count || item.stroke || 1} nét
                      </span>
                    </div>

                    {/* Ô chữ Hán có lưới chữ thập giấy tập viết Nhật Bản mờ */}
                    <div className="relative w-16 h-16 my-1 flex items-center justify-center rounded-xl bg-slate-50/70 group-hover:bg-pink-50/40 transition-colors">
                      <span className="pointer-events-none absolute inset-x-2 top-1/2 border-t border-dashed border-slate-200/80" aria-hidden="true" />
                      <span className="pointer-events-none absolute inset-y-2 left-1/2 border-l border-dashed border-slate-200/80" aria-hidden="true" />
                      <span className="relative z-10 font-jp font-medium text-[38px] leading-none text-slate-800 group-hover:text-pink-700 group-hover:scale-105 transition-all">
                        {item.kanji}
                      </span>
                    </div>

                    {/* Âm Hán Việt & Nghĩa gọn sắc nét */}
                    <div className="w-full mt-2 space-y-0.5">
                      <div className="text-[11px] font-extrabold text-pink-700 uppercase tracking-wide truncate">
                        {item.han_viet || ''}
                      </div>
                      <div className="text-[11px] font-medium text-slate-500 truncate">
                        {item.meaning || ''}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ════════════════════ TAB 3: PHÒNG TẬP VIẾT NÉT TƯƠNG TÁC ════════════════════ */}
      {activeTab === 'writing' && (
        <KanjiWritingStudio
          kanjiList={filteredKanjiList}
          onMasterWord={handleMarkStatus}
        />
      )}

      {/* ════════════════════ TAB 4: PHÂN BIỆT CÁC CẶP CHỮ DỄ NHẦM ════════════════════ */}
      {activeTab === 'confusing' && (
        <ConfusingKanjiStudio />
      )}

      {/* ════════════════════ TAB 5: FLASHCARD LẬT THẺ TỐC ĐỘ ════════════════════ */}
      {activeTab === 'flashcard' && (
        <KanjiFlashcardMode
          kanjiList={filteredKanjiList}
          guestProgress={guestProgress}
          onMarkStatus={handleMarkStatus}
          onClose={function () { setActiveTab('vault'); }}
        />
      )}

      {/* ════════════════════ TAB 6: LUYỆN ĐỀ CHUẨN JLPT KANJI ════════════════════ */}
      {activeTab === 'practice' && (
        <div className="space-y-4">
          {quizState === 'setup' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Cột trái: Đề thi thử chuẩn JLPT */}
              <div className="lg:col-span-5 ui-card p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-pink-50 border border-pink-100 text-pink-700 text-[11px] font-extrabold uppercase">
                    <Timer size={13} />
                    <span>Đề thi tiêu chuẩn JLPT {activeLevel}</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                    Đề Thi Thử Kanji 15 Câu (Đủ 3 Mondai)
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Cấu trúc sát đề thi quốc tế gồm Mondai 1 (漢字読み - Cách đọc), Mondai 2 (表記 - Cách viết) và Mondai 3 (文脈規定 - Từ ghép theo ngữ cảnh).
                  </p>
                  <ul className="space-y-2 pt-2 border-t border-pink-50 text-xs text-slate-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                      <span>15 câu trộn ngẫu nhiên từ toàn bộ kho {kanjiList.length} chữ {activeLevel}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                      <span>Giải thích chiết tự, âm On/Kun và mẹo nhớ sau từng câu</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                      <span>Tự động cộng điểm XP vào tiến độ học tập</span>
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={function () { handleStartQuiz(null, true); }}
                  className="w-full min-h-[46px] bg-pink-600 hover:bg-pink-700 text-white font-black text-xs sm:text-sm shadow-lotus-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Timer size={16} />
                  <span>Bắt Đầu Đề Thi Thử 15 Câu</span>
                </button>
              </div>

              {/* Cột phải: Tùy chỉnh bài tập theo nhu cầu */}
              <div className="lg:col-span-7 ui-card p-6 space-y-5">
                <div>
                  <h3 className="text-base font-black text-slate-900">Tùy Chỉnh Bài Luyện Tập</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Chọn số câu, dạng bài và chủ đề bạn muốn ôn sâu.</p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-extrabold text-slate-700 block">Số lượng câu hỏi:</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {[5, 10, 20].map(function (c) {
                      const isSelected = quizSettings.count === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={function () {
                            setQuizSettings(function (prev) {
                              return { ...prev, count: c };
                            });
                          }}
                          className={'min-h-[42px] font-black text-xs transition-all border cursor-pointer ' + (isSelected ? 'bg-pink-600 text-white border-pink-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-pink-300 hover:bg-pink-50')}
                        >
                          {c} câu hỏi
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 block">Dạng bài tập:</label>
                    <select
                      value={quizSettings.mode}
                      onChange={function (e) {
                        const val = e.target.value;
                        setQuizSettings(function (prev) {
                          return { ...prev, mode: val };
                        });
                      }}
                      className="w-full min-h-[42px] px-3 border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                    >
                      <option value="all">Tất cả dạng bài (Mondai 1, 2, 3)</option>
                      <option value="jlpt_yomikata">Mondai 1: Cách đọc (漢字読み)</option>
                      <option value="jlpt_hyouki">Mondai 2: Cách viết (表記)</option>
                      <option value="compound">Mondai 3: Từ ghép (文脈規定)</option>
                      <option value="han_viet">Luyện âm Hán Việt</option>
                      <option value="meaning">Luyện ý nghĩa tiếng Việt</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-extrabold text-slate-700 block">Phạm vi chủ đề:</label>
                    <select
                      value={quizSettings.topicId}
                      onChange={function (e) {
                        const val = e.target.value;
                        setQuizSettings(function (prev) {
                          return { ...prev, topicId: val };
                        });
                      }}
                      className="w-full min-h-[42px] px-3 border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                    >
                      <option value="all">Toàn bộ Kanji {activeLevel} ({kanjiList.length} chữ)</option>
                      {KANJI_TOPICS.map(function (t) {
                        return (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={function () { handleStartQuiz(null, false); }}
                  className="w-full min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <ListChecks size={16} />
                  <span>Bắt Đầu Bài Tập Tùy Chỉnh</span>
                </button>
              </div>
            </div>
          )}

          {quizState === 'playing' && quizQuestions.length > 0 && (
            <div className="max-w-2xl mx-auto space-y-4">
              <div className="p-4 rounded-2xl bg-white border border-pink-100 shadow-sm flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-black text-pink-600">
                    Câu {quizIndex + 1} / {quizQuestions.length}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-pink-50 text-pink-700 font-extrabold text-[10px]">
                    {quizQuestions[quizIndex].modeLabel}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 size={13} />
                    <span>Đúng: {quizScore}</span>
                  </span>

                  <button
                    type="button"
                    onClick={function () { setQuizState('setup'); }}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer font-bold"
                  >
                    Thoát
                  </button>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-pink-100/60 overflow-hidden">
                <div
                  className="h-full bg-pink-600 rounded-full transition-all duration-300"
                  style={{ width: ((quizIndex + 1) / quizQuestions.length) * 100 + '%' }}
                />
              </div>

              {quizQuestions[quizIndex] && (
                <div className="p-6 sm:p-8 rounded-3xl bg-white border border-pink-100 shadow-sm text-center space-y-5">
                  <p className="text-xs sm:text-sm font-bold text-slate-500">
                    {quizQuestions[quizIndex].prompt}
                  </p>

                  <div className="py-2">
                    {quizQuestions[quizIndex].isDisplayLargeKanji ? (
                      <div className="text-6xl sm:text-7xl font-black font-jp text-slate-900 tracking-wider">
                        {quizQuestions[quizIndex].displayQuestion}
                      </div>
                    ) : (
                      <div className="text-2xl sm:text-3xl font-black font-jp text-pink-700 bg-pink-50/70 p-4 rounded-2xl border border-pink-100 inline-block max-w-full leading-relaxed">
                        {quizQuestions[quizIndex].displayQuestion}
                      </div>
                    )}

                    {quizQuestions[quizIndex].subQuestion && (
                      <p className="text-xs font-bold text-slate-400 mt-2">
                        {quizQuestions[quizIndex].subQuestion}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={function () {
                        speakJapanese(quizQuestions[quizIndex].kanjiChar || quizQuestions[quizIndex].displayQuestion);
                      }}
                      className="mt-3 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-pink-50 text-pink-700 text-xs font-bold hover:bg-pink-100 transition-colors cursor-pointer"
                    >
                      <Volume2 size={13} />
                      <span>Nghe phát âm</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {quizQuestions[quizIndex].options.map(function (opt, optIdx) {
                      const isChosen = selectedAnswer === opt;
                      const isCorrectOpt = opt === quizQuestions[quizIndex].correctAnswer;

                      let btnStyle = 'bg-white border-pink-200 text-slate-800 hover:border-pink-400 hover:bg-pink-50/40';

                      if (isAnswerSubmitted) {
                        if (isCorrectOpt) {
                          btnStyle = 'bg-emerald-500 text-white border-emerald-600 shadow-md font-black';
                        } else if (isChosen && !isCorrectOpt) {
                          btnStyle = 'bg-rose-500 text-white border-rose-600 shadow-md font-black';
                        } else {
                          btnStyle = 'bg-slate-50 text-slate-400 border-slate-200 opacity-60';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isAnswerSubmitted}
                          onClick={function () { handleSelectAnswer(opt); }}
                          className={'p-4 rounded-2xl border-2 text-sm sm:text-base font-extrabold transition-all cursor-pointer flex items-center justify-center ' + btnStyle}
                        >
                          <span className="font-jp">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {isAnswerSubmitted && quizQuestions[quizIndex].explanation && (
                    <div className="p-4 sm:p-5 rounded-2xl bg-pink-50/60 border border-pink-200 text-left space-y-2.5 animate-in fade-in duration-200">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                          <BookOpen size={14} className="text-pink-600" />
                          <span>Giải thích chi tiết:</span>
                        </span>
                        <span className="text-xs font-black text-pink-700">
                          {quizQuestions[quizIndex].explanation.kanji} - {quizQuestions[quizIndex].explanation.han_viet}
                        </span>
                      </div>

                      <div className="text-xs text-slate-700 space-y-1">
                        <div>
                          <strong>Nghĩa:</strong> {quizQuestions[quizIndex].explanation.meaning}
                        </div>
                        <div>
                          <strong>Âm On:</strong> {quizQuestions[quizIndex].explanation.onyomi} | <strong>Âm Kun:</strong> {quizQuestions[quizIndex].explanation.kunyomi}
                        </div>
                        {quizQuestions[quizIndex].explanation.mnemonic && (
                          <div className="p-2.5 rounded-xl bg-white/90 border border-pink-100 text-[11px] text-pink-900 leading-relaxed">
                            <strong className="text-pink-700 flex items-center gap-1 mb-0.5">
                              <Sparkles size={12} />
                              <span>Mẹo nhớ tượng hình:</span>
                            </strong>
                            {quizQuestions[quizIndex].explanation.mnemonic}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="w-full mt-2 py-3 rounded-xl bg-pink-600 text-white font-black text-xs shadow-lotus hover:bg-pink-700 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <span>
                          {quizIndex < quizQuestions.length - 1 ? 'Câu tiếp theo' : 'Xem tổng kết kết quả'}
                        </span>
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {quizState === 'result' && (
            <div className="p-6 sm:p-10 rounded-3xl bg-white border border-pink-100 shadow-sm max-w-lg mx-auto text-center space-y-6">
              <div className="w-20 h-20 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center mx-auto shadow-lotus">
                <Trophy size={40} className="text-amber-500" />
              </div>

              <div>
                <span className="text-[11px] font-extrabold uppercase px-3 py-1 rounded-full bg-pink-50 text-pink-700 border border-pink-100">
                  {isMockExam ? 'Kết quả đề thi thử JLPT' : 'Hoàn thành bài luyện tập'}
                </span>
                <h2 className="text-2xl font-black text-slate-900 mt-2">
                  Tổng Kết Năng Lực Kanji
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Bạn đã hoàn thành {quizQuestions.length} câu hỏi chuẩn cấu trúc JLPT.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-pink-50/60 border border-pink-100 grid grid-cols-2 gap-3 text-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Số câu đúng</span>
                  <span className="text-2xl font-black text-emerald-600">
                    {quizScore} / {quizQuestions.length}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Tỷ lệ chính xác</span>
                  <span className="text-2xl font-black text-pink-600">
                    {quizQuestions.length > 0 ? Math.round((quizScore / quizQuestions.length) * 100) : 0}%
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center gap-2 text-amber-800 text-xs font-black">
                <Award size={18} className="text-amber-600" />
                <span>Thưởng +{quizScore * 10} XP vào tiến độ học tập và chuỗi ngày!</span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={function () { handleStartQuiz(null, isMockExam); }}
                  className="flex-1 py-3 rounded-2xl bg-pink-600 text-white font-black text-xs shadow-lotus hover:bg-pink-700 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={14} />
                  <span>{isMockExam ? 'Làm đề thi khác' : 'Làm bài tập mới'}</span>
                </button>

                <button
                  type="button"
                  onClick={function () {
                    setActiveTab('vault');
                    setQuizState('setup');
                  }}
                  className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-700 font-black text-xs hover:bg-slate-200 transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Layers size={14} />
                  <span>Về Kho Chữ Hán</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ════════════════════ TAB 7: THỬ THÁCH PHẢN XẠ 60S (SPEED BLITZ) ════════════════════ */}
      {activeTab === 'blitz' && (
        <KanjiSpeedBlitz
          kanjiList={kanjiList}
          activeLevel={activeLevel}
          onComplete={function (result) {
            if (typeof recordWordProgress === 'function' && result && result.score > 0) {
              recordWordProgress('kanji_blitz_' + activeLevel, 'mastered');
            }
          }}
          onBack={function () {
            setActiveTab('practice');
          }}
        />
      )}

      {/* ════════════════════ MODAL CHI TIẾT KANJI 2 CỘT CHUẨN TỪ ĐIỂN NHẬT BẢN ════════════════════ */}
      {selectedKanji && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-white/75 backdrop-blur-md animate-in fade-in duration-200"
          onClick={function () { setSelectedKanji(null); }}
        >
          <div
            className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden relative animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]"
            onClick={function (e) { e.stopPropagation(); }}
          >
            {/* Thanh đầu Modal tối giản */}
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-pink-50 border border-pink-200 text-pink-700 font-bold text-xs">
                  JLPT {activeLevel}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {selectedKanji.stroke_count || selectedKanji.stroke || 1} nét viết
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="ui-seg-group">
                  <button
                    type="button"
                    onClick={function () { setDetailModalTab('mnemonic'); }}
                    className={detailModalTab === 'mnemonic' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
                  >
                    Thông tin
                  </button>
                  <button
                    type="button"
                    onClick={function () { setDetailModalTab('stroke'); }}
                    className={detailModalTab === 'stroke' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
                  >
                    Tập viết
                  </button>
                </div>

                <button
                  type="button"
                  onClick={function () { setSelectedKanji(null); }}
                  aria-label="Đóng"
                  className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Nội dung 2 cột gọn gàng */}
            <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-y-auto">
              {/* Cột trái: Ô chữ Hán nét mềm mại + Nút hành động */}
              <div
                className="md:col-span-5 p-6 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col items-center justify-between gap-5"
                style={{ background: 'linear-gradient(180deg, #fff9fb 0%, #ffffff 100%)' }}
              >
                <div className="flex flex-col items-center text-center space-y-3 w-full">
                  {/* Ô tập viết Genkoyoshi truyền thống */}
                  <div className="relative w-32 h-32 rounded-2xl bg-white border border-pink-200/80 shadow-xs flex items-center justify-center">
                    <span className="pointer-events-none absolute inset-x-3 top-1/2 border-t border-dashed border-pink-200/70" aria-hidden="true" />
                    <span className="pointer-events-none absolute inset-y-3 left-1/2 border-l border-dashed border-pink-200/70" aria-hidden="true" />
                    <span className="relative z-10 font-jp font-medium text-7xl leading-none text-slate-900 select-all">
                      {selectedKanji.kanji}
                    </span>
                  </div>

                  <div>
                    <div className="text-xl font-extrabold text-pink-700 tracking-wide uppercase">
                      {selectedKanji.han_viet}
                    </div>
                    <p className="text-sm font-semibold text-slate-700 mt-0.5 mb-0">
                      {selectedKanji.meaning}
                    </p>
                  </div>
                </div>

                {/* Hành động gọn 2 hàng */}
                <div className="w-full space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={function () { speakJapanese(selectedKanji.kanji); }}
                      className="min-h-[38px] px-3 bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Volume2 size={14} />
                      <span>Phát âm</span>
                    </button>
                    <button
                      type="button"
                      onClick={function () {
                        askAi('explain_kanji', selectedKanji, 'Phân tích chữ Hán ' + selectedKanji.kanji);
                      }}
                      className="min-h-[38px] px-3 bg-white hover:bg-pink-50 border border-slate-200 text-slate-700 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles size={14} className="text-pink-600" />
                      <span>Hỏi AI</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={function () { handleMarkStatus(selectedKanji, 'mastered'); }}
                      className={
                        'min-h-[36px] px-2.5 border text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ' +
                        (getKanjiStatus(selectedKanji) === 'mastered'
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white border-slate-200 text-emerald-700 hover:bg-emerald-50')
                      }
                    >
                      <CheckCircle2 size={13} />
                      <span>Đã thuộc</span>
                    </button>
                    <button
                      type="button"
                      onClick={function () { handleMarkStatus(selectedKanji, 'needs_review'); }}
                      className={
                        'min-h-[36px] px-2.5 border text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ' +
                        (getKanjiStatus(selectedKanji) === 'needs_review'
                          ? 'bg-amber-500 border-amber-500 text-white'
                          : 'bg-white border-slate-200 text-amber-700 hover:bg-amber-50')
                      }
                    >
                      <Flame size={13} />
                      <span>Cần ôn</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Cột phải: Chiết tự, Mẹo nhớ, Từ ghép HOẶC Bảng tập viết */}
              <div className="md:col-span-7 p-5 sm:p-6 space-y-4 overflow-y-auto">
                {detailModalTab === 'mnemonic' ? (
                  <>
                    <section aria-label="Cách đọc và bộ thủ" className="space-y-2">
                      <h3 className="text-sm font-bold text-slate-800">Cách đọc</h3>
                      <div className="w-full grid grid-cols-2 gap-2 pt-1">
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">Âm On</span>
                          <span className="text-xs font-bold font-jp text-pink-700">
                            {selectedKanji.onyomi || 'Chưa có'}
                          </span>
                          {selectedKanji.onyomi_romaji && <p className="text-[11px] text-slate-500">{selectedKanji.onyomi_romaji}</p>}
                        </div>
                        <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                          <span className="text-[10px] font-bold text-slate-400 uppercase block">Âm Kun</span>
                          <span className="text-xs font-bold font-jp text-emerald-700">
                            {selectedKanji.kunyomi || 'Chưa có'}
                          </span>
                          {selectedKanji.kunyomi_romaji && <p className="text-[11px] text-slate-500">{selectedKanji.kunyomi_romaji}</p>}
                        </div>
                      </div>
                      <div className="mt-1 space-y-1 text-xs text-slate-600">
                        {selectedKanji.radical_vi && <p>Bộ thủ · {selectedKanji.radical_vi}</p>}
                        {selectedKanji.grade && <p>Khối lớp · {selectedKanji.grade}</p>}
                        {selectedKanji.frequency && <p>Hạng tần suất · {selectedKanji.frequency}</p>}
                      </div>
                    </section>

                    {selectedKanjiMnemonic && selectedKanjiMnemonic.radicals && selectedKanjiMnemonic.radicals.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-xs font-bold text-slate-500 block">Bộ thủ cấu thành</span>
                        <div className="grid grid-cols-2 gap-2">
                          {selectedKanjiMnemonic.radicals.map(function (rad, radIdx) {
                            return (
                              <div key={radIdx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2.5">
                                <span className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-lg font-jp font-medium text-pink-700 shrink-0">
                                  {rad.char}
                                </span>
                                <div className="min-w-0">
                                  <strong className="text-xs text-slate-800 block truncate">{rad.name}</strong>
                                  <span className="text-[11px] text-slate-500 block truncate">{rad.meaning}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {selectedKanjiMnemonic && selectedKanjiMnemonic.mnemonic && (
                      <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/70 space-y-1">
                        <span className="text-xs font-bold text-amber-900 block">Mẹo nhớ nhanh</span>
                        <p className="text-xs text-slate-700 leading-relaxed mb-0">
                          {selectedKanjiMnemonic.mnemonic}
                        </p>
                      </div>
                    )}

                    {selectedKanjiMnemonic && selectedKanjiMnemonic.origin && (
                      <div className="text-xs text-slate-600 leading-relaxed">
                        <span className="font-bold text-slate-800">Nguồn gốc: </span>
                        {selectedKanjiMnemonic.origin}
                      </div>
                    )}

                    <div className="space-y-2 pt-1">
                        <span className="text-xs font-bold text-slate-500 block">Từ ghép thông dụng</span>
                        {examples === null && <p className="text-xs text-slate-500">Đang tải từ ghép…</p>}
                        {examples?.length === 0 && (
                          <p className="text-xs text-slate-500">{exampleResult.failed ? 'Chưa tải được từ ghép.' : 'Chưa có từ ghép phù hợp trong kho từ vựng.'}</p>
                        )}
                        <div className="space-y-1.5">
                          {examples?.map(function (ex, exIdx) {
                            const w = typeof ex === 'string' ? ex : (ex.word || ex.w || '');
                            const k = typeof ex === 'object' ? (ex.reading || ex.k || '') : '';
                            const m = typeof ex === 'object' ? (ex.meaning || ex.m || '') : '';
                            return (
                              <div key={exIdx} className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs">
                                <div className="min-w-0">
                                  <strong className="font-jp text-slate-900 mr-2 text-sm">{w}</strong>
                                  {k && <span className="text-pink-600 font-jp mr-2">({k})</span>}
                                  {m && <span className="text-slate-600">{m}</span>}
                                  {ex.level && ex.level !== selectedKanji.level && <span className="ml-2 text-[11px] font-semibold text-slate-500">{ex.level}</span>}
                                </div>
                                <button
                                  type="button"
                                  onClick={function () { speakJapanese(k || w); }}
                                  aria-label="Nghe từ ghép"
                                  className="p-1.5 bg-white border border-slate-200 text-pink-600 hover:bg-pink-50 cursor-pointer shrink-0"
                                >
                                  <Volume2 size={13} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                    </div>
                  </>
                ) : (
                  <KanjiStrokeCanvas
                    kanjiChar={selectedKanji.kanji}
                    strokeCount={selectedKanji.stroke_count || selectedKanji.stroke}
                    strokeTip={selectedKanjiMnemonic ? selectedKanjiMnemonic.strokeOrderTip : ''}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
