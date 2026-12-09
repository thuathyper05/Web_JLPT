import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { vocabService, lessonService, speakJapanese } from '../services/api';
import { sounds } from '../services/sounds';
import FuriganaWord from '../components/FuriganaWord';
import {
  Clock,
  RotateCcw,
  Trophy,
  Flame,
  Volume2,
  VolumeX,
  HelpCircle,
  Play,
  Heart,
  Coffee,
  Check,
  Lightbulb,
  AlertCircle,
  Sparkles,
  LogOut
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function WordMatchPage() {
  const { currentLevel, selectedLesson, recordWordProgress, askAi } = useApp();
  const activeLevel = currentLevel || 'N5';

  const defaultFilter = activeLevel === 'N4' ? '26' : (selectedLesson ? String(selectedLesson) : '1');
  const [lessonFilter, setLessonFilter] = useState(defaultFilter);
  const [lessonsList, setLessonsList] = useState([]);
  const [gameMode, setGameMode] = useState('relax'); // 'relax' | 'speed_60s' | 'survival'
  const [gameState, setGameState] = useState('setup'); // 'setup' | 'playing' | 'result'
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [startLoading, setStartLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(function () {
    setLessonFilter(activeLevel === 'N4' ? '26' : '1');
  }, [activeLevel]);

  useEffect(function () {
    let isMounted = true;
    async function fetchLessons() {
      try {
        const res = await lessonService.getLessons({ level: activeLevel });
        if (isMounted) {
          setLessonsList(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('WordMatch fetch lessons error:', err);
      }
    }
    fetchLessons();
    return function () { isMounted = false; };
  }, [activeLevel]);

  const [timeLeft, setTimeLeft] = useState(60);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [pairsCleared, setPairsCleared] = useState(0);
  const [roundsCompleted, setRoundsCompleted] = useState(0);
  const [hintsRemaining, setHintsRemaining] = useState(3);

  const [jpCards, setJpCards] = useState([]);
  const [viCards, setViCards] = useState([]);
  const [selectedJp, setSelectedJp] = useState(null);
  const [selectedVi, setSelectedVi] = useState(null);
  const [matchedWordIds, setMatchedWordIds] = useState(new Set());
  const [wrongMatch, setWrongMatch] = useState({ jpId: null, viId: null });
  const [hintPair, setHintPair] = useState(null);

  const [poolWords, setPoolWords] = useState([]);
  const [missedWords, setMissedWords] = useState([]);

  const timerRef = useRef(null);

  function loadRound(words) {
    const shuffled = [...words].sort(function () { return Math.random() - 0.5; });
    const chosen = shuffled.slice(0, 5);

    const leftColumn = chosen.map(function (w) {
      return {
        uid: `jp_${w.id}`,
        wordId: w.id,
        kanji: w.kanji,
        kana: w.clean_kana || w.kana,
        romaji: w.romaji,
        audio: w.clean_kana || w.kana || (w.kanji && w.kanji !== '-' && w.kanji !== '–' ? w.kanji : ''),
        fullWord: w
      };
    }).sort(function () { return Math.random() - 0.5; });

    const rightColumn = chosen.map(function (w) {
      return {
        uid: `vi_${w.id}`,
        wordId: w.id,
        meaning: w.clean_vietnamese || w.vietnamese,
        fullWord: w
      };
    }).sort(function () { return Math.random() - 0.5; });

    setJpCards(leftColumn);
    setViCards(rightColumn);
    setSelectedJp(null);
    setSelectedVi(null);
    setMatchedWordIds(new Set());
    setWrongMatch({ jpId: null, viId: null });
    setHintPair(null);
  }

  async function startGame() {
    sounds.playFlip();
    setStartLoading(true);
    setErrorMsg('');
    try {
      const params = lessonFilter === 'all'
        ? { level: activeLevel }
        : { lesson: parseInt(lessonFilter, 10), level: activeLevel };
      let res = await vocabService.getVocabularies(params);
      let allWords = Array.isArray(res.data?.data) ? res.data.data : [];

      if (allWords.length < 5) {
        res = await vocabService.getVocabularies({ level: activeLevel });
        allWords = Array.isArray(res.data?.data) ? res.data.data : [];
      }

      if (allWords.length < 5) {
        setErrorMsg(`Cần tối thiểu 5 từ vựng để bắt đầu bài nối từ cấp độ ${activeLevel}.`);
        return;
      }

      setPoolWords(allWords);
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setPairsCleared(0);
      setRoundsCompleted(0);
      setMissedWords([]);
      setTimeLeft(60);
      setLives(3);
      setHintsRemaining(3);

      loadRound(allWords);
      setGameState('playing');
    } catch (err) {
      console.error('Start word match error:', err);
      setErrorMsg('Không thể tải danh sách từ vựng. Vui lòng thử lại.');
    } finally {
      setStartLoading(false);
    }
  }

  useEffect(function () {
    if (gameState !== 'playing' || gameMode !== 'speed_60s') return;

    timerRef.current = setInterval(function () {
      setTimeLeft(function (prev) {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setGameState('result');
          sounds.playLevelUp();
          confetti({ particleCount: 90, spread: 75, origin: { y: 0.5 } });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return function () { clearInterval(timerRef.current); };
  }, [gameState, gameMode]);

  function handleJpClick(card) {
    if (matchedWordIds.has(card.wordId) || wrongMatch.jpId) return;

    if (soundEnabled) {
      speakJapanese(card.audio);
    }
    sounds.playFlip();

    if (selectedJp?.wordId === card.wordId) {
      setSelectedJp(null);
      return;
    }

    setSelectedJp(card);
    if (selectedVi) {
      evaluateMatch(card, selectedVi);
    }
  }

  function handleViClick(card) {
    if (matchedWordIds.has(card.wordId) || wrongMatch.viId) return;
    sounds.playFlip();

    if (selectedVi?.wordId === card.wordId) {
      setSelectedVi(null);
      return;
    }

    setSelectedVi(card);
    if (selectedJp) {
      evaluateMatch(selectedJp, card);
    }
  }

  function evaluateMatch(jp, vi) {
    if (jp.wordId === vi.wordId) {
      sounds.playCorrect();
      if (soundEnabled) {
        speakJapanese(jp.audio);
      }

      const nextMatched = new Set([...matchedWordIds, jp.wordId]);
      setMatchedWordIds(nextMatched);
      setSelectedJp(null);
      setSelectedVi(null);
      setHintPair(null);

      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo(function (prev) { return Math.max(prev, nextCombo); });
      const bonusScore = 10 + nextCombo * 5;
      setScore(function (prev) { return prev + bonusScore; });
      setPairsCleared(function (prev) { return prev + 1; });

      recordWordProgress(jp.wordId, 'mastered');

      if (nextMatched.size >= 5) {
        sounds.playLevelUp();
        confetti({
          particleCount: 45,
          spread: 55,
          origin: { y: 0.6 },
          colors: ['#ec4899', '#f43f5e', '#3b82f6', '#10b981']
        });

        if (gameMode === 'speed_60s') {
          setTimeLeft(function (prev) { return prev + 6; });
        }
        setRoundsCompleted(function (prev) { return prev + 1; });

        setTimeout(function () {
          loadRound(poolWords);
        }, 480);
      }
    } else {
      sounds.playWrong();
      setWrongMatch({ jpId: jp.wordId, viId: vi.wordId });
      setCombo(0);
      recordWordProgress(jp.wordId, 'needs_review');

      setMissedWords(function (prev) {
        const exists = prev.some(function (w) { return w.id === jp.wordId; });
        return exists ? prev : [...prev, jp.fullWord];
      });

      if (gameMode === 'survival') {
        setLives(function (prev) {
          const next = prev - 1;
          if (next <= 0) {
            setTimeout(function () {
              setGameState('result');
              sounds.playLevelUp();
            }, 550);
          }
          return Math.max(0, next);
        });
      }

      setTimeout(function () {
        setWrongMatch({ jpId: null, viId: null });
        setSelectedJp(null);
        setSelectedVi(null);
      }, 480);
    }
  }

  function triggerHint() {
    if (hintsRemaining <= 0) return;
    const unmatched = jpCards.filter(function (card) { return !matchedWordIds.has(card.wordId); });
    if (unmatched.length === 0) return;

    sounds.playFlip();
    const target = unmatched[0];
    setHintPair(target.wordId);
    setHintsRemaining(function (prev) { return prev - 1; });

    setTimeout(function () {
      setHintPair(null);
    }, 2000);
  }

  const fallbackLessons = activeLevel === 'N4'
    ? Array.from({ length: 25 }, function (_, i) { return i + 26; })
    : Array.from({ length: 25 }, function (_, i) { return i + 1; });

  return (
    <div className="space-y-4 sm:space-y-5 max-w-4xl mx-auto pb-16 page-reveal">
      {/* HEADER GỌN SẠCH ĐỒNG BỘ */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
            Nối từ Nhật Việt {activeLevel}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Ghép từ tiếng Nhật cột trái với nghĩa tiếng Việt cột phải để rèn phản xạ từ vựng
          </p>
        </div>

        {gameState === 'playing' && (
          <button
            type="button"
            onClick={function () {
              clearInterval(timerRef.current);
              setGameState('setup');
            }}
            className="min-h-[36px] px-3 rounded-xl bg-white border border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-600 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <LogOut size={14} />
            <span>Đổi chế độ</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* MÀN HÌNH THIẾT LẬP CHUYÊN NGHIỆP */}
      {gameState === 'setup' && (
        <div className="ui-card p-5 sm:p-7 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                1. Chọn chế độ luyện tập
              </span>
              <span className="text-[11px] font-semibold text-slate-400">5 cặp từ mỗi vòng</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={function () { sounds.playFlip(); setGameMode('relax'); }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  gameMode === 'relax'
                    ? 'bg-rose-50/70 border-rose-400 ring-2 ring-rose-200/70 shadow-2xs'
                    : 'bg-white border-slate-200 hover:border-pink-200 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-2 text-rose-600 font-extrabold text-xs mb-1.5">
                  <span className="w-7 h-7 rounded-lg bg-rose-100/80 flex items-center justify-center">
                    <Coffee size={15} />
                  </span>
                  <span>Luyện thư giãn</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mb-0">
                  Không giới hạn thời gian, thoải mái nghe phát âm Tokyo và ghi nhớ nghĩa.
                </p>
              </button>

              <button
                type="button"
                onClick={function () { sounds.playFlip(); setGameMode('speed_60s'); }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  gameMode === 'speed_60s'
                    ? 'bg-amber-50/70 border-amber-400 ring-2 ring-amber-200/70 shadow-2xs'
                    : 'bg-white border-slate-200 hover:border-amber-200 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-2 text-amber-700 font-extrabold text-xs mb-1.5">
                  <span className="w-7 h-7 rounded-lg bg-amber-100/80 flex items-center justify-center">
                    <Clock size={15} />
                  </span>
                  <span>Chạy đua 60 giây</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mb-0">
                  Thử thách phản xạ nhanh, cộng thêm 6 giây thưởng sau mỗi vòng hoàn thành.
                </p>
              </button>

              <button
                type="button"
                onClick={function () { sounds.playFlip(); setGameMode('survival'); }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  gameMode === 'survival'
                    ? 'bg-sky-50/70 border-sky-400 ring-2 ring-sky-200/70 shadow-2xs'
                    : 'bg-white border-slate-200 hover:border-sky-200 hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-2 text-sky-700 font-extrabold text-xs mb-1.5">
                  <span className="w-7 h-7 rounded-lg bg-sky-100/80 flex items-center justify-center">
                    <Heart size={15} />
                  </span>
                  <span>Sinh tồn 3 mạng</span>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mb-0">
                  Rèn độ chính xác tuyệt đối, tối đa 3 lần nối nhầm trong toàn bộ phiên chơi.
                </p>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                2. Phạm vi từ vựng ({activeLevel})
              </label>
              <select
                value={lessonFilter}
                onChange={function (e) { setLessonFilter(e.target.value); }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white text-xs font-bold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-rose-500 truncate"
              >
                <option value="all">Tất cả bài học (Cấp độ {activeLevel})</option>
                {lessonsList.length > 0 ? (
                  lessonsList.map(function (l) {
                    return (
                      <option key={l.lesson_number} value={l.lesson_number}>
                        Bài {l.lesson_number < 10 ? `0${l.lesson_number}` : l.lesson_number}: {l.title}
                      </option>
                    );
                  })
                ) : (
                  fallbackLessons.map(function (n) {
                    return (
                      <option key={n} value={n}>
                        Bài {n < 10 ? `0${n}` : n}
                      </option>
                    );
                  })
                )}
              </select>
            </div>

            <button
              type="button"
              disabled={startLoading}
              onClick={startGame}
              className="min-h-[44px] px-7 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:brightness-105 text-white font-extrabold text-xs sm:text-sm shadow-lotus active:scale-[0.98] transition-all cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50 shrink-0"
            >
              {startLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Play size={16} fill="white" />
              )}
              <span>{startLoading ? 'Đang tải từ vựng...' : 'Bắt đầu nối từ'}</span>
            </button>
          </div>
        </div>
      )}

      {/* KHU VỰC NỐI TỪ 2 CỘT */}
      {gameState === 'playing' && (
        <div className="space-y-4">
          <div className="ui-card p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                {gameMode === 'speed_60s' && (
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border font-extrabold text-xs ${
                    timeLeft <= 10
                      ? 'bg-rose-50 border-rose-300 text-rose-700 animate-pulse'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}>
                    <Clock size={14} className={timeLeft <= 10 ? 'text-rose-600' : 'text-pink-600'} />
                    <span>{timeLeft} giây</span>
                  </div>
                )}

                {gameMode === 'survival' && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50/70 border border-rose-200 text-xs font-bold text-rose-700">
                    <span>Mạng:</span>
                    {Array.from({ length: 3 }).map(function (_, i) {
                      return (
                        <Heart
                          key={i}
                          size={14}
                          className={i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-200 fill-slate-200'}
                        />
                      );
                    })}
                  </div>
                )}

                {gameMode === 'relax' && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    <Coffee size={13} />
                    <span>Vòng {roundsCompleted + 1}</span>
                  </div>
                )}

                {combo >= 2 && (
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-extrabold text-xs">
                    <Flame size={13} fill="#f59e0b" />
                    <span>Combo x{combo}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={triggerHint}
                  disabled={hintsRemaining <= 0}
                  className="min-h-[34px] px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold text-xs inline-flex items-center gap-1 transition-colors disabled:opacity-40 cursor-pointer"
                >
                  <Lightbulb size={13} className="text-amber-500" />
                  <span>Gợi ý ({hintsRemaining})</span>
                </button>

                <button
                  type="button"
                  onClick={function () { setSoundEnabled(!soundEnabled); }}
                  className="min-h-[34px] w-[34px] rounded-xl bg-white hover:bg-pink-50 border border-slate-200 text-slate-600 hover:text-pink-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                >
                  {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
                </button>

                <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-100 text-xs font-bold text-slate-700">
                  Điểm <span className="text-rose-600 font-black ml-1">{score}</span>
                </div>
              </div>
            </div>

            {/* Thanh tiến độ vòng hiện tại */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 transition-all duration-300"
                style={{ width: `${(matchedWordIds.size / 5) * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-5">
            {/* Cột Trái: Tiếng Nhật */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold text-rose-700 uppercase tracking-wider">
                  Tiếng Nhật
                </span>
                <span className="text-[10px] text-slate-400 font-semibold hidden sm:inline">Chạm để chọn và nghe</span>
              </div>

              <div className="space-y-2.5">
                {jpCards.map(function (card) {
                  const isMatched = matchedWordIds.has(card.wordId);
                  const isSelected = selectedJp?.wordId === card.wordId;
                  const isWrong = wrongMatch.jpId === card.wordId;
                  const isHinted = hintPair === card.wordId;

                  return (
                    <button
                      key={card.uid}
                      type="button"
                      disabled={isMatched}
                      onClick={function () { handleJpClick(card); }}
                      className={`w-full min-h-[68px] sm:min-h-[76px] p-3.5 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer select-none ${
                        isMatched
                          ? 'opacity-35 scale-[0.98] bg-emerald-50 border-emerald-200 text-emerald-800 pointer-events-none'
                          : isWrong
                          ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-200'
                          : isHinted
                          ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-200 text-amber-900'
                          : isSelected
                          ? 'bg-rose-600 text-white border-rose-600 shadow-md ring-2 ring-rose-200'
                          : 'bg-white border-slate-200/90 hover:border-rose-300 hover:bg-rose-50/30 text-slate-900 shadow-2xs'
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <FuriganaWord
                          kanji={card.kanji}
                          kana={card.kana}
                          size="base"
                          kanjiClassName={isSelected ? 'text-white font-bold' : 'text-slate-900 font-bold'}
                          furiganaClassName={isSelected ? 'text-rose-100' : 'text-rose-600 font-semibold'}
                        />
                        {card.romaji && (
                          <span className={`text-[10px] font-mono mt-0.5 ${isSelected ? 'text-rose-100' : 'text-slate-400'}`}>
                            {card.romaji}
                          </span>
                        )}
                      </div>

                      <div className="shrink-0 ml-2">
                        {isMatched ? (
                          <Check size={16} className="text-emerald-600 stroke-[3]" />
                        ) : (
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-rose-50 text-rose-500'
                          }`}>
                            <Volume2 size={13} />
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cột Phải: Nghĩa Tiếng Việt */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
                  Nghĩa tiếng Việt
                </span>
                <span className="text-[10px] text-slate-400 font-semibold hidden sm:inline">Chạm để ghép đôi</span>
              </div>

              <div className="space-y-2.5">
                {viCards.map(function (card) {
                  const isMatched = matchedWordIds.has(card.wordId);
                  const isSelected = selectedVi?.wordId === card.wordId;
                  const isWrong = wrongMatch.viId === card.wordId;
                  const isHinted = hintPair === card.wordId;

                  return (
                    <button
                      key={card.uid}
                      type="button"
                      disabled={isMatched}
                      onClick={function () { handleViClick(card); }}
                      className={`w-full min-h-[68px] sm:min-h-[76px] p-3.5 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer select-none ${
                        isMatched
                          ? 'opacity-35 scale-[0.98] bg-emerald-50 border-emerald-200 text-emerald-800 pointer-events-none'
                          : isWrong
                          ? 'bg-rose-50 border-rose-500 text-rose-800 ring-2 ring-rose-200'
                          : isHinted
                          ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-200 text-amber-900'
                          : isSelected
                          ? 'bg-slate-800 text-white border-slate-800 shadow-md ring-2 ring-slate-200'
                          : 'bg-white border-slate-200/90 hover:border-slate-400 hover:bg-slate-50/70 text-slate-800 shadow-2xs'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-bold leading-snug line-clamp-2">
                        {card.meaning}
                      </span>

                      <div className="shrink-0 ml-2">
                        {isMatched ? (
                          <Check size={16} className="text-emerald-600 stroke-[3]" />
                        ) : isSelected ? (
                          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                            <Check size={13} className="text-white stroke-[2.5]" />
                          </div>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="px-4 py-2.5 bg-white rounded-2xl border border-slate-200/80 flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              Đã ghép chuẩn xác <strong className="text-rose-600 font-extrabold">{pairsCleared} cặp từ</strong>
            </span>
            <span>
              Vòng <strong className="text-slate-800">{roundsCompleted + 1}</strong>
            </span>
          </div>
        </div>
      )}

      {/* MÀN HÌNH KẾT QUẢ */}
      {gameState === 'result' && (
        <div className="ui-card p-6 sm:p-8 text-center space-y-6 max-w-xl mx-auto">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-50 text-amber-500 border border-amber-200 flex items-center justify-center">
            <Trophy size={32} />
          </div>

          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-0">
              Hoàn thành phiên nối từ {activeLevel}
            </h2>
            <p className="text-xs text-slate-500 mb-0">
              Tổng kết phản xạ từ vựng của bạn
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-100">
              <div className="text-xl font-black text-rose-600">{score}</div>
              <div className="text-[11px] font-bold text-slate-500">Điểm số</div>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100">
              <div className="text-xl font-black text-emerald-600">{pairsCleared}</div>
              <div className="text-[11px] font-bold text-slate-500">Cặp đúng</div>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-100">
              <div className="text-xl font-black text-amber-600">x{maxCombo}</div>
              <div className="text-[11px] font-bold text-slate-500">Combo tối đa</div>
            </div>
          </div>

          {missedWords.length > 0 && (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-left space-y-2.5">
              <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 mb-0">
                <HelpCircle size={14} className="text-rose-600" />
                <span>Từ cần ôn lại sau phiên này</span>
              </h4>
              <div className="space-y-1.5">
                {missedWords.slice(0, 4).map(function (w) {
                  return (
                    <div key={w.id} className="p-2.5 bg-white rounded-xl border border-slate-200/80 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <FuriganaWord
                          kanji={w.kanji}
                          kana={w.clean_kana || w.kana}
                          romaji={w.romaji}
                          level={currentLevel}
                          size="sm"
                        />
                        <span className="text-slate-600 block mt-0.5">{w.clean_vietnamese || w.vietnamese}</span>
                      </div>
                      <button
                        type="button"
                        onClick={function () { askAi('explain_vocab', w, `AI Mẹo Nhớ: ${w.kanji || w.kana}`); }}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold hover:bg-rose-100 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Sparkles size={12} />
                        <span>Mẹo nhớ</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={startGame}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white font-extrabold text-xs sm:text-sm shadow-lotus hover:brightness-105 transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <RotateCcw size={15} />
              <span>Chơi lại</span>
            </button>
            <button
              type="button"
              onClick={function () { setGameState('setup'); }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-rose-300 text-slate-700 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              Đổi chế độ
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
