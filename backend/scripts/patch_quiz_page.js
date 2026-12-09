const fs = require('fs');
const file = 'd:/HocTap/Web_JLPT/frontend/src/pages/QuizPage.jsx';
let t = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

t = t.replace(
  "const [quizMode, setQuizMode] = useState('mixed'); // 'mixed' | 'jp_to_vi' | 'vi_to_jp' | 'kanji_to_reading'",
  "const [quizMode, setQuizMode] = useState('mixed');\n  const [pickedLessons, setPickedLessons] = useState([]);"
);

const newModes = `  const QUIZ_GRAMMAR_POOL = {
    N5: [
      { prompt: '私は毎朝７時（　）起きます。', opts: ['に', 'で', 'を', 'へ'], ans: 'に', ex: 'Trợ từ に đi sau mốc thời gian.' },
      { prompt: 'きのう、図書館（　）勉強しました。', opts: ['で', 'に', 'へ', 'と'], ans: 'で', ex: 'Trợ từ で chỉ địa điểm hành động.' },
      { prompt: 'バス（　）会社へ行きます。', opts: ['で', 'に', 'を', 'が'], ans: 'で', ex: 'Trợ từ で chỉ phương tiện.' },
      { prompt: 'ここで写真を（　）はいけません。', opts: ['撮って', '撮る', '撮った', '撮らない'], ans: '撮って', ex: 'Cấm đoán: V-てはいけません.' },
      { prompt: '日本語を話す（　）ができます。', opts: ['こと', 'もの', 'とき', 'ところ'], ans: 'こと', ex: 'Khả năng: V-ることができます.' },
      { prompt: '日本へ（　）ことがありますか。', opts: ['行った', '行く', '行って', '行かない'], ans: '行った', ex: 'Kinh nghiệm: V-たことがあります.' },
      { prompt: '宿題をして（　）、テレビを見ます。', opts: ['から', 'まで', 'ので', 'のに'], ans: 'から', ex: 'Trình tự: V-てから.' },
      { prompt: '東京は大阪（　）大きいです。', opts: ['より', 'ほど', 'から', 'まで'], ans: 'より', ex: 'So sánh hơn: AはBより...' }
    ],
    N4: [
      { prompt: '雨が降っている（　）、試合は中止です。', opts: ['ので', 'のに', 'ながら', 'ために'], ans: 'ので', ex: 'Nguyên nhân khách quan: 〜ので.' },
      { prompt: '音楽を聞き（　）、勉強します。', opts: ['ながら', 'あいだ', 'とおり', 'まま'], ans: 'ながら', ex: 'Làm hai việc cùng lúc: V-masu + ながら.' },
      { prompt: '会議の前に資料をコピーして（　）。', opts: ['おきます', 'あります', 'しまいます', 'みます'], ans: 'おきます', ex: 'Chuẩn bị sẵn: V-ておきます.' },
      { prompt: '窓が（　）いますよ。', opts: ['開いて', '開けて', '閉めて', '消して'], ans: '開いて', ex: 'Trạng thái tự động từ: 開いています.' },
      { prompt: '熱がありますから、早く寝た（　）いいです。', opts: ['ほうが', 'ことが', 'ものが', 'はずが'], ans: 'ほうが', ex: 'Lời khuyên: V-たほうがいいです.' },
      { prompt: '予報によると、明日は雪が降る（　）。', opts: ['そうです', 'ようです', 'はずです', 'つもりです'], ans: 'そうです', ex: 'Truyền đạt thông tin: 〜によると〜そうです.' }
    ],
    N3: [
      { prompt: '努力した（　）、試験に合格した。', opts: ['おかげで', 'せいで', 'わりに', 'くせに'], ans: 'おかげで', ex: 'Nguyên nhân tốt: 〜おかげで.' },
      { prompt: '雨が降っている（　）、傘もささずに歩いた。', opts: ['にもかかわらず', 'おかげで', 'したがって', 'ついでに'], ans: 'にもかかわらず', ex: 'Mặc dù: 〜にもかかわらず.' },
      { prompt: '駅に着く（　）、電車が出てしまった。', opts: ['とたんに', 'うちに', 'あいだに', 'ついでに'], ans: 'とたんに', ex: 'Ngay khi vừa: V-たとたんに.' },
      { prompt: '忘れない（　）、メモしておこう。', opts: ['うちに', 'あいだに', 'ままに', 'たびに'], ans: 'うちに', ex: 'Tranh thủ khi chưa: 〜ないうちに.' }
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
        const gPool = QUIZ_GRAMMAR_POOL[activeLevel] || QUIZ_GRAMMAR_POOL.N3;
        const built = [];
        for (let i = 0; i < questionCount; i++) {
          const g = gPool[i % gPool.length];
          const shuffledOpts = g.opts.slice().sort(function () { return 0.5 - Math.random(); });
          built.push({
            id: 'gr_' + activeLevel + '_' + i,
            question_text: g.prompt,
            prompt: 'Chọn đáp án ngữ pháp đúng điền vào （　）:',
            options: shuffledOpts,
            correct_answer: g.ans,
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
        setQuestions(res.data.questions);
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
  };`;

const s1 = t.indexOf('  const modeCards = [');
const e1 = t.indexOf('  const currentQ = questions[currentIndex]');
if (s1 < 0 || e1 < 0) throw new Error('modeCards markers missing');
t = t.slice(0, s1) + newModes + '\n\n' + t.slice(e1);

t = t.replace(
  '<div className="grid grid-cols-2 sm:grid-cols-4 gap-3">',
  '<div className="grid grid-cols-2 sm:grid-cols-3 gap-3">'
);

const lessonPickerBlock = `            {quizMode === 'by_lesson' && (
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

          {/* TÙY CHỈNH THÔNG SỐ BÀI THI */}`;

t = t.replace('          </div>\n\n          {/* TÙY CHỈNH THÔNG SỐ BÀI THI */}', lessonPickerBlock);

fs.writeFileSync(file, t, 'utf8');
console.log('QuizPage upgraded OK!');
