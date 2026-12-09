import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { vocabService, speakJapanese } from '../services/api';
import { sounds } from '../services/sounds';
import * as wanakana from 'wanakana';
import FuriganaWord from '../components/FuriganaWord';
import {
  Keyboard,
  RotateCcw,
  Sparkles,
  Volume2,
  CheckCircle2,
  XCircle,
  Flame,
  Shuffle,
  HelpCircle,
  ChevronRight,
  Info,
  Zap,
  Ear,
  Eye,
  ListOrdered,
  Layers,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function PracticePage() {
  const { currentLevel, selectedLesson, setSelectedLesson, recordWordProgress, askAi } = useApp();

  const [lessonChoice, setLessonChoice] = useState(selectedLesson ? String(selectedLesson) : '1');
  const [viewType, setViewType] = useState('single'); // 'single' (từng từ) | 'sheet' (toàn bài)
  const [practiceMode, setPracticeMode] = useState('vi_to_kana'); // 'vi_to_kana' | 'kanji_to_kana' | 'audio_to_kana'
  const [words, setWords] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong' | null
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showRomajiGuide, setShowRomajiGuide] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef(null);

  // State for 'sheet' (Toàn bài) mode
  const [sheetInputs, setSheetInputs] = useState({});
  const [sheetResults, setSheetResults] = useState({});

  useEffect(() => {
    const fetchWords = async () => {
      setLoading(true);
      try {
        const params = lessonChoice === 'all' 
          ? { level: currentLevel || 'N5' } 
          : { lesson: parseInt(lessonChoice), level: currentLevel || 'N5' };
        const res = await vocabService.getVocabularies(params);
        let list = res.data?.data || [];
        setWords(list);
        setCurrentIndex(0);
        setUserInput('');
        setFeedback(null);
        setShowHint(false);
        setSheetInputs({});
        setSheetResults({});
      } catch (err) {
        console.error('Fetch practice words error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchWords();
  }, [lessonChoice, currentLevel]);

  const currentWord = words[currentIndex];

  // Auto-focus input on desktop/laptop on word change in single mode
  useEffect(() => {
    if (viewType === 'single' && window.innerWidth > 768 && inputRef.current) {
      inputRef.current.focus();
    }
    if (viewType === 'single' && practiceMode === 'audio_to_kana' && currentWord) {
      speakJapanese(currentWord.clean_kana || currentWord.kana || currentWord.kanji);
    }
  }, [currentIndex, practiceMode, currentWord, viewType]);

  const handleShuffle = () => {
    sounds.playFlip();
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    setWords(shuffled);
    setCurrentIndex(0);
    setUserInput('');
    setFeedback(null);
    setShowHint(false);
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    const isKata = /[\u30A1-\u30F6]/.test(currentWord?.clean_kana || currentWord?.kana || currentWord?.kanji || '');
    const converted = isKata ? wanakana.toKatakana(val) : wanakana.toHiragana(val);
    setUserInput(converted);
  };

  const handleCheck = (e) => {
    e?.preventDefault();
    if (!userInput.trim() || !currentWord || feedback !== null) return;

    const targetKana = (currentWord.clean_kana || currentWord.kana || '').trim();
    const cleanUser = userInput.trim();

    const isMatch =
      cleanUser === targetKana ||
      wanakana.toHiragana(cleanUser) === wanakana.toHiragana(targetKana);

    if (isMatch) {
      sounds.playCorrect();
      speakJapanese(currentWord.kanji, currentWord.clean_kana || currentWord.kana);
      setFeedback('correct');
      setScore((prev) => prev + 1);
      const newStreak = streak + 1;
      setStreak(newStreak);
      setMaxStreak((prev) => Math.max(prev, newStreak));
      recordWordProgress(currentWord.id, 'mastered');

      if (newStreak >= 5 && newStreak % 5 === 0) {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
      }

      setTimeout(() => {
        handleNext();
      }, 750);
    } else {
      sounds.playWrong();
      setFeedback('wrong');
      setStreak(0);
      recordWordProgress(currentWord.id, 'needs_review');
    }
  };

  const handleNext = () => {
    sounds.playFlip();
    if (currentIndex < words.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setUserInput('');
      setFeedback(null);
      setShowHint(false);
    } else {
      sounds.playLevelUp();
      confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } });
    }
  };

  // Sheet Mode Handlers
  const handleSheetInputChange = (word, rawVal) => {
    const isKata = /[\u30A1-\u30F6]/.test(word?.clean_kana || word?.kana || word?.kanji || '');
    const converted = isKata ? wanakana.toKatakana(rawVal) : wanakana.toHiragana(rawVal);
    setSheetInputs((prev) => ({ ...prev, [word.id]: converted }));

    const targetKana = (word.clean_kana || word.kana || '').trim();
    const isCorrect =
      converted.trim() === targetKana ||
      wanakana.toHiragana(converted.trim()) === wanakana.toHiragana(targetKana);

    if (isCorrect && !sheetResults[word.id]) {
      sounds.playCorrect();
      setSheetResults((prev) => ({ ...prev, [word.id]: true }));
      recordWordProgress(word.id, 'mastered');

      // Check if all words completed
      const nextCorrectCount = Object.keys(sheetResults).length + 1;
      if (nextCorrectCount === words.length) {
        sounds.playLevelUp();
        confetti({ particleCount: 120, spread: 90, origin: { y: 0.5 } });
      }
    }
  };

  const completedSheetCount = Object.values(sheetResults).filter(Boolean).length;

  const romajiRules = [
    { kana: 'し (shi)', romaji: 'shi hoặc si' },
    { kana: 'ち (chi)', romaji: 'chi hoặc ti' },
    { kana: 'つ (tsu)', romaji: 'tsu hoặc tu' },
    { kana: 'ふ (fu)', romaji: 'fu hoặc hu' },
    { kana: 'ん (n)', romaji: 'nn hoặc n\'' },
    { kana: 'っ (âm ngắt)', romaji: 'gõ đúp phụ âm (ví dụ: matte sang まって)' }
  ];

  const targetKanaStr = currentWord?.clean_kana || currentWord?.kana || '';
  const firstKanaHint = targetKanaStr.charAt(0);

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16 animate-in fade-in duration-300">
      {/* ── 1. HEADER BANNER ── */}
      {/* ── 1. HEADER ĐỒNG BỘ MẪU ẢNH 3 ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
            Luyện gõ tiếng Nhật {currentLevel || 'N5'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Gõ Romaji tự chuyển sang Hiragana / Katakana | {words.length} từ
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={lessonChoice}
            onChange={(e) => {
              sounds.playFlip();
              setLessonChoice(e.target.value);
            }}
            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-pink-500"
          >
            <option value="all">Tất cả bài ({currentLevel || 'N5'})</option>
            {(currentLevel === 'N4'
              ? Array.from({ length: 25 }, (_, i) => i + 26)
              : currentLevel === 'N3'
              ? Array.from({ length: 20 }, (_, i) => i + 1)
              : currentLevel === 'N2' || currentLevel === 'N1'
              ? Array.from({ length: 15 }, (_, i) => i + 1)
              : Array.from({ length: 25 }, (_, i) => i + 1)
            ).map((n) => (
              <option key={n} value={n}>
                Bài {n < 10 ? `0${n}` : n}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleShuffle}
            className="min-h-[36px] px-2.5 border border-slate-200 bg-white text-slate-700 hover:border-pink-300 hover:text-pink-600 transition-colors cursor-pointer shadow-2xs"
            title="Xáo trộn ngẫu nhiên"
          >
            <Shuffle size={15} />
          </button>
        </div>
      </div>

      <div className="ui-card p-3 sm:p-3.5">
        <div className="space-y-3">

          {/* Thanh chọn chế độ gõ chuẩn .ui-seg-group */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="ui-seg-group">
              <button
                type="button"
                onClick={function () { sounds.playFlip(); setViewType('single'); }}
                className={viewType === 'single' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
              >
                <Layers size={13} />
                <span>Luyện từng từ</span>
              </button>
              <button
                type="button"
                onClick={function () { sounds.playFlip(); setViewType('sheet'); }}
                className={viewType === 'sheet' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
              >
                <ListOrdered size={13} />
                <span>Toàn bài ({words.length})</span>
              </button>
            </div>

            {viewType === 'single' && (
              <div className="ui-seg-group">
                <button
                  type="button"
                  onClick={function () { sounds.playFlip(); setPracticeMode('vi_to_kana'); }}
                  className={practiceMode === 'vi_to_kana' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
                >
                  Nghĩa Việt sang Kana
                </button>
                <button
                  type="button"
                  onClick={function () { sounds.playFlip(); setPracticeMode('kanji_to_kana'); }}
                  className={practiceMode === 'kanji_to_kana' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
                >
                  Chữ Hán sang Kana
                </button>
                <button
                  type="button"
                  onClick={function () { sounds.playFlip(); setPracticeMode('audio_to_kana'); }}
                  className={practiceMode === 'audio_to_kana' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
                >
                  <Ear size={13} />
                  <span>Nghe âm</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={function () { setShowRomajiGuide(!showRomajiGuide); }}
              className="text-xs font-bold text-slate-500 hover:text-pink-600 flex items-center gap-1 cursor-pointer ml-auto"
            >
              <Info size={13} />
              <span>Bảng mẹo gõ Romaji</span>
            </button>
          </div>
        </div>
      </div>

      {/* Romaji Typing Rules Helper Accordion */}
      {showRomajiGuide && (
        <div className="p-4 rounded-2xl bg-white border border-pink-100 shadow-sm space-y-2 animate-in fade-in">
          <div className="flex justify-between items-center text-xs font-black text-slate-800">
            <span>QUY TẮC GÕ KANA BẰNG BÀN PHÍM LATIN (ROMAJI):</span>
            <button
              type="button"
              onClick={() => setShowRomajiGuide(false)}
              className="text-slate-400 hover:text-slate-700 cursor-pointer text-xs"
            >
              Đóng
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {romajiRules.map((r, i) => (
              <div key={i} className="p-2 rounded-xl bg-pink-50/40 text-[11.5px] border border-pink-100/60">
                <strong className="text-pink-700 font-jp">{r.kana}:</strong> {r.romaji}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 2A. CHẾ ĐỘ 1: LUYỆN TỪNG TỪ (FOCUS ARENA) ── */}
      {viewType === 'single' && (
        loading ? (
          <div className="py-20 text-center">
            <div className="w-10 h-10 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-bold text-slate-400">Đang chuẩn bị đề thi gõ...</p>
          </div>
        ) : currentWord ? (
          <div className={`p-6 sm:p-9 rounded-3xl bg-gradient-to-b from-white via-white to-rose-50/35 border shadow-lotus space-y-6 text-center max-w-2xl mx-auto relative overflow-hidden transition-all duration-300 ${feedback === 'correct' ? 'border-emerald-300 ring-4 ring-emerald-100/70' : feedback === 'wrong' ? 'border-rose-300 ring-4 ring-rose-100/70' : 'border-pink-200/80'}`}>
            {/* Thanh tiến độ mảnh tinh tế */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100">
              <div
                className="h-full bg-pink-600 transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }}
              />
            </div>

            {/* Trạng thái gọn sạch */}
            <div className="flex justify-between items-center text-xs font-semibold text-slate-500 pt-1">
              <span>
                Bài {currentWord.lesson_number} | Từ {currentIndex + 1}/{words.length}
              </span>

              <div className="flex items-center gap-3">
                {streak >= 2 && (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                    <Flame size={14} fill="#d97706" />
                    <span>Chuỗi {streak}</span>
                  </span>
                )}
                <span className="text-emerald-700 font-bold">{score} đúng</span>
              </div>
            </div>

            {/* Khu vực hiển thị từ cần gõ thanh lịch */}
            <div className="space-y-2 py-3">
              {practiceMode === 'vi_to_kana' && (
                <>
                  <span className="text-xs font-medium text-slate-400 block">
                    Nghĩa tiếng Việt
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug px-2">
                    {currentWord.clean_vietnamese || currentWord.vietnamese}
                  </h2>
                  {currentWord.kanji && currentWord.kanji !== '-' && currentWord.kanji !== '–' && /[\u4E00-\u9FAF]/.test(currentWord.kanji) && (
                    <div className="font-jp text-slate-600 text-base font-medium pt-1 inline-flex items-center justify-center gap-2 px-3.5 py-1 rounded-xl bg-slate-50 border border-slate-200/80">
                      <span className="text-[11px] font-sans font-bold text-slate-400">Hán tự</span>
                      <span className="text-lg font-bold text-slate-800">{currentWord.kanji}</span>
                    </div>
                  )}
                </>
              )}

              {practiceMode === 'kanji_to_kana' && (
                <>
                  <span className="text-xs font-medium text-slate-400 block">
                    Gõ cách đọc Kana
                  </span>
                  <h2 className="text-4xl sm:text-5xl font-black font-jp text-slate-900">
                    {(currentWord.kanji && currentWord.kanji !== '-' && currentWord.kanji !== '–') ? currentWord.kanji : (currentWord.clean_kana || currentWord.kana)}
                  </h2>
                  <div className="text-xs text-slate-500 font-medium pt-1">
                    {currentWord.clean_vietnamese || currentWord.vietnamese}
                  </div>
                </>
              )}

              {practiceMode === 'audio_to_kana' && (
                <div className="space-y-3">
                  <span className="text-xs font-medium text-slate-400 block">
                    Nghe phát âm và gõ Kana
                  </span>
                  <button
                    type="button"
                    onClick={() => speakJapanese(currentWord.clean_kana || currentWord.kana || currentWord.kanji)}
                    className="w-16 h-16 mx-auto bg-pink-600 hover:bg-pink-700 text-white flex items-center justify-center shadow-sm transition-all active:scale-95 cursor-pointer"
                    title="Nhấn để nghe lại phát âm"
                  >
                    <Volume2 size={28} />
                  </button>
                </div>
              )}
            </div>

            {showHint && (
              <div className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold inline-flex items-center gap-1.5">
                <Eye size={13} className="text-amber-600" />
                <span>Chữ đầu:</span>
                <strong className="text-sm font-jp text-pink-700">「{firstKanaHint}」</strong>
              </div>
            )}

            {/* Khung gõ tối giản chuẩn studio */}
            <form onSubmit={handleCheck} className="max-w-md mx-auto space-y-3">
              <div className="relative">
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Gõ Romaji (ví dụ: watashi)"
                  value={userInput}
                  onChange={handleInputChange}
                  disabled={feedback === 'correct'}
                  className={`w-full px-5 py-4 rounded-2xl border-2 text-center font-jp font-semibold text-2xl sm:text-3xl tracking-wider shadow-inner focus:outline-none transition-all placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:tracking-normal placeholder:text-slate-400 ${
                    feedback === 'correct'
                      ? 'border-emerald-500 bg-emerald-50/70 text-emerald-800'
                      : feedback === 'wrong'
                      ? 'border-rose-500 bg-rose-50/70 text-rose-800'
                      : 'border-pink-200/90 bg-white text-slate-900 focus:border-rose-500 focus:ring-4 focus:ring-rose-100/70'
                  }`}
                />
              </div>

              {feedback === 'wrong' && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span>Đáp án đúng:</span>
                    <FuriganaWord
                      kanji={currentWord.kanji}
                      kana={currentWord.clean_kana || currentWord.kana}
                      showRomaji={false} forceFurigana={true}
                      size="base"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => speakJapanese(currentWord.clean_kana || currentWord.kana)}
                    className="p-1.5 bg-white border border-rose-200 text-rose-700 hover:bg-rose-100 cursor-pointer"
                    title="Nghe cách đọc đúng"
                  >
                    <Volume2 size={14} />
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!userInput.trim() || feedback === 'correct'}
                  className="flex-1 min-h-[46px] rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 hover:brightness-105 text-white font-extrabold text-sm shadow-lotus transition-all active:scale-[0.99] disabled:opacity-40 cursor-pointer"
                >
                  Kiểm tra (Enter)
                </button>

                {feedback === 'wrong' && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="px-5 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-colors cursor-pointer"
                  >
                    Bỏ qua
                  </button>
                )}
              </div>
            </form>

            {/* Quick First-character hint toggle & AI Memory Mnemonic Button */}
            <div className="pt-2 border-t border-pink-50 flex flex-wrap items-center justify-center gap-4">
              {!showHint && feedback !== 'wrong' && (
                <button
                  type="button"
                  onClick={() => setShowHint(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-amber-600 cursor-pointer transition-colors"
                >
                  <HelpCircle size={13} />
                  <span>Xem gợi ý chữ đầu</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  askAi(
                    'explain_vocab',
                    currentWord,
                    `AI Mẹo Nhớ Từ Vựng: ${currentWord.kanji || currentWord.kana}`
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-600 hover:text-pink-800 hover:underline cursor-pointer"
              >
                <Sparkles size={14} />
                <span>Nhờ AI gợi ý mẹo nhớ và ví dụ</span>
              </button>
            </div>
          </div>
        ) : null
      )}

      {/* ── 2B. CHẾ ĐỘ 2: LUYỆN TOÀN BÀI (FULL WORKSHEET MODE) ── */}
      {viewType === 'sheet' && (
        <div className="space-y-4">
          {/* Progress Header */}
          <div className="p-5 rounded-2xl bg-white border border-pink-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-black text-slate-900 flex items-center gap-2">
                <span>Tiến độ bài học:</span>
                <span className="text-pink-600 font-extrabold text-base">
                  {completedSheetCount} / {words.length} từ
                </span>
                <span className="text-xs text-slate-400 font-normal">
                  ({Math.round((completedSheetCount / (words.length || 1)) * 100)}%)
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Gõ Romaji vào ô tương ứng, khi gõ đúng máy sẽ tự động xác nhận màu xanh và tích lũy điểm!
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sounds.playFlip();
                  setSheetInputs({});
                  setSheetResults({});
                }}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw size={13} />
                <span>Làm lại từ đầu</span>
              </button>
            </div>
          </div>

          {/* Full Lesson Vocabularies Table / Cards */}
          <div className="grid grid-cols-1 gap-2.5">
            {words.map((item, idx) => {
              const isDone = !!sheetResults[item.id];
              const val = sheetInputs[item.id] || '';

              return (
                <div
                  key={item.id || idx}
                  className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                    isDone
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : 'bg-white border-pink-100 hover:border-pink-200 shadow-sm'
                  }`}
                >
                  {/* Left: Index & Word info */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-pink-100 text-pink-700'
                      }`}
                    >
                      {isDone ? <Check size={14} /> : idx + 1}
                    </span>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-extrabold text-slate-900">
                          {item.clean_vietnamese || item.vietnamese}
                        </span>
                        {!isDone && item.kanji && item.kanji !== '-' && item.kanji !== '–' && /[\u4E00-\u9FAF]/.test(item.kanji) && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-jp text-xs font-bold border border-slate-200/80">
                            {item.kanji}
                          </span>
                        )}
                        {isDone && (
                          <FuriganaWord
                            kanji={item.kanji}
                            kana={item.clean_kana || item.kana}
                            showRomaji={false}
                            forceFurigana={true}
                            size="base"
                          />
                        )}
                        <button
                          type="button"
                          onClick={function () { speakJapanese(item.kanji || item.clean_kana || item.kana); }}
                          className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Nghe gợi ý phát âm"
                        >
                          <Volume2 size={15} />
                        </button>
                      </div>


                    </div>
                  </div>

                  {/* Right: Typing Input */}
                  <div className="flex items-center gap-2 w-full md:w-72 shrink-0">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        placeholder="Gõ Romaji..."
                        value={val}
                        disabled={isDone}
                        onChange={(e) => handleSheetInputChange(item, e.target.value)}
                        className={`w-full px-4 py-2.5 rounded-xl border-2 text-base font-jp font-semibold tracking-wide transition-all focus:outline-none placeholder:font-sans placeholder:text-xs placeholder:font-medium ${
                          isDone
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                            : 'bg-white border-slate-200 text-slate-900 focus:border-rose-400 focus:ring-2 focus:ring-rose-100'
                        }`}
                      />
                      {isDone && (
                        <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-emerald-600">
                          <CheckCircle2 size={18} />
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        askAi(
                          'explain_vocab',
                          item,
                          `AI Phân Tích Từ Vựng: ${item.kanji || item.kana}`
                        )
                      }
                      className="p-2.5 rounded-xl text-pink-600 bg-pink-50 hover:bg-pink-100 transition-colors shrink-0"
                      title="Hỏi AI"
                    >
                      <Sparkles size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
