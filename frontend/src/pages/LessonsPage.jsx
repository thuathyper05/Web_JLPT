import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { vocabService, lessonService, grammarService, speakJapanese } from '../services/api';
import { sounds } from '../services/sounds';
import FuriganaWord from '../components/FuriganaWord';
import LessonPicker from '../components/LessonPicker';
import {
  BookOpen,
  Volume2,
  Star,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Layers,
  CheckSquare,
  Search,
  CheckCircle2,
  RotateCcw,
  List,
  AlertCircle
} from 'lucide-react';

function sourceExample(text, annotated) {
  return (annotated || text).split(/(\{[^{}]+\|[^{}]+\})/).map((part, index) => {
    const ruby = /^\{([^{}]+)\|([^{}]+)\}$/.exec(part);
    return ruby ? <ruby key={index}>{ruby[1]}<rt>{ruby[2]}</rt></ruby> : part;
  });
}

export default function LessonsPage() {
  const { currentLevel, selectedLesson, setSelectedLesson, setActiveTab, recordWordProgress, askAi, guestProgress } = useApp();

  const [lessonsList, setLessonsList] = useState([]);
  const [vocabularies, setVocabularies] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewMode, setViewMode] = useState('single'); // 'single' | 'list'
  const [loading, setLoading] = useState(true);
  const [allLessons, setAllLessons] = useState(false);
  const [vocabError, setVocabError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listPage, setListPage] = useState(1);
  const [favorites, setFavorites] = useState({});
  const [grammar, setGrammar] = useState(null);

  const activeLevel = currentLevel || 'N5';
  const levelLessons = lessonsList.filter(lesson => lesson.level === activeLevel);
  const autoAdvance = useRef(null);

  function selectLesson(value) {
    if (value === (allLessons ? 'all' : selectedLesson)) return;
    sounds.playFlip();
    clearTimeout(autoAdvance.current);
    setSearchQuery('');
    setLoading(true);
    setAllLessons(value === 'all');
    if (value === 'all') setViewMode('list');
    else setSelectedLesson(value);
  }

  useEffect(() => {
    let active = true;
    setGrammar(null);
    grammarService.getGrammar({ level: activeLevel })
      .then(({ data }) => { if (active) setGrammar(data.data); })
      .catch(() => { if (active) setGrammar([]); });
    return () => { active = false; };
  }, [activeLevel]);

  // Fetch all lessons for active level
  useEffect(() => {
    let isMounted = true;
    const fetchLessons = async () => {
      try {
        const res = await lessonService.getLessons({ level: activeLevel });
        const list = Array.isArray(res.data) ? res.data : [];
        if (isMounted) {
          setLessonsList(list);
          if (list.length > 0) {
            const hasCurrent = list.some(l => l.lesson_number === selectedLesson);
            if (!hasCurrent) {
              setSelectedLesson(list[0].lesson_number);
            }
          }
        }
      } catch (err) {
        console.error('Fetch lessons list error:', err);
      }
    };
    fetchLessons();
    return () => { isMounted = false; };
  }, [activeLevel]);

  // Fetch single lesson info & vocabularies
  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      if (!allLessons && !selectedLesson) return;
      setLoading(true);
      setVocabError(false);
      try {
        const vRes = await vocabService.getVocabularies({
          lesson: allLessons ? undefined : selectedLesson,
          level: activeLevel
        });
        if (isMounted) {
          const vList = Array.isArray(vRes.data?.data) ? vRes.data.data : [];
          setVocabularies(vList);
          setCurrentIndex(0);
          setListPage(1);
        }
      } catch (err) {
        if (isMounted) {
          setVocabularies([]);
          setVocabError(true);
        }
        console.error('Fetch lesson error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
      clearTimeout(autoAdvance.current);
    };
  }, [selectedLesson, activeLevel, allLessons]);

  const currentWord = vocabularies[currentIndex] || vocabularies[0] || null;

  const handleNext = () => {
    sounds.playFlip();
    if (currentIndex < vocabularies.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    sounds.playFlip();
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleRate = (status) => {
    if (!currentWord) return;
    if (status === 'mastered') {
      sounds.playCorrect();
    } else {
      sounds.playWrong();
    }

    recordWordProgress(currentWord.id, status);

    // Auto advance
    if (currentIndex < vocabularies.length - 1) {
      clearTimeout(autoAdvance.current);
      autoAdvance.current = setTimeout(() => {
        setCurrentIndex(prev => Math.min(prev + 1, vocabularies.length - 1));
      }, 250);
    }
  };

  const toggleFavorite = (id) => {
    sounds.playFlip();
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredList = vocabularies.filter((v) => {
    if (!v) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (v.kanji && v.kanji.toLowerCase().includes(q)) ||
      (v.kana && v.kana.toLowerCase().includes(q)) ||
      (v.clean_vietnamese && v.clean_vietnamese.toLowerCase().includes(q)) ||
      (v.vietnamese && v.vietnamese.toLowerCase().includes(q))
    );
  });
  const listPageSize = 60;
  const pageCount = Math.max(1, Math.ceil(filteredList.length / listPageSize));
  const pageOffset = (listPage - 1) * listPageSize;

  return (
    <div className="space-y-4 sm:space-y-5 max-w-5xl mx-auto pb-16 page-reveal">
      {/* ── 1. HEADER ĐỒNG BỘ MẪU ẢNH 3 ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight break-words mb-0">
            {allLessons ? 'Tất cả từ vựng' : `Bài ${selectedLesson}: ${levelLessons.find(lesson => lesson.lesson_number === selectedLesson)?.title || 'Từ vựng & Mẫu câu'}`}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            JLPT {activeLevel} · {levelLessons.length} bài · {vocabularies.length.toLocaleString('vi-VN')} mục đang mở
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={function () { setActiveTab('flashcard'); }}
            className="min-h-[36px] px-3 bg-white border border-slate-200 hover:border-pink-300 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Layers size={14} className="text-pink-600" />
            <span>Flashcard</span>
          </button>
          <button
            type="button"
            onClick={function () { setActiveTab('quiz'); }}
            className="min-h-[36px] px-3 bg-white border border-slate-200 hover:border-emerald-300 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <CheckSquare size={14} className="text-emerald-600" />
            <span>Trắc nghiệm</span>
          </button>
        </div>
      </div>

      {/* Thanh chọn bài & chế độ xem gọn */}
      <div className="ui-card grid gap-3 p-3 sm:p-3.5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <LessonPicker
          key={activeLevel}
          level={activeLevel}
          lessons={levelLessons}
          selected={allLessons ? 'all' : selectedLesson}
          onSelect={selectLesson}
          allLabel="Tất cả từ vựng"
        />
        <div role="group" aria-label="Cách xem từ vựng"
          className="grid w-full grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 sm:w-auto">
          {[['single', 'Từng từ', BookOpen], ['list', 'Danh sách', List]].map(([mode, label, Icon]) => (
            <button type="button" key={mode} aria-pressed={viewMode === mode}
              onClick={() => { sounds.playFlip(); setViewMode(mode); }}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold text-slate-600 hover:text-rose-700 aria-pressed:bg-white aria-pressed:text-rose-800 aria-pressed:shadow-sm">
              <Icon size={15} aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 2. LOADING STATE ── */}
      <details className="ui-card p-3 sm:p-3.5">
        <summary className="cursor-pointer text-xs font-bold text-slate-800">
          Ngữ pháp JLPT {activeLevel}{grammar?.length ? ' (' + grammar.length + ')' : ''}
        </summary>
        <div className="mt-2 divide-y divide-slate-100">
          {grammar === null && <p className="text-xs text-slate-500">Đang tải ngữ pháp…</p>}
          {grammar?.length === 0 && <p role="alert" className="text-xs text-slate-500">Chưa tải được ngữ pháp.</p>}
          {grammar?.map(point => (
            <details key={point.id} className="py-2 text-sm">
              <summary className="cursor-pointer font-semibold">
                <span lang="ja">{point.title}</span> · {point.meaning}
              </summary>
              <div className="mt-2 space-y-1 pl-4 text-xs text-slate-600">
                {point.romaji && <p>{point.romaji}</p>}
                {point.structure && <p>{point.structure}</p>}
                {point.usage_notes && <p>{point.usage_notes}</p>}
                {point.example_ja && <p className="font-jp" lang="ja">{sourceExample(point.example_ja, point.example_furigana)}</p>}
                {point.example_vi && <p>{point.example_vi}</p>}
                {point.tags && <p>{point.tags}</p>}
              </div>
            </details>
          ))}
        </div>
      </details>
      {loading ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-pink-100 shadow-sm space-y-3">
          <div className="w-10 h-10 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500">Đang tải giáo trình và từ vựng cấp độ {activeLevel}...</p>
        </div>
      ) : vocabError ? (
        <p className="study-notice" role="alert">Chưa tải được từ vựng. Hãy tải lại trang hoặc chọn lại bài.</p>
      ) : vocabularies.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-pink-100 shadow-sm space-y-4">
          <AlertCircle size={36} className="mx-auto text-pink-500" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">Chưa tìm thấy từ vựng cho bài học này</h3>
            <p className="text-xs text-slate-500">Hãy chọn bài học khác từ danh sách phía trên hoặc kiểm tra lại kết nối mạng.</p>
          </div>
          {lessonsList.length > 0 && (
            <button
              type="button"
              onClick={() => selectLesson(lessonsList[0].lesson_number)}
              className="px-5 py-2.5 rounded-2xl bg-pink-600 text-white font-bold text-xs shadow-lotus hover:bg-pink-700 transition-colors"
            >
              Học Bài {lessonsList[0].lesson_number}: {lessonsList[0].title}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* ── SINGLE WORD STUDY MODE ── */}
          {viewMode === 'single' && currentWord && (
            <div className="space-y-4 max-w-xl mx-auto">
              {/* Progress Indicator */}
              <div className="flex justify-between items-center text-xs font-bold text-slate-500 px-1">
                <span>Từ số {currentIndex + 1} / {vocabularies.length}</span>
                <span className="text-pink-600">
                  {Math.round(((currentIndex + 1) / vocabularies.length) * 100)}%
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-pink-100 overflow-hidden">
                <div
                  className="h-full bg-pink-600 rounded-full transition-all duration-300"
                  style={{ width: `${((currentIndex + 1) / vocabularies.length) * 100}%` }}
                />
              </div>

              {/* Main Vocabulary Study Card (Japanese Washi Editorial Style) */}
              <div
                className="p-6 sm:p-8 rounded-3xl border border-pink-200/80 shadow-lotus relative overflow-hidden text-center space-y-6"
                style={{ background: 'linear-gradient(155deg, #ffffff 0%, #fffafb 65%, #fff5f8 100%)' }}
              >
                <div className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400" aria-hidden="true" />
                <div className="pointer-events-none absolute -right-5 -bottom-6 font-jp font-black text-[120px] leading-none text-pink-200/25 select-none" aria-hidden="true">
                  語
                </div>
                {/* Top Toolbar in Card */}
                <div className="relative z-10 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200/80 font-extrabold text-[11px]">
                      {currentWord.lesson_number ? 'Bài ' + currentWord.lesson_number : 'Từ vựng bổ sung'} / Từ #{currentIndex + 1}
                    </span>
                    {currentWord && guestProgress && guestProgress[currentWord.id] ? (
                      <span className={`px-2 py-0.5 rounded-lg text-[10.5px] font-bold border ${
                        (guestProgress[currentWord.id]?.status === 'mastered' || guestProgress[currentWord.id] === 'mastered')
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {(guestProgress[currentWord.id]?.status === 'mastered' || guestProgress[currentWord.id] === 'mastered')
                          ? 'Đã thuộc'
                          : 'Cần ôn'}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={function () { askAi('explain_vocab', currentWord, `AI Phân Tích: ${currentWord.kanji || currentWord.kana}`); }}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-pink-50 text-pink-700 border border-pink-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Hỏi trợ lý AI về từ này"
                    >
                      <Sparkles size={13} className="text-pink-600" />
                      <span>Hỏi AI</span>
                    </button>

                    <button
                      type="button"
                      onClick={function () { toggleFavorite(currentWord.id); }}
                      className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        favorites[currentWord.id]
                          ? 'border-amber-300 bg-amber-50 text-amber-500'
                          : 'border-slate-200 bg-white text-slate-400 hover:text-amber-500'
                      }`}
                    >
                      <Star size={16} fill={favorites[currentWord.id] ? '#f59e0b' : 'transparent'} />
                    </button>
                  </div>
                </div>

                {/* Kanji and Kana Area with Furigana */}
                <div className="relative z-10 py-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <FuriganaWord
                      kanji={currentWord.kanji}
                      kana={currentWord.clean_kana || currentWord.kana}
                      forceFurigana={true}
                      showRomaji={false}
                      size="5xl"
                    />
                    {currentWord.romaji && (
                      <span className="px-3 py-1 rounded-xl bg-white text-rose-700 font-mono text-sm font-bold border border-pink-200/80 shadow-2xs self-center">
                        {currentWord.romaji}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={function () { speakJapanese(currentWord.kanji, currentWord.clean_kana || currentWord.kana); }}
                      className="px-3.5 py-1.5 rounded-full bg-white hover:bg-pink-50 text-pink-700 border border-pink-200/90 shadow-2xs flex items-center gap-1.5 transition-colors cursor-pointer text-xs font-bold"
                      title="Nghe phát âm Tokyo"
                    >
                      <Volume2 size={15} />
                      <span>Nghe phát âm Tokyo</span>
                    </button>
                  </div>
                </div>

                {/* Meaning Box */}
                <div className="relative z-10 p-4 rounded-2xl bg-white/95 border border-pink-100 shadow-2xs font-bold text-slate-800 text-base max-w-md mx-auto">
                  {currentWord.clean_vietnamese || currentWord.vietnamese}
                  <div className="mt-2 space-y-1 text-xs font-normal text-slate-600">
                    {currentWord.example_jp && <p lang="ja">{sourceExample(currentWord.example_jp, currentWord.example_furigana)}</p>}
                    {currentWord.example_vi && <p>{currentWord.example_vi}</p>}
                  </div>
                </div>

                {/* Evaluation Actions */}
                <div className="relative z-10 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2.5">
                    Đánh giá ghi nhớ
                  </span>
                  <div className="grid grid-cols-2 gap-3 max-w-md mx-auto">
                    <button
                      type="button"
                      onClick={function () { handleRate('needs_review'); }}
                      className="min-h-[44px] py-2.5 px-4 rounded-2xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100/80 text-rose-700 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-2xs cursor-pointer"
                    >
                      <RotateCcw size={16} />
                      <span>Cần ôn lại</span>
                    </button>

                    <button
                      type="button"
                      onClick={function () { handleRate('mastered'); }}
                      className="min-h-[44px] py-2.5 px-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-105 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm cursor-pointer"
                    >
                      <CheckCircle2 size={16} />
                      <span>Đã thành thạo</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Prev / Next Navigation Buttons */}
              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={handlePrev}
                  className="px-4 py-2 rounded-xl border border-pink-200 bg-white text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-sm hover:bg-pink-50 disabled:opacity-40 transition-all cursor-pointer"
                >
                  <ChevronLeft size={16} />
                  <span>Từ trước</span>
                </button>

                <span className="text-xs font-semibold text-slate-400">
                  Phím mũi tên hoặc nhấn nút để đổi từ
                </span>

                <button
                  type="button"
                  disabled={currentIndex === vocabularies.length - 1}
                  onClick={handleNext}
                  className="px-4 py-2 rounded-xl bg-pink-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-lotus hover:bg-pink-700 disabled:opacity-40 transition-all cursor-pointer"
                >
                  <span>Từ tiếp</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {/* ── LIST TABLE VIEW ── */}
          {viewMode === 'list' && (
            <div className="p-6 rounded-3xl bg-white border border-pink-100 shadow-sm space-y-4">
              {/* Search Input */}
              <div className="relative max-w-sm">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm từ vựng, kana, nghĩa..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setListPage(1); }}
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-pink-200 text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              {/* Words List with Status and Quick Ratings */}
              <div className="divide-y divide-pink-50 overflow-hidden">
                {filteredList.slice(pageOffset, pageOffset + listPageSize).map(function (item, index) {
                  const idx = pageOffset + index;
                  const itemProgress = guestProgress ? guestProgress[item.id] : null;
                  const itemStatus = itemProgress ? (typeof itemProgress === 'object' ? itemProgress.status : itemProgress) : null;
                  const isMastered = itemStatus === 'mastered';
                  const isNeedsReview = itemStatus === 'needs_review';

                  return (
                    <div
                      key={item.id || idx}
                      className="py-3 px-2 flex items-center justify-between hover:bg-pink-50/30 rounded-xl transition-colors gap-2"
                    >
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                        <span className="text-xs font-bold text-slate-400 w-6 shrink-0">#{idx + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <FuriganaWord
                              kanji={item.kanji}
                              kana={item.clean_kana || item.kana}
                              forceFurigana={true}
                              showRomaji={false}
                              size="base"
                            />
                            {item.romaji && (
                              <span className="px-2 py-0.5 rounded-lg bg-pink-50 text-pink-700 font-mono text-[11px] font-semibold border border-pink-100 shrink-0">
                                {item.romaji}
                              </span>
                            )}
                            {isMastered ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold shrink-0">
                                Đã thuộc
                              </span>
                            ) : isNeedsReview ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold shrink-0">
                                Cần ôn
                              </span>
                            ) : null}
                          </div>
                          <div className="text-xs text-slate-600 mt-0.5 truncate">
                            {item.clean_vietnamese || item.vietnamese}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                        {/* Quick Rate Mastered Button */}
                        <button
                          type="button"
                          onClick={function () {
                            sounds.playCorrect();
                            recordWordProgress(item.id, 'mastered');
                          }}
                          className={`p-1.5 sm:px-2.5 sm:py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                            isMastered
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}
                          title="Đánh dấu đã thuộc (+15 XP)"
                        >
                          <CheckCircle2 size={14} />
                          <span className="hidden sm:inline">Thuộc</span>
                        </button>

                        {/* Quick Rate Needs Review Button */}
                        <button
                          type="button"
                          onClick={function () {
                            sounds.playWrong();
                            recordWordProgress(item.id, 'needs_review');
                          }}
                          className={`p-1.5 sm:px-2.5 sm:py-1 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                            isNeedsReview
                              ? 'bg-rose-600 text-white shadow-xs'
                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                          }`}
                          title="Đánh dấu cần ôn lại (+5 XP)"
                        >
                          <RotateCcw size={14} />
                          <span className="hidden sm:inline">Ôn</span>
                        </button>

                        <button
                          type="button"
                          onClick={function () { speakJapanese(item.kanji, item.clean_kana || item.kana); }}
                          className="p-1.5 rounded-lg text-pink-600 hover:bg-pink-100/70 cursor-pointer"
                          title="Nghe phát âm"
                        >
                          <Volume2 size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={function () { askAi('explain_vocab', item, `AI: ${item.kanji || item.kana}`); }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-pink-600 hover:bg-pink-50 cursor-pointer"
                          title="Hỏi AI"
                        >
                          <Sparkles size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
              {filteredList.length === 0 && <p className="text-sm text-slate-500">Không tìm thấy từ phù hợp.</p>}
              {pageCount > 1 && (
                <nav aria-label="Trang từ vựng" className="flex items-center justify-between gap-2 text-xs">
                  <button type="button" className="study-action" disabled={listPage === 1} onClick={() => setListPage(page => page - 1)}>Trang trước</button>
                  <span aria-live="polite">{listPage}/{pageCount} · {filteredList.length.toLocaleString('vi-VN')} mục</span>
                  <button type="button" className="study-action" disabled={listPage === pageCount} onClick={() => setListPage(page => page + 1)}>Trang sau</button>
                </nav>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
