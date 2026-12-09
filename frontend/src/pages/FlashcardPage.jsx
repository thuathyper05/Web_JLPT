import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { vocabService, lessonService, speakJapanese } from '../services/api';
import { sounds } from '../services/sounds';
import FuriganaWord from '../components/FuriganaWord';
import {
  Layers,
  Volume2,
  VolumeX,
  Shuffle,
  Sparkles,
  Check,
  X,
  Trophy,
  AlertCircle,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2,
  Trash2
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function FlashcardPage() {
  const {
    currentLevel,
    selectedLesson,
    setSelectedLesson,
    recordWordProgress,
    resetWordProgress,
    guestProgress,
    askAi
  } = useApp();

  const [allCards, setAllCards] = useState([]);
  const [sessionCards, setSessionCards] = useState([]);
  const [lessonsList, setLessonsList] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [direction, setDirection] = useState('jp_to_vi'); // 'jp_to_vi' | 'vi_to_jp'
  const [cardFilter, setCardFilter] = useState('all'); // 'all' | 'unmastered' | 'needs_review' | 'mastered'
  const [autoAudio, setAutoAudio] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const activeLevel = currentLevel || 'N5';

  // 1. Fetch lessons list for activeLevel
  useEffect(() => {
    let isMounted = true;
    const fetchLessons = async () => {
      try {
        const res = await lessonService.getLessons({ level: activeLevel });
        const list = Array.isArray(res.data) ? res.data : [];
        if (isMounted) {
          setLessonsList(list);
          if (list.length > 0 && !list.some((l) => l.lesson_number === selectedLesson)) {
            setSelectedLesson(list[0].lesson_number);
          }
        }
      } catch (err) {
        console.error('Flashcard fetch lessons error:', err);
      }
    };
    fetchLessons();
    return () => {
      isMounted = false;
    };
  }, [activeLevel]);

  // 2. Fetch vocabulary cards for activeLevel and selectedLesson
  useEffect(() => {
    let isMounted = true;
    const fetchCards = async () => {
      if (!selectedLesson) return;
      setLoading(true);
      try {
        const res = await vocabService.getVocabularies({
          lesson: selectedLesson,
          level: activeLevel
        });
        const list = Array.isArray(res.data?.data) ? res.data.data : [];
        if (isMounted) {
          setAllCards(list);
          setSessionCards(list);
          setCardFilter('all');
          setCurrentIndex(0);
          setIsFlipped(false);
          setIsCompleted(false);
          setShowResetConfirm(false);
        }
      } catch (err) {
        console.error('Flashcard fetch cards error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchCards();
    return () => {
      isMounted = false;
    };
  }, [selectedLesson, activeLevel]);

  // 3. Real-time categorized word lists derived directly from guestProgress
  const { masteredWords, reviewWords, unstudiedWords, unmasteredWords } = useMemo(() => {
    const mastered = [];
    const review = [];
    const unstudied = [];
    const unmastered = [];

    allCards.forEach((card) => {
      const item = guestProgress ? guestProgress[card.id] : null;
      const status = (typeof item === 'object' && item) ? item.status : (item || 'unstudied');
      if (status === 'mastered') {
        mastered.push(card);
      } else if (status === 'needs_review') {
        review.push(card);
        unmastered.push(card);
      } else {
        unstudied.push(card);
        unmastered.push(card);
      }
    });

    return {
      masteredWords: mastered,
      reviewWords: review,
      unstudiedWords: unstudied,
      unmasteredWords: unmastered
    };
  }, [allCards, guestProgress]);

  // 4. Switch study filter mode in real-time without reloading
  const applyFilter = useCallback(
    (mode) => {
      sounds.playFlip();
      setCardFilter(mode);
      setIsFlipped(false);
      setIsCompleted(false);
      setCurrentIndex(0);

      let targetList = allCards;
      if (mode === 'unmastered') {
        targetList = unmasteredWords.length > 0 ? unmasteredWords : allCards;
      } else if (mode === 'needs_review') {
        targetList = reviewWords.length > 0 ? reviewWords : allCards;
      } else if (mode === 'mastered') {
        targetList = masteredWords.length > 0 ? masteredWords : allCards;
      }

      setSessionCards(targetList);
    },
    [allCards, unmasteredWords, reviewWords, masteredWords]
  );

  // 5. Restart from scratch: Reset view to first card
  const handleRestartSession = useCallback(() => {
    sounds.playFlip();
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompleted(false);
  }, []);

  // 6. Reset all progress for this lesson's words
  const handleResetLessonProgress = useCallback(() => {
    sounds.playFlip();
    const wordIds = allCards.map((w) => w.id);
    if (resetWordProgress) {
      resetWordProgress(wordIds);
    }
    setCardFilter('all');
    setSessionCards(allCards);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompleted(false);
    setShowResetConfirm(false);
  }, [allCards, resetWordProgress]);

  // 7. Shuffle active cards
  const handleShuffle = useCallback(() => {
    sounds.playFlip();
    const shuffled = [...sessionCards].sort(() => Math.random() - 0.5);
    setSessionCards(shuffled);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompleted(false);
  }, [sessionCards]);

  const currentCard = sessionCards[currentIndex] || sessionCards[0] || null;
  const currentCardItem = currentCard && guestProgress ? guestProgress[currentCard.id] : null;
  const currentCardStatus = (typeof currentCardItem === 'object' && currentCardItem) ? currentCardItem.status : (currentCardItem || 'unstudied');

  // 8. Flip card
  const handleFlip = useCallback(() => {
    sounds.playFlip();
    setIsFlipped((prev) => {
      const nextState = !prev;
      if (nextState && currentCard) {
        speakJapanese(currentCard.kanji, currentCard.clean_kana || currentCard.kana);
      }
      return nextState;
    });
  }, [currentCard]);

  // 9. Answer: Mark card as 'mastered' or 'needs_review' in real-time
  const handleAnswer = useCallback(
    (status) => {
      if (!currentCard) return;

      if (status === 'mastered') {
        sounds.playCorrect();
      } else {
        sounds.playWrong();
      }

      // Saves instantly to local state, localStorage and backend
      recordWordProgress(currentCard.id, status);

      if (currentIndex < sessionCards.length - 1) {
        setIsFlipped(false);
        setCurrentIndex((prev) => prev + 1);

        if (autoAudio && direction === 'jp_to_vi') {
          setTimeout(() => {
            const nextWord = sessionCards[currentIndex + 1];
            if (nextWord) {
              speakJapanese(nextWord.kanji, nextWord.clean_kana || nextWord.kana);
            }
          }, 300);
        }
      } else {
        setIsCompleted(true);
        sounds.playLevelUp();
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
      }
    },
    [currentCard, currentIndex, sessionCards, autoAudio, direction, recordWordProgress]
  );

  // 10. Previous card
  const handlePrevCard = useCallback(() => {
    if (currentIndex > 0) {
      sounds.playFlip();
      setCurrentIndex((prev) => prev - 1);
      setIsFlipped(false);
    }
  }, [currentIndex]);

  // 11. Next card
  const handleNextCard = useCallback(() => {
    if (currentIndex < sessionCards.length - 1) {
      sounds.playFlip();
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
    } else {
      setIsCompleted(true);
      sounds.playLevelUp();
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
    }
  }, [currentIndex, sessionCards.length]);

  // 12. Keyboard Navigation: Space (Flip), 1 (Needs review), 2 (Mastered), ArrowLeft/Right (Navigate)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleFlip();
      } else if (e.key === '1') {
        e.preventDefault();
        handleAnswer('needs_review');
      } else if (e.key === '2') {
        e.preventDefault();
        handleAnswer('mastered');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrevCard();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextCard();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleFlip, handleAnswer, handlePrevCard, handleNextCard]);

  const fallbackLessons =
    activeLevel === 'N4'
      ? Array.from({ length: 25 }, (_, i) => i + 26)
      : Array.from({ length: 25 }, (_, i) => i + 1);

  const completionPercentage =
    allCards.length > 0 ? Math.round((masteredWords.length / allCards.length) * 100) : 0;

  return (
    <div className="space-y-4 sm:space-y-5 max-w-4xl mx-auto pb-16 page-reveal">
      {/* HEADER ĐỒNG BỘ MẪU ẢNH 3 */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
            Flashcard {activeLevel} | Bài {selectedLesson < 10 ? `0${selectedLesson}` : selectedLesson}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Đã thuộc {masteredWords.length}/{allCards.length} từ | Hoàn thành {completionPercentage}%
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs font-extrabold text-slate-800">
          <Layers size={14} className="text-pink-600" />
          <span>{allCards.length} thẻ</span>
        </span>
      </div>
      <div className="ui-card p-4 sm:p-5">
        <div className="space-y-4">
          {/* Thanh tiến độ mảnh & công cụ 1 hàng gọn đẹp */}
          <div className="space-y-3">
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${(masteredWords.length / (allCards.length || 1)) * 100}%` }}
                title={`Đã thuộc: ${masteredWords.length}`}
              />
              <div
                className="h-full bg-rose-400 transition-all duration-300"
                style={{ width: `${(reviewWords.length / (allCards.length || 1)) * 100}%` }}
                title={`Cần ôn: ${reviewWords.length}`}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="ui-seg-group no-scrollbar">
                <button type="button" onClick={() => applyFilter('all')} className={cardFilter === 'all' ? 'ui-seg-btn-active' : 'ui-seg-btn'}>Tất cả ({allCards.length})</button>
                <button type="button" onClick={() => applyFilter('unmastered')} className={cardFilter === 'unmastered' ? 'ui-seg-btn-active' : 'ui-seg-btn'}>Chưa thuộc ({unmasteredWords.length})</button>
                <button type="button" onClick={() => applyFilter('needs_review')} className={cardFilter === 'needs_review' ? 'ui-seg-btn-active' : 'ui-seg-btn'}>Cần ôn ({reviewWords.length})</button>
                <button type="button" onClick={() => applyFilter('mastered')} className={cardFilter === 'mastered' ? 'ui-seg-btn-active' : 'ui-seg-btn'}>Đã thuộc ({masteredWords.length})</button>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={handleRestartSession} className="min-h-[34px] px-3 border border-slate-200 bg-white hover:border-pink-300 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer" title="Quay lại thẻ đầu tiên">
                  <RotateCcw size={13} className="text-pink-600" />
                  <span>Học lại</span>
                </button>
                <button type="button" onClick={() => setShowResetConfirm(!showResetConfirm)} className="min-h-[34px] px-2.5 border border-slate-200 bg-white hover:border-rose-300 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer inline-flex items-center justify-center" title="Đặt lại tiến độ bài này">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Reset Confirmation Tooltip/Panel */}
          {showResetConfirm && (
            <div className="p-3.5 rounded-2xl bg-rose-50/90 border border-rose-200 text-xs font-medium text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="space-y-0.5">
                <span className="font-bold block">Bạn muốn đặt lại tiến độ Bài {selectedLesson}?</span>
                <span className="text-[11px] text-rose-700">
                  Thao tác này sẽ chuyển toàn bộ {allCards.length} từ về trạng thái Chưa học để bạn bắt đầu lại từ đầu.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetLessonProgress}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition-colors cursor-pointer"
                >
                  Xác nhận đặt lại
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-800 font-bold text-xs hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {/* Tool Settings Row: Direction, Lesson Picker, Audio, Shuffle */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-pink-50">
            {/* Direction Switch */}
            <div className="ui-seg-group">
              <button
                type="button"
                onClick={function () { sounds.playFlip(); setDirection('jp_to_vi'); }}
                className={direction === 'jp_to_vi' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
              >
                Nhật sang Việt
              </button>
              <button
                type="button"
                onClick={function () { sounds.playFlip(); setDirection('vi_to_jp'); }}
                className={direction === 'vi_to_jp' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
              >
                Việt sang Nhật
              </button>
            </div>

            {/* Select Lesson & Audio/Shuffle Tools */}
            <div className="flex items-center gap-2">
              <select
                value={selectedLesson}
                onChange={(e) => setSelectedLesson(parseInt(e.target.value, 10))}
                className="px-3 py-1.5 rounded-xl border border-pink-200 bg-pink-50/50 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-500 max-w-[200px] truncate cursor-pointer"
              >
                {lessonsList.length > 0
                  ? lessonsList.map((l) => (
                      <option key={l.lesson_number} value={l.lesson_number}>
                        Bài {l.lesson_number < 10 ? `0${l.lesson_number}` : l.lesson_number}: {l.title}
                      </option>
                    ))
                  : fallbackLessons.map((n) => (
                      <option key={n} value={n}>
                        Bài {n < 10 ? `0${n}` : n}
                      </option>
                    ))}
              </select>

              <button
                type="button"
                onClick={() => setAutoAudio(!autoAudio)}
                className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                  autoAudio
                    ? 'bg-pink-100 text-pink-600 border-pink-200'
                    : 'bg-white text-slate-400 border-slate-200'
                }`}
                title={autoAudio ? 'Tự động phát âm' : 'Tắt phát âm'}
              >
                {autoAudio ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>

              <button
                type="button"
                onClick={handleShuffle}
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-pink-600 hover:bg-pink-50 transition-colors cursor-pointer"
                title="Xáo trộn thứ tự thẻ"
              >
                <Shuffle size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. FLASHCARD ARENA ── */}
      {loading ? (
        <div className="py-20 text-center bg-white rounded-3xl border border-pink-100 shadow-sm space-y-3">
          <div className="w-10 h-10 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-400">Đang chuẩn bị bộ thẻ Flashcard 3D...</p>
        </div>
      ) : isCompleted ? (
        /* ── COMPLETION SCREEN ── */
        <div className="p-8 sm:p-12 rounded-3xl bg-white border border-pink-100 shadow-lotus text-center space-y-5 max-w-lg mx-auto animate-in fade-in">
          <div className="w-20 h-20 rounded-3xl bg-pink-50 text-pink-600 flex items-center justify-center mx-auto shadow-inner border border-pink-100">
            <Trophy size={40} className="text-pink-600" />
          </div>

          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              {completionPercentage === 100
                ? 'Xuất Sắc! Thuộc 100% Từ Vựng'
                : 'Hoàn Thành Lượt Học Thẻ!'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xs mx-auto">
              Bạn vừa hoàn thành ôn tập bộ thẻ Bài {selectedLesson}.
            </p>
          </div>

          {/* Stats Breakdown */}
          <div className="grid grid-cols-3 gap-2 py-3 px-4 rounded-2xl bg-slate-50 border border-slate-100">
            <div>
              <span className="text-2xl font-black text-emerald-600 block">{masteredWords.length}</span>
              <span className="text-[11px] text-slate-400 block font-bold">Đã thuộc</span>
            </div>
            <div>
              <span className="text-2xl font-black text-rose-600 block">{reviewWords.length}</span>
              <span className="text-[11px] text-slate-400 block font-bold">Cần ôn</span>
            </div>
            <div>
              <span className="text-2xl font-black text-slate-600 block">{unstudiedWords.length}</span>
              <span className="text-[11px] text-slate-400 block font-bold">Chưa học</span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="space-y-2.5 pt-2">
            {unmasteredWords.length > 0 && (
              <button
                type="button"
                onClick={() => applyFilter('unmastered')}
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-extrabold text-sm shadow-lotus hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Filter size={16} />
                <span>Luyện tiếp từ chưa thuộc ({unmasteredWords.length} từ)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => applyFilter('all')}
              className="w-full py-3 px-6 rounded-2xl bg-white border border-pink-200 hover:bg-pink-50 text-pink-700 font-extrabold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>Làm lại từ đầu (Toàn bộ {allCards.length} từ)</span>
            </button>
          </div>
        </div>
      ) : sessionCards.length === 0 ? (
        /* ── EMPTY STATE FOR CHOSEN FILTER ── */
        <div className="p-10 text-center bg-white rounded-3xl border border-pink-100 shadow-sm space-y-4 max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
            <CheckCircle2 size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">
              {cardFilter === 'unmastered' || cardFilter === 'needs_review'
                ? 'Không có từ nào trong danh sách cần ôn'
                : 'Chưa có từ vựng cho bộ lọc này'}
            </h3>
            <p className="text-xs text-slate-500">
              {cardFilter === 'unmastered' || cardFilter === 'needs_review'
                ? 'Bạn đã ghi nhớ xuất sắc các từ trong bài học này! Hãy bấm xem tất cả để củng cố lại.'
                : 'Hãy chuyển bộ lọc sang Tất cả từ để bắt đầu luyện thẻ flashcard.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => applyFilter('all')}
            className="px-5 py-2.5 rounded-2xl bg-pink-600 text-white font-bold text-xs shadow-lotus hover:bg-pink-700 transition-colors cursor-pointer"
          >
            Học tất cả {allCards.length} từ của Bài {selectedLesson}
          </button>
        </div>
      ) : currentCard ? (
        /* ── ACTIVE CARD VIEW ── */
        <div className="space-y-4 max-w-2xl mx-auto">
          {/* Top Status & Real-time Indicator Bar */}
          <div className="flex justify-between items-center text-xs font-bold px-1 text-slate-500">
            <div className="flex items-center gap-2">
              <span>
                Thẻ <strong className="text-slate-900">{currentIndex + 1}</strong> / {sessionCards.length}
              </span>
              {cardFilter === 'unmastered' && (
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-100">
                  Chế độ: Từ chưa thuộc
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100">{masteredWords.length} đã thuộc</span>
              <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-100">{reviewWords.length} cần ôn</span>
            </div>
          </div>

          {/* Session Progress Bar */}
          <div className="w-full h-1.5 rounded-full bg-pink-100 overflow-hidden">
            <div
              className="h-full bg-pink-600 rounded-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / sessionCards.length) * 100}%` }}
            />
          </div>

          {/* 3D Flipping Card Container (Hoạt ảnh lật 3D mượt thật, không mất nội dung) */}
          <div
            onClick={handleFlip}
            className="perspective-1000 cursor-pointer select-none group"
          >
            <div
              className="relative w-full min-h-[340px] grid transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] transform-style-preserve-3d"
              style={{ transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
            >
              {/* ── FRONT OF CARD ── */}
              <div
                className="col-start-1 row-start-1 backface-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-b from-white via-white to-rose-50/40 border border-pink-200/80 shadow-lotus group-hover:shadow-lotus-lg flex flex-col justify-between text-center relative overflow-hidden"
                style={{ WebkitBackfaceVisibility: 'hidden', backfaceVisibility: 'hidden' }}
              >
                <div className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-rose-500 via-pink-500 to-amber-400" aria-hidden="true" />
                <div className="pointer-events-none absolute -right-4 -bottom-5 font-jp font-black text-[110px] leading-none text-pink-200/20 select-none" aria-hidden="true">
                  詞
                </div>

                {/* Top Card HUD */}
                <div className="relative z-10 flex justify-between items-center gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-xl bg-rose-50 text-rose-700 font-extrabold text-[11px] border border-rose-200/70">
                      Bài {selectedLesson} / #{currentIndex + 1}
                    </span>

                    {currentCardStatus === 'mastered' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-[11px] border border-emerald-200">
                        <Check size={12} className="stroke-[3]" />
                        <span>Đã thuộc</span>
                      </span>
                    ) : currentCardStatus === 'needs_review' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-50 text-rose-700 font-bold text-[11px] border border-rose-200">
                        <RotateCcw size={12} className="stroke-[2.5]" />
                        <span>Cần ôn</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-50 text-slate-500 font-bold text-[11px] border border-slate-200">
                        <span>Chưa học</span>
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={function (e) {
                      e.stopPropagation();
                      askAi('explain_vocab', currentCard, 'AI: ' + (currentCard.kanji || currentCard.kana));
                    }}
                    className="p-1.5 rounded-lg text-pink-600 bg-white border border-pink-200 hover:bg-pink-50 transition-colors cursor-pointer"
                    title="Hỏi AI Sensei"
                  >
                    <Sparkles size={16} />
                  </button>
                </div>

                {/* Center Word */}
                <div className="relative z-10 py-6 space-y-3">
                  {direction === 'jp_to_vi' ? (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FuriganaWord
                        kanji={currentCard.kanji}
                        kana={currentCard.clean_kana || currentCard.kana}
                        romaji={currentCard.romaji}
                        forceFurigana={true}
                        size="5xl"
                      />
                      {currentCard.romaji && (
                        <span className="px-3 py-0.5 rounded-lg bg-rose-50/70 text-xs font-semibold text-rose-700 font-mono tracking-wider border border-rose-100">
                          {currentCard.romaji}
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="text-3xl sm:text-4xl font-black text-slate-900">
                      {currentCard.clean_vietnamese || currentCard.vietnamese}
                    </div>
                  )}
                </div>

                {/* Footer Hint */}
                <div className="relative z-10 text-[11px] text-slate-400 font-medium">
                  Chạm thẻ hoặc nhấn <span className="font-bold text-rose-600">Space</span> để lật xem đáp án
                </div>
              </div>

              {/* ── BACK OF CARD ── */}
              <div
                className="col-start-1 row-start-1 backface-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-b from-white via-rose-50/35 to-pink-50/60 border border-rose-200/90 shadow-lotus-lg flex flex-col justify-between text-center relative overflow-hidden"
                style={{
                  transform: 'rotateY(180deg)',
                  WebkitBackfaceVisibility: 'hidden',
                  backfaceVisibility: 'hidden'
                }}
              >
                <div className="pointer-events-none absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-400" aria-hidden="true" />
                <div className="pointer-events-none absolute -left-4 -bottom-5 font-jp font-black text-[110px] leading-none text-emerald-200/20 select-none" aria-hidden="true">
                  答
                </div>

                {/* Top Card HUD */}
                <div className="relative z-10 flex justify-between items-center gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-extrabold text-[11px] border border-emerald-200">
                      Đáp án chi tiết
                    </span>

                    {currentCardStatus === 'mastered' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                        <Check size={11} className="stroke-[3]" />
                        <span>Đã lưu: Thuộc</span>
                      </span>
                    ) : currentCardStatus === 'needs_review' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 font-bold text-[10px]">
                        <RotateCcw size={11} className="stroke-[2.5]" />
                        <span>Đã lưu: Cần ôn</span>
                      </span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    onClick={function (e) {
                      e.stopPropagation();
                      speakJapanese(currentCard.kanji, currentCard.clean_kana || currentCard.kana);
                    }}
                    className="p-2 rounded-xl text-rose-600 bg-white border border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer"
                    title="Nghe lại phát âm"
                  >
                    <Volume2 size={16} />
                  </button>
                </div>

                {/* Center Translation & Details */}
                <div className="relative z-10 py-4 space-y-3">
                  <div className="text-2xl sm:text-3xl font-extrabold text-rose-700 leading-snug">
                    {direction === 'jp_to_vi' ? (
                      currentCard.clean_vietnamese || currentCard.vietnamese
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-1">
                        <FuriganaWord
                          kanji={currentCard.kanji}
                          kana={currentCard.clean_kana || currentCard.kana}
                          romaji={currentCard.romaji}
                          forceFurigana={true}
                          size="4xl"
                        />
                        {currentCard.romaji && (
                          <span className="text-xs font-semibold text-slate-400 font-mono tracking-wider">
                            {currentCard.romaji}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {direction === 'jp_to_vi' && (
                    <div className="flex flex-col items-center justify-center gap-1">
                      <FuriganaWord
                        kanji={currentCard.kanji}
                        kana={currentCard.clean_kana || currentCard.kana}
                        romaji={currentCard.romaji}
                        forceFurigana={true}
                        size="xl"
                      />
                      {currentCard.romaji && (
                        <span className="text-xs font-semibold text-rose-500 font-mono tracking-wider">
                          {currentCard.romaji}
                        </span>
                      )}
                    </div>
                  )}

                  {currentCard.usage_note && (
                    <p className="text-xs text-slate-600 bg-white/90 p-3 rounded-xl border border-pink-100 max-w-sm mx-auto">
                      {currentCard.usage_note}
                    </p>
                  )}
                </div>

                {/* Footer Hint */}
                <div className="relative z-10 text-[11px] text-slate-400 font-medium">
                  Đánh giá ghi nhớ bằng 2 nút bên dưới hoặc phím 1 và 2
                </div>
              </div>
            </div>
          </div>

          {/* ── 3. BOTTOM EVALUATION & NAVIGATION CONTROLS ── */}
          <div className="space-y-3 pt-2">
            {/* Primary Action Buttons: Cần ôn lại vs Đã thành thạo */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleAnswer('needs_review')}
                className={`py-3.5 px-4 sm:px-6 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.02] active:scale-95 cursor-pointer ${
                  currentCardStatus === 'needs_review'
                    ? 'bg-rose-700 text-white ring-4 ring-rose-200'
                    : 'bg-rose-600 hover:bg-rose-700 text-white'
                }`}
              >
                <X size={18} />
                <span>Cần ôn lại</span>
                <span className="opacity-80 text-xs hidden sm:inline">[Phím 1]</span>
              </button>

              <button
                type="button"
                onClick={() => handleAnswer('mastered')}
                className={`py-3.5 px-4 sm:px-6 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.02] active:scale-95 cursor-pointer ${
                  currentCardStatus === 'mastered'
                    ? 'bg-emerald-700 text-white ring-4 ring-emerald-200'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <Check size={18} />
                <span>Đã thành thạo</span>
                <span className="opacity-80 text-xs hidden sm:inline">[Phím 2]</span>
              </button>
            </div>

            {/* Secondary Navigation Row: Thẻ trước / Thẻ sau / Làm lại */}
            <div className="flex items-center justify-between text-xs font-bold text-slate-500 pt-1">
              <button
                type="button"
                onClick={handlePrevCard}
                disabled={currentIndex === 0}
                className={`px-3 py-1.5 rounded-xl border flex items-center gap-1 transition-colors ${
                  currentIndex === 0
                    ? 'opacity-40 cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400'
                    : 'cursor-pointer border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <ChevronLeft size={14} />
                <span>Thẻ trước</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRestartSession}
                  className="px-2.5 py-1 rounded-lg text-slate-400 hover:text-pink-600 transition-colors cursor-pointer flex items-center gap-1"
                  title="Bắt đầu lại từ thẻ đầu tiên"
                >
                  <RotateCcw size={12} />
                  <span>Về đầu</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleNextCard}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Thẻ tiếp</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
