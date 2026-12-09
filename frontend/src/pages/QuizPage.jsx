import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { quizService, lessonService, speakJapanese } from '../services/api';
import FuriganaWord, { FuriganaSentence } from '../components/FuriganaWord';
import { n5n4FuriganaDict } from '../data/n5n4FuriganaDict';
import { sounds } from '../services/sounds';
import {
  CheckSquare,
  Shuffle,
  BookOpen,
  PenTool,
  Sparkles,
  Clock,
  Volume2,
  Trophy,
  Flame,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function QuizPage() {
  const { currentLevel, selectedLesson, setSelectedLesson, recordWordProgress, askAi } = useApp();

  const [gameState, setGameState] = useState('setup'); // 'setup' | 'playing' | 'result'
  const [quizMode, setQuizMode] = useState('mixed');
  const [pickedLessons, setPickedLessons] = useState([]);
  const [questionCount, setQuestionCount] = useState(10);
  const [timerSetting, setTimerSetting] = useState(20); // 10 | 20 | 30 | 0 (none)
  const [lessonsList, setLessonsList] = useState([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const timerRef = useRef(null);

  const activeLevel = currentLevel || 'N5';

  // Fetch lessons list for activeLevel
  useEffect(() => {
    let isMounted = true;
    const fetchLessons = async () => {
      try {
        const res = await lessonService.getLessons({ level: activeLevel });
        if (isMounted) {
          const list = Array.isArray(res.data) ? res.data : [];
          setLessonsList(list);
          if (list.length > 0 && selectedLesson !== 'all') {
            const hasCurrent = list.some(l => l.lesson_number === selectedLesson);
            if (!hasCurrent) {
              setSelectedLesson(list[0].lesson_number);
            }
          }
        }
      } catch (err) {
        console.error('Quiz fetch lessons error:', err);
      }
    };
    fetchLessons();
    return () => { isMounted = false; };
  }, [activeLevel]);

  const QUIZ_GRAMMAR_POOL = {
    N5: [
      { prompt: '私は毎朝７時（　）起きます。', opts: ['に', 'で', 'を', 'へ'], ans: 'に', ex: 'Trợ từ に đi sau mốc thời gian cụ thể (7時に).' },
      { prompt: 'きのう、図書館（　）勉強しました。', opts: ['で', 'に', 'へ', 'と'], ans: 'で', ex: 'Trợ từ で chỉ địa điểm diễn ra hành động.' },
      { prompt: 'バス（　）会社へ行きます。', opts: ['で', 'に', 'を', 'が'], ans: 'で', ex: 'Trợ từ で chỉ phương tiện di chuyển.' },
      { prompt: 'ここで写真を（　）はいけません。', opts: ['撮って', '撮る', '撮った', '撮らない'], ans: '撮って', ex: 'Mẫu câu cấm đoán: V-てはいけません.' },
      { prompt: '日本語を話す（　）ができます。', opts: ['こと', 'もの', 'とき', 'ところ'], ans: 'こと', ex: 'Mẫu câu khả năng: V-ることができます.' },
      { prompt: '日本へ（　）ことがありますか。', opts: ['行った', '行く', '行って', '行かない'], ans: '行った', ex: 'Kể kinh nghiệm đã từng làm: V-たことがあります.' },
      { prompt: '宿題をして（　）、テレビを見ます。', opts: ['から', 'まで', 'ので', 'のに'], ans: 'から', ex: 'Trình tự hành động: V-てから (sau khi làm gì).' },
      { prompt: '東京は大阪（　）大きいです。', opts: ['より', 'ほど', 'から', 'まで'], ans: 'より', ex: 'So sánh hơn: AはBより + Tính từ.' },
      { prompt: '部屋に机（　）いすがあります。', opts: ['と', 'に', 'で', 'を'], ans: 'と', ex: 'Trợ từ と liệt kê đầy đủ 2 danh từ (và).' },
      { prompt: 'あしたは休み（　）、ゆっくり寝ます。', opts: ['ですから', 'ですが', 'でも', 'のでに'], ans: 'ですから', ex: 'Nêu nguyên nhân lịch sự: Danh từ + ですから.' }
    ],
    N4: [
      { prompt: '雨が降っている（　）、試合は中止です。', opts: ['ので', 'のに', 'ながら', 'ために'], ans: 'ので', ex: 'Nguyên nhân khách quan, lịch sự: 〜ので.' },
      { prompt: '音楽を聞き（　）、勉強します。', opts: ['ながら', 'あいだ', 'とおり', 'まま'], ans: 'ながら', ex: 'Làm hai hành động song song: V-masu + ながら.' },
      { prompt: '会議の前に資料をコピーして（　）。', opts: ['おきます', 'あります', 'しまいます', 'みます'], ans: 'おきます', ex: 'Chuẩn bị sẵn trước: V-ておきます.' },
      { prompt: '窓が（　）いますよ。', opts: ['開いて', '開けて', '閉めて', '消して'], ans: '開いて', ex: 'Trạng thái của tự động từ: 開いています.' },
      { prompt: '熱がありますから、早く寝た（　）いいです。', opts: ['ほうが', 'ことが', 'ものが', 'はずが'], ans: 'ほうが', ex: 'Đưa ra lời khuyên: V-たほうがいいです.' },
      { prompt: '予報によると、明日は雪が降る（　）。', opts: ['そうです', 'ようです', 'はずです', 'つもりです'], ans: 'そうです', ex: 'Truyền đạt lại nguồn tin: 〜によると〜そうです.' },
      { prompt: '電車に傘を忘れて（　）。', opts: ['しまいました', 'おきました', 'みました', 'ありました'], ans: 'しまいました', ex: 'Diễn tả sự tiếc nuối/lỡ làm: V-てしまいました.' },
      { prompt: '日本語が話せる（　）なりました。', opts: ['ように', 'ために', 'そうに', 'だけに'], ans: 'ように', ex: 'Biến đổi năng lực: V-khả năng + ようになりました.' }
    ],
    N3: [
      { prompt: '努力した（　）、試験に合格した。', opts: ['おかげで', 'せいで', 'わりに', 'くせに'], ans: 'おかげで', ex: 'Nhờ vào nguyên nhân tốt: 〜おかげで.' },
      { prompt: '雨が降っている（　）、傘もささずに歩いた。', opts: ['にもかかわらず', 'おかげで', 'したがって', 'ついでに'], ans: 'にもかかわらず', ex: 'Mặc dù (nghịch cảnh): 〜にもかかわらず.' },
      { prompt: '駅に着く（　）、電車が出てしまった。', opts: ['とたんに', 'うちに', 'あいだに', 'ついでに'], ans: 'とたんに', ex: 'Ngay khoảnh khắc vừa: V-たとたんに / V-るとたんに.' },
      { prompt: '忘れない（　）、メモしておこう。', opts: ['うちに', 'あいだに', 'ままに', 'たびに'], ans: 'うちに', ex: 'Tranh thủ khi chưa: V-ないうちに.' },
      { prompt: '彼はこの町に住んでいる（　）、道を知らない。', opts: ['わりには', 'おかげで', 'ばかりに', 'につれて'], ans: 'わりには', ex: 'So với tiêu chuẩn thì bất ngờ: 〜わりには.' },
      { prompt: '年を取る（　）、健康が大切だと感じる。', opts: ['につれて', 'おかげで', 'くせに', 'かわりに'], ans: 'につれて', ex: 'Biến đổi song hành theo thời gian: 〜につれて.' }
    ],
    N2: [
      { prompt: 'この計画は予算の都合（　）、延期となった。', opts: ['上', '際', '末', '限り'], ans: '上', ex: 'Xét trên phương diện / do lý do: 〜上（じょう）.' },
      { prompt: '何度説明した（　）、彼は納得しなかった。', opts: ['ところで', 'ものの', 'ばかりに', 'うえで'], ans: 'ところで', ex: 'Dù có làm thế nào cũng vô ích: V-たところで.' },
      { prompt: '厳しい審査を経た（　）、ようやく採用された。', opts: ['末に', 'うちに', 'ついでに', 'わりに'], ans: '末に', ex: 'Sau quá trình dài gian nan: 〜末に.' },
      { prompt: '社長の方針に（　）、新しい制度を導入する。', opts: ['沿って', '反して', '対して', '比べて'], ans: '沿って', ex: 'Tuân theo phương châm/chính sách: 〜に沿って.' },
      { prompt: '急な変更（　）、ご迷惑をおかけします。', opts: ['につき', 'をめぐって', 'をはじめ', 'に際して'], ans: 'につき', ex: 'Thông báo trang trọng "vì lý do": 〜につき.' },
      { prompt: '天気（　）では、明日のイベントは中止になる。', opts: ['次第', '限り', 'ばかり', 'どころ'], ans: '次第', ex: 'Tùy thuộc vào: Danh từ + 次第で.' }
    ],
    N1: [
      { prompt: '彼女の活躍は、まさに目を見張る（　）がある。', opts: ['もの', 'こと', 'わけ', 'はず'], ans: 'もの', ex: 'Cảm thán sâu sắc: 〜ものがある.' },
      { prompt: 'いかなる困難（　）、最後までやり抜く決意だ。', opts: ['であれ', 'とあって', 'ならでは', 'ともなく'], ans: 'であれ', ex: 'Bất kể là khó khăn nào: いかなるNであれ.' },
      { prompt: 'この伝統工芸は、京都（　）の繊細さがある。', opts: ['ならでは', 'ばかりに', 'ごとき', 'ながらも'], ans: 'ならでは', ex: 'Chỉ riêng nơi đó mới có: Nならではの.' },
      { prompt: '長年の研究の成果が、今（　）花開こうとしている。', opts: ['まさに', 'ただちに', 'かりに', 'せめて'], ans: 'まさに', ex: 'Đúng lúc / quả thực đang: まさに〜ようとしている.' },
      { prompt: 'そのニュースを聞く（　）、彼は部屋を飛び出した。', opts: ['なり', 'がてら', 'そばから', 'ながらに'], ans: 'なり', ex: 'Vừa mới nghe xong lập tức làm hành động tiếp: V-るなり.' },
      { prompt: 'プロ（　）もの、常に最高の品質を追求すべきだ。', opts: ['たる', 'ごとき', 'めいた', 'ながら'], ans: 'たる', ex: 'Với tư cách là một người chuyên nghiệp: Nたるもの.' }
    ]
  };

  const modeCards = [
    { id: 'mixed', title: 'Đề thi tổng hợp', badge: 'Chuẩn JLPT', desc: 'Trộn Từ vựng, Kanji & Ngữ pháp ' + activeLevel, icon: Shuffle },
    { id: 'kanji_to_reading', title: 'Chữ Hán Kanji', badge: 'Hán tự', desc: 'Cách đọc, Hán Việt và từ ghép', icon: Sparkles },
    { id: 'grammar', title: 'Ngữ pháp JLPT', badge: 'Ngữ pháp', desc: 'Trợ từ, chia thể & điền chỗ trống', icon: CheckSquare },
    { id: 'by_lesson', title: 'Theo bài học', badge: 'Chọn nhiều bài', desc: 'Tick chọn nhiều bài để luyện thi', icon: BookOpen },
    { id: 'jp_to_vi', title: 'Nhật sang Việt', badge: 'Đọc hiểu', desc: 'Phản xạ nhận diện nghĩa nhanh', icon: BookOpen },
    { id: 'vi_to_jp', title: 'Việt sang Nhật', badge: 'Diễn đạt', desc: 'Nhớ chính xác từ tiếng Nhật', icon: PenTool }
  ];

  function togglePickedLesson(num) {
    sounds.playFlip();
    setPickedLessons(function (prev) {
      if (prev.indexOf(num) !== -1) return prev.filter(function (x) { return x !== num; });
      return prev.concat([num]).sort(function (a, b) { return a - b; });
    });
  }

  const startQuiz = async function () {
    sounds.playFlip();
    setQuizLoading(true);
    setErrorMsg('');
    try {
      if (quizMode === 'grammar') {
        const gPool = (QUIZ_GRAMMAR_POOL[activeLevel] || QUIZ_GRAMMAR_POOL.N5).slice().sort(function () { return 0.5 - Math.random(); });
        const built = [];
        for (let i = 0; i < questionCount; i++) {
          const g = gPool[i % gPool.length];
          const shuffledOpts = g.opts.slice().sort(function () { return 0.5 - Math.random(); });
          built.push({
            id: 'gr_' + activeLevel + '_' + i,
            question: g.prompt,
            prompt: 'Chọn đáp án ngữ pháp đúng điền vào （　）:',
            options: shuffledOpts,
            correct_answer: g.ans,
            audio_text: g.prompt.replace('（　）', g.ans),
            explanation: g.ex,
            mode: 'grammar'
          });
        }
        setQuestions(built);
        setCurrentIndex(0);
        setScore(0);
        setStreak(0);
        setSelectedOption(null);
        setIsAnswerSubmitted(false);
        setGameState('playing');
        setTimeLeft(timerSetting > 0 ? timerSetting : 999);
        return;
      }

      if (quizMode === 'by_lesson' && pickedLessons.length > 0) {
        const perLesson = Math.max(2, Math.ceil(questionCount / pickedLessons.length));
        const allQ = [];
        for (let i = 0; i < pickedLessons.length; i++) {
          const r = await quizService.generateQuiz({
            lesson: pickedLessons[i],
            count: perLesson,
            mode: 'mixed',
            level: activeLevel
          });
          if (r && r.data && r.data.success && Array.isArray(r.data.questions)) {
            r.data.questions.forEach(function (q) { allQ.push(q); });
          }
        }
        if (allQ.length > 0) {
          setQuestions(allQ.sort(function () { return 0.5 - Math.random(); }).slice(0, questionCount));
          setCurrentIndex(0);
          setScore(0);
          setStreak(0);
          setSelectedOption(null);
          setIsAnswerSubmitted(false);
          setGameState('playing');
          setTimeLeft(timerSetting > 0 ? timerSetting : 999);
          return;
        }
      }

      const apiMode = quizMode === 'by_lesson' ? 'mixed' : quizMode;
      let res = await quizService.generateQuiz({
        lesson: selectedLesson === 'all' ? 'all' : selectedLesson,
        count: questionCount,
        mode: apiMode,
        level: activeLevel
      });

      if ((!res.data?.success || !res.data.questions?.length) && selectedLesson !== 'all') {
        res = await quizService.generateQuiz({
          lesson: 'all',
          count: questionCount,
          mode: apiMode,
          level: activeLevel
        });
      }

      if (res.data?.success && res.data.questions?.length > 0) {
        let finalQuestions = res.data.questions;
        // Nếu chế độ tổng hợp (mixed), trộn thêm 30% câu ngữ pháp JLPT chuẩn để đề đa dạng và hay hơn
        if (quizMode === 'mixed' && QUIZ_GRAMMAR_POOL[activeLevel]) {
          const grammarTarget = Math.max(2, Math.floor(questionCount * 0.3));
          const gPool = QUIZ_GRAMMAR_POOL[activeLevel].slice().sort(function () { return 0.5 - Math.random(); }).slice(0, grammarTarget);
          const gBuilt = gPool.map(function (g, idx) {
            return {
              id: 'mix_gr_' + idx,
              question: g.prompt,
              prompt: 'Chọn đáp án ngữ pháp đúng điền vào （　）:',
              options: g.opts.slice().sort(function () { return 0.5 - Math.random(); }),
              correct_answer: g.ans,
              audio_text: g.prompt.replace('（　）', g.ans),
              explanation: g.ex,
              mode: 'grammar'
            };
          });
          finalQuestions = finalQuestions
            .slice(0, Math.max(1, questionCount - gBuilt.length))
            .concat(gBuilt)
            .sort(function () { return 0.5 - Math.random(); });
        }
        setQuestions(finalQuestions);
        setCurrentIndex(0);
        setScore(0);
        setStreak(0);
        setSelectedOption(null);
        setIsAnswerSubmitted(false);
        setGameState('playing');
        setTimeLeft(timerSetting > 0 ? timerSetting : 999);
      } else {
        setErrorMsg('Chưa có đủ dữ liệu cấp độ ' + activeLevel + ' để tạo bài thi. Vui lòng chọn phạm vi khác.');
      }
    } catch (err) {
      console.error('Quiz start error:', err);
      setErrorMsg('Lỗi kết nối khi nạp đề thi. Vui lòng thử lại.');
    } finally {
      setQuizLoading(false);
    }
  };

  const currentQ = questions[currentIndex] || questions[0] || null;

  // Timer Countdown
  useEffect(() => {
    if (gameState !== 'playing' || isAnswerSubmitted || timerSetting === 0) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSelectOption('__TIMEOUT__');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [gameState, currentIndex, isAnswerSubmitted, timerSetting]);

  const handleSelectOption = (opt) => {
    if (isAnswerSubmitted || !currentQ) return;

    clearInterval(timerRef.current);
    setSelectedOption(opt);
    setIsAnswerSubmitted(true);

    const isCorrect = opt === currentQ.correct_answer;
    if (isCorrect) {
      sounds.playCorrect();
      setScore((prev) => prev + 1);
      setStreak((prev) => prev + 1);
      if (currentQ.id) recordWordProgress(currentQ.id, 'mastered');
    } else {
      sounds.playWrong();
      setStreak(0);
      if (currentQ.id) recordWordProgress(currentQ.id, 'needs_review');
    }
  };

  const handleNextQuestion = () => {
    sounds.playFlip();
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
      setTimeLeft(timerSetting > 0 ? timerSetting : 999);
    } else {
      setGameState('result');
      sounds.playLevelUp();
      confetti({ particleCount: 110, spread: 85, origin: { y: 0.5 } });
    }
  };

  const fallbackLessons = activeLevel === 'N4'
    ? Array.from({ length: 25 }, (_, i) => i + 26)
    : Array.from({ length: 25 }, (_, i) => i + 1);

  return (
    <div className="space-y-4 sm:space-y-5 max-w-4xl mx-auto pb-16 page-reveal">
      {/* ── 1. SETUP STATE ── */}
      {gameState === 'setup' && (
        <>
          {/* Header tối giản gọn đẹp */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
                Trắc nghiệm {activeLevel}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 mb-0">
                Chọn dạng câu hỏi và phạm vi ôn tập
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Chọn dạng câu hỏi — Thiết kế mới tinh gọn, cao cấp */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 block">
              Dạng câu hỏi
            </span>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {modeCards.map(function (m) {
                const Icon = m.icon;
                const isSelected = quizMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={function () { sounds.playFlip(); setQuizMode(m.id); }}
                    className={
                      'min-h-[42px] px-3 py-2 border transition-all cursor-pointer flex items-center gap-2 text-left ' +
                      (isSelected
                        ? 'bg-pink-600 border-pink-600 text-white shadow-xs'
                        : 'bg-white border-slate-200 hover:border-pink-300 text-slate-700 hover:text-slate-900')
                    }
                  >
                    <Icon size={14} className={'shrink-0 ' + (isSelected ? 'text-white' : 'text-pink-600')} />
                    <span className="text-xs font-bold truncate leading-tight">
                      {m.title}
                    </span>
                  </button>
                );
              })}
            </div>
            {quizMode === 'by_lesson' && (
              <div className="ui-card p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800">
                    Tick chọn các bài học muốn thi ({pickedLessons.length} bài đã chọn):
                  </span>
                  {pickedLessons.length > 0 && (
                    <button
                      type="button"
                      onClick={function () { setPickedLessons([]); }}
                      className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Bỏ chọn tất cả
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-1.5">
                  {(lessonsList.length > 0 ? lessonsList.map(function (l) { return l.lesson_number; }) : fallbackLessons).map(function (n) {
                    const checked = pickedLessons.indexOf(n) !== -1;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={function () { togglePickedLesson(n); }}
                        className={'h-9 text-xs font-extrabold border transition-colors cursor-pointer ' + (checked ? 'bg-pink-600 text-white border-pink-600' : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-pink-300')}
                      >
                        B{n}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* TÙY CHỈNH THÔNG SỐ BÀI THI */}
          <div className="p-6 rounded-3xl bg-white border border-pink-100 shadow-sm space-y-6">
            <h3 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center text-xs">◎</span>
              <span>Tùy chỉnh thông số bài thi</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {/* Scope of lesson */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">
                  Phạm vi bài học ({activeLevel})
                </label>
                <select
                  value={selectedLesson}
                  onChange={(e) => setSelectedLesson(e.target.value === 'all' ? 'all' : parseInt(e.target.value, 10))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 bg-pink-50/40 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-500 truncate cursor-pointer"
                >
                  <option value="all">Toàn bộ giáo trình cấp độ {activeLevel}</option>
                  {lessonsList.length > 0 ? (
                    lessonsList.map((l) => (
                      <option key={l.lesson_number} value={l.lesson_number}>
                        Bài {l.lesson_number < 10 ? `0${l.lesson_number}` : l.lesson_number}: {l.title}
                      </option>
                    ))
                  ) : (
                    fallbackLessons.map((n) => (
                      <option key={n} value={n}>
                        Bài {n < 10 ? `0${n}` : n}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {/* Number of questions */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">
                  Số lượng câu hỏi
                </label>
                <div className="flex gap-2">
                  {[5, 10, 20].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setQuestionCount(num)}
                      className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        questionCount === num
                          ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                          : 'bg-white text-slate-700 border-pink-100 hover:bg-pink-50'
                      }`}
                    >
                      {num} câu
                    </button>
                  ))}
                </div>
              </div>

              {/* Timer per question */}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">
                  Thời gian / câu
                </label>
                <div className="flex gap-2">
                  {[
                    { val: 10, label: '10s' },
                    { val: 20, label: '20s' },
                    { val: 30, label: '30s' },
                    { val: 0, label: 'Tự do' }
                  ].map((t) => (
                    <button
                      key={t.val}
                      type="button"
                      onClick={() => setTimerSetting(t.val)}
                      className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        timerSetting === t.val
                          ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                          : 'bg-white text-slate-700 border-pink-100 hover:bg-pink-50'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Start Button */}
            <button
              type="button"
              disabled={quizLoading}
              onClick={startQuiz}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-pink-600 via-rose-500 to-pink-500 hover:from-pink-500 hover:to-rose-600 text-white font-extrabold text-sm shadow-lotus hover:shadow-lotus-lg flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              {quizLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Sparkles size={18} />
              )}
              <span>{quizLoading ? 'Đang tạo bộ đề thi chuẩn...' : 'Bắt đầu làm bài thi ngay'}</span>
            </button>
          </div>
        </>
      )}

      {/* ── 2. PLAYING STATE ── */}
      {gameState === 'playing' && currentQ && (
        <div className="space-y-4 max-w-2xl mx-auto">
          {/* Top Bar: Progress + Timer + Streak */}
          <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-pink-100 text-pink-700 font-extrabold text-xs">
                Câu {currentIndex + 1} / {questions.length}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                Bài {currentQ.lesson_number}
              </span>
              {streak >= 2 && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold animate-pulse">
                  <Flame size={13} fill="#f59e0b" />
                  <span>Chuỗi {streak}</span>
                </span>
              )}
            </div>

            {timerSetting > 0 && (
              <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                timeLeft <= 5
                  ? 'bg-rose-50 text-rose-600 border-rose-200 animate-bounce'
                  : 'bg-white text-slate-600 border-pink-100'
              }`}>
                <Clock size={14} />
                <span>{timeLeft}s</span>
              </div>
            )}
          </div>

          <div className="w-full h-1.5 rounded-full bg-pink-100 overflow-hidden">
            <div
              className="h-full bg-pink-600 rounded-full transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          {/* Question Card */}
          <div className="p-8 rounded-3xl bg-white border border-pink-100 shadow-lotus space-y-6 text-center relative">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
              {currentQ.prompt}
            </span>

            <div className="flex items-center justify-center gap-3">
              <div>
                {currentQ.mode === 'jp_to_vi' ? (
                  <FuriganaWord
                    kanji={currentQ.kanji || currentQ.question}
                    kana={currentQ.kana || currentQ.audio_text}
                    romaji={currentQ.romaji}
                    forceFurigana={true}
                    showRomaji={false}
                    size="4xl"
                  />
                ) : (
                  <h2 className="text-3xl sm:text-5xl font-black font-jp text-slate-900 tracking-wide break-words">
                    {/[\u4E00-\u9FAF]/.test(currentQ.question) ? (
                      <FuriganaSentence
                        text={currentQ.question}
                        forceFurigana={true}
                        showRomaji={false}
                        size="3xl"
                      />
                    ) : (
                      currentQ.question
                    )}
                  </h2>
                )}
              </div>
              {currentQ.audio_text && (
                <button
                  type="button"
                  onClick={() => speakJapanese(currentQ.audio_text)}
                  className="w-9 h-9 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Nghe phát âm"
                >
                  <Volume2 size={18} />
                </button>
              )}
            </div>

            {/* 4 Options Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {currentQ.options.map((opt, idx) => {
                let btnStyle = 'bg-white border-pink-100 text-slate-800 hover:border-pink-300 hover:bg-pink-50/50';

                if (isAnswerSubmitted) {
                  if (opt === currentQ.correct_answer) {
                    btnStyle = 'bg-emerald-500 text-white border-emerald-600 shadow-md scale-[1.02]';
                  } else if (selectedOption === opt) {
                    btnStyle = 'bg-rose-500 text-white border-rose-600';
                  } else {
                    btnStyle = 'bg-slate-50 text-slate-400 border-slate-200 opacity-50';
                  }
                }

                const optClean = opt.replace(/\s+/g, '');
                const optInfo = currentQ.options_data?.find(function(d) {
                  return (
                    d.text === opt ||
                    (d.text && d.text.replace(/\s+/g, '') === optClean) ||
                    d.kanji === opt ||
                    (d.kanji && d.kanji.replace(/\s+/g, '') === optClean)
                  );
                });
                const dictEntry = (typeof n5n4FuriganaDict === 'object' && n5n4FuriganaDict) ? (n5n4FuriganaDict[opt] || n5n4FuriganaDict[optClean]) : null;
                const resolvedKana = optInfo?.kana || dictEntry?.kana || '';
                const resolvedKanji = optInfo?.kanji || opt;
                const hasKanji = /[\u4E00-\u9FAF\u3400-\u4DBF]/.test(opt);
                const isSelectedOrCorrect = isAnswerSubmitted && (opt === currentQ.correct_answer || selectedOption === opt);

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isAnswerSubmitted}
                    onClick={function() { handleSelectOption(opt); }}
                    className={`p-4 rounded-2xl border font-bold text-sm text-left flex items-center justify-between transition-all active:scale-95 cursor-pointer ${btnStyle}`}
                  >
                    <div className="pr-2 leading-relaxed flex items-center min-w-0">
                      {hasKanji ? (
                        resolvedKana ? (
                          <FuriganaWord
                            kanji={resolvedKanji}
                            kana={resolvedKana}
                            forceFurigana={true}
                            showRomaji={false}
                            size="base"
                            className="text-left"
                            kanjiClassName={isSelectedOrCorrect ? 'text-white' : ''}
                            furiganaClassName={isSelectedOrCorrect ? 'text-white/90' : 'text-pink-600'}
                          />
                        ) : (
                          <FuriganaSentence
                            text={opt}
                            forceFurigana={true}
                            showRomaji={false}
                            size="base"
                            kanjiClassName={isSelectedOrCorrect ? 'text-white' : ''}
                            furiganaClassName={isSelectedOrCorrect ? 'text-white/90' : 'text-pink-600'}
                          />
                        )
                      ) : (
                        <span className="truncate">{opt}</span>
                      )}
                    </div>
                    <span className="w-6 h-6 rounded-lg bg-black/5 flex items-center justify-center text-xs font-black shrink-0">
                      {String.fromCharCode(65 + idx)}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Explanation & AI Button after submit */}
            {isAnswerSubmitted && (
              <div className="p-4 rounded-2xl bg-pink-50/70 border border-pink-100 text-left space-y-2 animate-in fade-in">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-pink-700">Giải thích đáp án:</span>
                  <button
                    type="button"
                    onClick={() => askAi('explain_quiz', currentQ, `AI Giải Thích: ${currentQ.question}`)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-pink-200 text-pink-700 text-xs font-bold flex items-center gap-1 hover:bg-pink-50 transition-colors cursor-pointer"
                  >
                    <Sparkles size={13} className="text-pink-600" />
                    <span>Hỏi AI chi tiết</span>
                  </button>
                </div>
                <div className="text-xs text-slate-700 mb-0 leading-relaxed">
                  <FuriganaSentence
                    text={currentQ.explanation}
                    level={activeLevel}
                    size="xs"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Next Button */}
          {isAnswerSubmitted && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleNextQuestion}
                className="px-6 py-3 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm shadow-lotus flex items-center gap-2 transition-all hover:scale-105 cursor-pointer"
              >
                <span>{currentIndex === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo'}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── 3. RESULT STATE ── */}
      {gameState === 'result' && (
        <div className="p-8 sm:p-12 rounded-3xl bg-white border border-pink-100 shadow-lotus text-center space-y-5 max-w-lg mx-auto animate-in zoom-in-95">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-pink-600 to-rose-500 text-white flex items-center justify-center mx-auto shadow-lotus">
            <Trophy size={40} />
          </div>

          <div>
            <h2 className="text-2xl font-black text-slate-900 mb-1">
              Hoàn Thành Bài Thi!
            </h2>
            <p className="text-xs text-slate-500">
              Bạn đã hoàn thành bài kiểm tra trắc nghiệm format JLPT {activeLevel}.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-pink-50/50 border border-pink-100 flex justify-around">
            <div>
              <span className="text-3xl font-black text-pink-600">
                {questions.length > 0 ? Math.round((score / questions.length) * 100) : 0}%
              </span>
              <span className="text-xs text-slate-400 block font-bold mt-0.5">Tỷ lệ đúng</span>
            </div>
            <div className="w-px bg-pink-200" />
            <div>
              <span className="text-3xl font-black text-emerald-600">
                {score}/{questions.length}
              </span>
              <span className="text-xs text-slate-400 block font-bold mt-0.5">Câu chính xác</span>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setGameState('setup')}
              className="flex-1 py-3 rounded-2xl border border-pink-200 text-slate-700 font-bold text-xs hover:bg-pink-50 transition-colors cursor-pointer"
            >
              Đổi thông số đề thi
            </button>
            <button
              type="button"
              onClick={startQuiz}
              className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-500 text-white font-bold text-xs shadow-lotus hover:scale-105 transition-transform cursor-pointer"
            >
              Làm lại đề mới
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
