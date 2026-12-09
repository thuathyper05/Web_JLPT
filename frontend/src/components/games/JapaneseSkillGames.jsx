import React, { useState, useEffect } from 'react';
import { speakJapanese } from '../../services/api';
import { sounds } from '../../services/sounds';
import { Heart, Volume2, Flame, Sparkles, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

// 4 TRÒ CHƠI KỸ NĂNG TIẾNG NHẬT MỚI (Sáng đẹp, tương tác trực quan, giải thích chi tiết khi sai):
// 1. listen_bell: Chuông Gió Nghe Hiểu (Nghe giọng Nhật, chọn chuông gió Furin đúng)
// 2. particle_bridge: Cây Cầu Trợ Từ (Chọn tấm ván trợ từ đúng để ghép cầu qua suối)
// 3. verb_dojo: Võ Đường Chia Động Từ (Luyện chia thể ます / て / ない / た / khả năng)
// 4. grammar_lantern: Đèn Lồng Ngữ Pháp (Thắp sáng dãy đèn lồng phố Nhật bằng ngữ pháp chuẩn JLPT)
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const PARTICLE_BANK = {
  N5: [
    { q: 'わたし ___ がくせいです。', ans: 'は', opts: ['は', 'を', 'に', 'で'], trans: 'Tôi là học sinh.', ex: 'Trợ từ は đánh dấu chủ đề của câu.' },
    { q: 'まいにち コーヒー ___ のみます。', ans: 'を', opts: ['を', 'が', 'へ', 'と'], trans: 'Mỗi ngày tôi uống cà phê.', ex: 'Trợ từ を đứng sau tân ngữ trực tiếp của ngoại động từ.' },
    { q: 'がっこう ___ べんきょうします。', ans: 'で', opts: ['で', 'に', 'へ', 'が'], trans: 'Tôi học bài ở trường.', ex: 'Trợ từ で chỉ địa điểm diễn ra hành động.' },
    { q: 'しちじ ___ おきます。', ans: 'に', opts: ['に', 'で', 'を', 'は'], trans: 'Tôi thức dậy lúc 7 giờ.', ex: 'Trợ từ に đi kèm mốc thời gian cụ thể (giờ, ngày, thứ).' },
    { q: 'ともだち ___ えいがを みます。', ans: 'と', opts: ['と', 'で', 'に', 'を'], trans: 'Tôi xem phim cùng với bạn.', ex: 'Trợ từ と mang nghĩa "cùng với ai đó".' },
    { q: 'でんしゃ ___ かいしゃへ いきます。', ans: 'で', opts: ['で', 'に', 'を', 'は'], trans: 'Tôi đi công ty bằng tàu điện.', ex: 'Trợ từ で chỉ phương tiện di chuyển.' },
    { q: 'きょうと ___ いきたいです。', ans: 'へ', opts: ['へ', 'を', 'で', 'が'], trans: 'Tôi muốn đi đến Kyoto.', ex: 'Trợ từ へ chỉ phương hướng di chuyển (đọc là e).' },
    { q: 'くじ ___ ごじまで はたらきます。', ans: 'から', opts: ['から', 'まで', 'に', 'と'], trans: 'Tôi làm việc từ 9 giờ đến 5 giờ.', ex: 'から...まで mang nghĩa "từ ... đến ...".' }
  ],
  N4: [
    { q: 'あめ ___ ふっています。', ans: 'が', opts: ['が', 'を', 'で', 'へ'], trans: 'Trời đang mưa.', ex: 'Trợ từ が đi với hiện tượng tự nhiên và tự động từ.' },
    { q: 'はし ___ ごはんを たべます。', ans: 'で', opts: ['で', 'に', 'を', 'と'], trans: 'Tôi ăn cơm bằng đũa.', ex: 'Trợ từ で chỉ công cụ, dụng cụ thực hiện hành động.' },
    { q: 'にほんご ___ わかりますか。', ans: 'が', opts: ['が', 'を', 'に', 'で'], trans: 'Bạn có hiểu tiếng Nhật không?', ex: 'Động từ chỉ năng lực (わかる, できる) dùng trợ từ が.' },
    { q: 'えき ___ ちかいです。', ans: 'から', opts: ['から', 'を', 'で', 'へ'], trans: 'Gần nhà ga (tính từ nhà ga).', ex: 'A から ちかい diễn tả khoảng cách từ mốc A.' },
    { q: 'ドア ___ あいています。', ans: 'が', opts: ['が', 'を', 'に', 'で'], trans: 'Cửa đang mở.', ex: 'Tự động từ あいている mô tả trạng thái dùng trợ từ が.' },
    { q: 'せんせい ___ しつもんしました。', ans: 'に', opts: ['に', 'を', 'で', 'が'], trans: 'Tôi đã hỏi thầy giáo.', ex: 'Trợ từ に chỉ đối tượng tiếp nhận hành động.' }
  ],
  N3: [
    { q: 'かれは えいご ___ はなせます。', ans: 'が', opts: ['が', 'を', 'に', 'で'], trans: 'Anh ấy có thể nói tiếng Anh.', ex: 'Thể khả năng thường dùng trợ từ が cho đối tượng.' },
    { q: 'しけん ___ ごうかくしました。', ans: 'に', opts: ['に', 'を', 'で', 'へ'], trans: 'Tôi đã đỗ kỳ thi.', ex: 'Cụm cố định: 試験に合格する (đỗ kỳ thi).' },
    { q: 'にほんの せいかつ ___ なれました。', ans: 'に', opts: ['に', 'を', 'で', 'と'], trans: 'Tôi đã quen với cuộc sống ở Nhật.', ex: 'Cụm cố định: N に慣れる (quen với N).' },
    { q: 'かぜ ___ がっこうを やすみました。', ans: 'で', opts: ['で', 'に', 'を', 'が'], trans: 'Tôi nghỉ học vì bị cảm.', ex: 'Trợ từ で chỉ nguyên nhân (bệnh, tai nạn, thiên tai).' },
    { q: 'この ケーキは たまご ___ つくられています。', ans: 'から', opts: ['から', 'を', 'に', 'へ'], trans: 'Chiếc bánh này được làm từ trứng.', ex: 'Nguyên liệu biến đổi tính chất dùng から.' },
    { q: 'わたしは かれ ___ せが たかいです。', ans: 'より', opts: ['より', 'ほど', 'まで', 'から'], trans: 'Tôi cao hơn anh ấy.', ex: 'Trợ từ より dùng trong câu so sánh hơn.' }
  ]
};

const VERB_BANK = {
  N5: [
    { base: '食べます (たべます)', targetForm: 'Thể て (Te)', ans: '食べて', opts: ['食べて', '食べって', '食べんで', '食べいて'], ex: 'Động từ nhóm II (bỏ ます thêm て): 食べます thành 食べて.' },
    { base: '飲みます (のみます)', targetForm: 'Thể て (Te)', ans: '飲んで', opts: ['飲んで', '飲みて', '飲って', '飲いて'], ex: 'Nhóm I đuôi み đổi thành んで: 飲みます thành 飲んで.' },
    { base: '行きます (いきます)', targetForm: 'Thể て (Te)', ans: '行って', opts: ['行って', '行いて', '行んで', '行して'], ex: 'Ngoại lệ đặc biệt: 行きます chia thể て là 行って.' },
    { base: '書きます (かきます)', targetForm: 'Thể ない (Nai)', ans: '書かない', opts: ['書かない', '書きない', '書くない', '書けない'], ex: 'Nhóm I cột い chuyển sang cột あ + ない: 書きます thành 書かない.' },
    { base: '見ます (みます)', targetForm: 'Thể た (Quá khứ ngắn)', ans: '見た', opts: ['見た', '見った', '見いた', '見んだ'], ex: 'Nhóm II bỏ ます thêm た: 見ます thành 見た.' },
    { base: '来ます (きます)', targetForm: 'Thể ない (Nai)', ans: '来ない (こない)', opts: ['来ない (こない)', 'きない', 'くらない', 'きらない'], ex: 'Nhóm III bất quy tắc: 来ます chia thể ない là 来ない (こない).' }
  ],
  N4: [
    { base: '話す (はなす)', targetForm: 'Thể Khả Năng', ans: '話せる', opts: ['話せる', '話される', '話させる', '話した'], ex: 'Nhóm I chuyển cột う sang cột え + る: 話す thành 話せる.' },
    { base: '食べる (たべる)', targetForm: 'Thể Ý Chí (Cùng làm)', ans: '食べよう', opts: ['食べよう', '食べろう', '食べおう', '食べない'], ex: 'Nhóm II bỏ る thêm よう: 食べる thành 食べよう.' },
    { base: '泳ぐ (およぐ)', targetForm: 'Thể て (Te)', ans: '泳いで', opts: ['泳いで', '泳いて', '泳って', '泳んで'], ex: 'Nhóm I đuôi ぐ đổi thành いで: 泳ぐ thành 泳いで.' },
    { base: '待つ (まつ)', targetForm: 'Thể ない (Nai)', ans: '待たない', opts: ['待たない', '待ちない', '待わない', '待てない'], ex: 'Nhóm I đuôi つ chuyển sang た + ない: 待つ thành 待たない.' },
    { base: 'する', targetForm: 'Thể Khả Năng', ans: 'できる', opts: ['できる', 'される', 'させる', 'しよう'], ex: 'Nhóm III: する chuyển sang thể khả năng là できる.' },
    { base: '買う (かう)', targetForm: 'Thể ない (Nai)', ans: '買わない', opts: ['買わない', '買あない', '買いない', '買えない'], ex: 'Đuôi う trong nhóm I đổi thành わ + ない: 買う thành 買わない.' }
  ],
  N3: [
    { base: '褒める (ほめる)', targetForm: 'Thể Bị Động', ans: '褒められる', opts: ['褒められる', '褒めさせる', '褒めれる', '褒めよう'], ex: 'Nhóm II bỏ る thêm られる: 褒める thành 褒められる.' },
    { base: '読む (よむ)', targetForm: 'Thể Sai Khiến', ans: '読ませる', opts: ['読ませる', '読まれる', '読める', '読もう'], ex: 'Nhóm I chuyển cột う sang cột あ + せる: 読む thành 読ませる.' },
    { base: '行く (いく)', targetForm: 'Thể Điều Kiện ば', ans: '行けば', opts: ['行けば', '行かば', '行ったら', '行こう'], ex: 'Nhóm I chuyển cột う sang cột え + ば: 行く thành 行けば.' },
    { base: '来る (くる)', targetForm: 'Thể Bị Động', ans: '来られる (こられる)', opts: ['来られる (こられる)', 'きられる', 'くられる', 'こさせる'], ex: 'Nhóm III: 来る chia bị động là 来られる (こられる).' },
    { base: '書く (かく)', targetForm: 'Thể Ý Chí', ans: '書こう', opts: ['書こう', '書けよう', '書かよう', '書きよう'], ex: 'Nhóm I chuyển cột う sang cột お + う: 書く thành 書こう.' },
    { base: '食べる (たべる)', targetForm: 'Thể Sai Khiến Bị Động', ans: '食べさせられる', opts: ['食べさせられる', '食べらされる', '食べさせる', '食べられる'], ex: 'Nhóm II bỏ る thêm させられる: 食べる thành 食べさせられる.' }
  ]
};

const GRAMMAR_BANK = {
  N5: [
    { q: 'ここで しゃしんを とって ___ いいですか。', ans: 'も', opts: ['も', 'は', 'が', 'に'], trans: 'Tôi chụp ảnh ở đây có được không?', ex: 'Vて + もいいですか dùng để xin phép.' },
    { q: 'にほんごを べんきょうした ___ が あります。', ans: 'こと', opts: ['こと', 'もの', 'とき', 'ところ'], trans: 'Tôi đã từng học tiếng Nhật.', ex: 'Vた + ことがある diễn tả kinh nghiệm đã từng làm gì.' },
    { q: 'あした あめが ふら ___ いいです。', ans: 'なければ', opts: ['なければ', 'なくて', 'ないで', 'ない'], trans: 'Ngày mai nếu trời không mưa thì tốt.', ex: 'Câu điều kiện phủ định: Vなければ.' },
    { q: 'まいばん ねる ___ に はを みがきます。', ans: 'まえ', opts: ['まえ', 'あと', 'とき', 'あいだ'], trans: 'Mỗi tối trước khi ngủ tôi đánh răng.', ex: 'Vる + まえに mang nghĩa "trước khi làm gì".' },
    { q: 'にほんへ りょこうし ___ いきます。', ans: 'に', opts: ['に', 'で', 'を', 'と'], trans: 'Tôi đi Nhật để du lịch.', ex: 'Vます(bỏ ます) + に行く diễn tả mục đích di chuyển.' },
    { q: 'この へやは しずか ___ きれいです。', ans: 'で', opts: ['で', 'くて', 'に', 'と'], trans: 'Căn phòng này yên tĩnh và sạch đẹp.', ex: 'Nối 2 tính từ đuôi な dùng で: しずかで.' }
  ],
  N4: [
    { q: 'にほんごが はなせる ___ なりました。', ans: 'ように', opts: ['ように', 'ことに', 'ために', 'そうに'], trans: 'Tôi đã trở nên có thể nói tiếng Nhật.', ex: 'Vる(khả năng) + ようになる chỉ sự biến đổi năng lực.' },
    { q: 'あしたは しけんが ある ___ はやく ねます。', ans: 'ので', opts: ['ので', 'のに', 'ながら', 'なら'], trans: 'Vì ngày mai có bài thi nên tôi đi ngủ sớm.', ex: 'ので dùng để nêu nguyên nhân khách quan, lịch sự.' },
    { q: 'おんがくを きき ___ べんきょうします。', ans: 'ながら', opts: ['ながら', 'あとで', 'まえに', 'あいだ'], trans: 'Tôi vừa nghe nhạc vừa học bài.', ex: 'Vます(bỏ ます) + ながら diễn tả 2 hành động song song.' },
    { q: 'この ケーキは おいし ___ ですね。', ans: 'そう', opts: ['そう', 'よう', 'らしい', 'みたい'], trans: 'Chiếc bánh này trông có vẻ ngon nhỉ.', ex: 'Tính từ bỏ い + そう diễn tả phán đoán qua vẻ bề ngoài.' },
    { q: 'でんきが ついた ___ です。', ans: 'まま', opts: ['まま', 'ところ', 'ばかり', 'はず'], trans: 'Đèn vẫn cứ đang bật nguyên như vậy.', ex: 'Vた + まま diễn tả trạng thái giữ nguyên không đổi.' },
    { q: 'もうすぐ ひるごはんを たべる ___ です。', ans: 'ところ', opts: ['ところ', 'ばかり', 'はず', 'つもり'], trans: 'Tôi sắp sửa ăn trưa ngay bây giờ.', ex: 'Vる + ところです diễn tả hành động sắp bắt đầu.' }
  ],
  N3: [
    { q: 'かれは やさしい ___ あたまも いいです。', ans: 'うえに', opts: ['うえに', 'わりに', 'かわりに', 'くせに'], trans: 'Anh ấy đã tốt bụng lại còn thông minh.', ex: 'うえに dùng để bổ sung thêm đặc điểm cùng chiều.' },
    { q: 'あめが ふっている ___ でかけました。', ans: 'にもかかわらず', opts: ['にもかかわらず', 'おかげで', 'せいで', 'ついでに'], trans: 'Mặc dù trời đang mưa nhưng vẫn ra ngoài.', ex: 'にもかかわらず mang nghĩa "mặc dù..." trang trọng.' },
    { q: 'せんせいの ___ べんきょうが たのしくなりました。', ans: 'おかげで', opts: ['おかげで', 'せいで', 'ばかりに', 'ために'], trans: 'Nhờ có thầy giáo mà việc học trở nên thú vị.', ex: 'おかげで diễn tả nguyên nhân mang lại kết quả tích cực.' },
    { q: 'にほんに いる ___ ふじさんに のぼりたいです。', ans: 'うちに', opts: ['うちに', 'たびに', 'うちに', 'せいで'], trans: 'Tranh thủ lúc còn ở Nhật tôi muốn leo núi Phú Sĩ.', ex: 'うちに mang nghĩa "tranh thủ trong lúc trạng thái chưa thay đổi".' },
    { q: 'この ほんは よめば よむ ___ おもしろいです。', ans: 'ほど', opts: ['ほど', 'だけ', 'ばかり', 'くらい'], trans: 'Cuốn sách này càng đọc càng thú vị.', ex: 'Vば Vるほど diễn tả mức độ tăng tiến "càng ... càng ...".' },
    { q: 'いそがしい ___ べんきょうを つづけています。', ans: 'ものの', opts: ['ものの', 'からには', 'ことには', 'わけには'], trans: 'Tuy bận rộn nhưng tôi vẫn tiếp tục học.', ex: 'ものの mang nghĩa "tuy là... nhưng thực tế lại...".' }
  ]
};

function shuffle(arr) {
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = c[i];
    c[i] = c[j];
    c[j] = t;
  }
  return c;
}

function getLevelBank(bank, level) {
  if (bank[level]) return bank[level];
  if (level === 'N2' || level === 'N1') return bank.N3;
  return bank.N5;
}

export default function JapaneseSkillGames({
  gameId,
  level,
  stage,
  vocabPool,
  paused,
  playMode,
  restartKey,
  onPlayingChange,
  onWin,
  onLose
}) {
  const totalQ = 6;
  const [questions, setQuestions] = useState([]);
  const [qIdx, setQIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(90);
  const [selected, setSelected] = useState(null);
  const [feedback, setFeedback] = useState(null); // { ok, text, correct }
  const [mistakes, setMistakes] = useState([]);

  function initGame() {
    setQIdx(0);
    setLives(3);
    setScore(0);
    setCombo(0);
    setTimeLeft(90);
    setSelected(null);
    setFeedback(null);
    setMistakes([]);

    if (gameId === 'listen_bell') {
      const pool = vocabPool && vocabPool.length >= 4 ? vocabPool : [
        { kanji: '先生', clean_kana: 'せんせい', clean_vietnamese: 'Giáo viên' },
        { kanji: '学校', clean_kana: 'がっこう', clean_vietnamese: 'Trường học' },
        { kanji: '友達', clean_kana: 'ともだち', clean_vietnamese: 'Bạn bè' },
        { kanji: '電車', clean_kana: 'でんしゃ', clean_vietnamese: 'Tàu điện' },
        { kanji: '時間', clean_kana: 'じかん', clean_vietnamese: 'Thời gian' },
        { kanji: '日本', clean_kana: 'にほん', clean_vietnamese: 'Nhật Bản' }
      ];
      const list = [];
      for (let i = 0; i < totalQ; i++) {
        const t = pool[(stage * 3 + i * 2) % pool.length];
        const correct = t.clean_vietnamese || t.vietnamese || t.clean_kana;
        const dist = shuffle(pool.filter(function (x) { return (x.kanji || x.clean_kana) !== (t.kanji || t.clean_kana); }))
          .slice(0, 3)
          .map(function (x) { return x.clean_vietnamese || x.vietnamese || x.clean_kana; });
        list.push({
          speak: t.kanji || t.clean_kana || t.kana,
          jpDisplay: (t.kanji || '') + (t.clean_kana ? ' (' + t.clean_kana + ')' : ''),
          ans: correct,
          opts: shuffle([correct].concat(dist)),
          ex: (t.kanji || t.clean_kana) + ' đọc là ' + (t.clean_kana || '') + ', nghĩa là "' + correct + '".'
        });
      }
      setQuestions(list);
      if (list[0]) speakJapanese(list[0].speak);
    } else if (gameId === 'particle_bridge') {
      const bank = getLevelBank(PARTICLE_BANK, level);
      const picked = shuffle(bank).slice(0, totalQ).map(function (item) {
        return Object.assign({}, item, { opts: shuffle(item.opts) });
      });
      setQuestions(picked);
    } else if (gameId === 'verb_dojo') {
      const bank = getLevelBank(VERB_BANK, level);
      const picked = shuffle(bank).slice(0, totalQ).map(function (item) {
        return Object.assign({}, item, { opts: shuffle(item.opts) });
      });
      setQuestions(picked);
    } else if (gameId === 'grammar_lantern') {
      const bank = getLevelBank(GRAMMAR_BANK, level);
      const picked = shuffle(bank).slice(0, totalQ).map(function (item) {
        const uniqOpts = Array.from(new Set(item.opts));
        return Object.assign({}, item, { opts: shuffle(uniqOpts) });
      });
      setQuestions(picked);
    }
  }

  useEffect(function () {
    initGame();
    if (typeof onPlayingChange === 'function') onPlayingChange(true);
  }, [gameId, level, stage, restartKey]);

  useEffect(function () {
    if (paused || playMode !== 'challenge' || !questions.length) return;
    const iv = setInterval(function () {
      setTimeLeft(function (prev) {
        if (prev <= 1) {
          clearInterval(iv);
          onLose(stage, 0, score, mistakes);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return function () { clearInterval(iv); };
  }, [paused, playMode, questions.length, stage, score]);

  const cur = questions[qIdx];
  if (!cur) return null;

  function handlePick(opt) {
    if (selected !== null || paused) return;
    setSelected(opt);
    const isOk = opt === cur.ans;

    let nextLives = lives;
    let nextScore = score;
    let nextMistakes = mistakes;

    if (isOk) {
      sounds.playCorrect();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      nextScore = score + 25 + (playMode === 'challenge' ? 10 : 0) + Math.min(nextCombo - 1, 4) * 5;
      setScore(nextScore);
      setFeedback({ ok: true, text: cur.ex, correct: cur.ans });
    } else {
      sounds.playWrong();
      setCombo(0);
      nextLives = lives - 1;
      setLives(nextLives);
      const promptTitle = cur.q || cur.base || cur.jpDisplay;
      nextMistakes = mistakes.concat([{ prompt: promptTitle, correct: cur.ans, detail: cur.ex }]);
      setMistakes(nextMistakes);
      setFeedback({ ok: false, text: cur.ex, correct: cur.ans });
    }

    const delay = isOk ? 900 : 1900;
    setTimeout(function () {
      if (nextLives <= 0) {
        onLose(stage, 0, nextScore, nextMistakes);
      } else if (qIdx + 1 >= questions.length) {
        sounds.playLevelUp();
        onWin(stage, nextLives, nextScore, nextMistakes);
      } else {
        const nextI = qIdx + 1;
        setQIdx(nextI);
        setSelected(null);
        setFeedback(null);
        if (gameId === 'listen_bell' && questions[nextI]) {
          speakJapanese(questions[nextI].speak);
        }
      }
    }, delay);
  }

  // Chủ đề đồ họa sáng theo từng game
  const theme = gameId === 'listen_bell'
    ? { bg: 'from-sky-50 via-cyan-50 to-white', border: 'border-sky-200', badge: 'Chuông Gió Nghe Hiểu' }
    : gameId === 'particle_bridge'
    ? { bg: 'from-emerald-50 via-teal-50 to-white', border: 'border-emerald-200', badge: 'Cây Cầu Trợ Từ' }
    : gameId === 'verb_dojo'
    ? { bg: 'from-amber-50 via-orange-50 to-white', border: 'border-amber-200', badge: 'Võ Đường Chia Động Từ' }
    : { bg: 'from-pink-50 via-rose-50 to-amber-50/40', border: 'border-pink-200', badge: 'Đèn Lồng Ngữ Pháp' };

  return (
    <div className="space-y-4">
      {/* Thanh HUD sáng */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-pink-100 shadow-sm p-3.5 sm:p-4 flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-pink-50 border border-pink-200 text-pink-700 text-xs font-black rounded-xl">
          <Sparkles size={14} />
          <span>{theme.badge} • Câu {qIdx + 1}/{questions.length}</span>
        </div>

        <div className="flex items-center gap-2.5 text-xs font-black">
          <span className="inline-flex items-center gap-0.5">
            {[0, 1, 2].map(function (i) {
              return <Heart key={i} size={16} className={i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-200'} />;
            })}
          </span>
          {playMode === 'challenge' && (
            <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded">
              <Clock size={12} /> {timeLeft}s
            </span>
          )}
          {combo >= 2 && (
            <span className="inline-flex items-center gap-0.5 text-amber-700 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded">
              <Flame size={12} /> x{combo}
            </span>
          )}
          <span className="text-pink-700 bg-pink-50 px-2.5 py-1 border border-pink-200 rounded">{score}đ</span>
        </div>
      </div>

      {/* Sân chơi chính đồ họa Nhật Bản sáng cao cấp */}
      <div className={'rounded-3xl border-2 ' + theme.border + ' bg-gradient-to-br ' + theme.bg + ' p-5 sm:p-8 shadow-lg space-y-6'}>
        {/* Thanh tiến độ trực quan dạng nhịp cầu / đèn lồng */}
        <div className="flex items-center justify-center gap-2">
          {questions.map(function (_, i) {
            const done = i < qIdx;
            const active = i === qIdx;
            return (
              <div
                key={i}
                className={
                  'h-2.5 flex-1 max-w-[64px] rounded-full transition-all duration-300 ' +
                  (done ? 'bg-emerald-500' : active ? 'bg-pink-500 scale-y-125' : 'bg-white border border-slate-200')
                }
              />
            );
          })}
        </div>

        {/* Khu vực câu hỏi trung tâm */}
        <div className="bg-white/95 rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-7 text-center space-y-3 max-w-2xl mx-auto">
          {gameId === 'listen_bell' ? (
            <>
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-600">
                Lắng nghe âm thanh và chọn chiếc chuông gió mang nghĩa đúng
              </span>
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={function () { speakJapanese(cur.speak); }}
                  className="game-btn-pulse min-h-[54px] px-7 bg-gradient-to-r from-sky-500 to-cyan-500 text-white font-black text-sm shadow-md inline-flex items-center gap-2 cursor-pointer"
                >
                  <Volume2 size={20} />
                  <span>Nghe phát âm tiếng Nhật</span>
                </button>
              </div>
              {selected !== null && (
                <p className="font-jp text-lg font-black text-pink-700 pt-1 mb-0">{cur.jpDisplay}</p>
              )}
            </>
          ) : gameId === 'verb_dojo' ? (
            <>
              <span className="inline-block px-3 py-1 bg-amber-100 text-amber-800 text-[11px] font-black uppercase rounded-lg">
                Đổi sang: {cur.targetForm}
              </span>
              <div className="font-jp text-2xl sm:text-4xl font-black text-slate-900 tracking-wide">
                {cur.base}
              </div>
            </>
          ) : (
            <>
              <span className="text-[11px] font-black uppercase tracking-wider text-pink-600">
                {gameId === 'particle_bridge' ? 'Chọn đúng trợ từ để nối nhịp cầu' : 'Chọn cấu trúc ngữ pháp chuẩn để thắp sáng đèn lồng'}
              </span>
              <div className="font-jp text-xl sm:text-3xl font-black text-slate-900 leading-relaxed">
                {cur.q}
              </div>
              <p className="text-xs sm:text-sm font-semibold text-slate-500 mb-0">
                Nghĩa: {cur.trans}
              </p>
            </>
          )}
        </div>

        {/* Lưới đáp án trực quan */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 max-w-2xl mx-auto">
          {cur.opts.map(function (opt, idx) {
            const isPicked = selected === opt;
            const isRight = opt === cur.ans;
            let cls = 'bg-white hover:bg-pink-50/70 border-slate-200 hover:border-pink-300 text-slate-900 hover:-translate-y-0.5 shadow-sm';
            if (selected !== null) {
              if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-md ring-2 ring-emerald-200';
              else if (isPicked) cls = 'bg-rose-50 border-rose-400 text-rose-800';
              else cls = 'bg-white/60 border-slate-200 text-slate-400';
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={selected !== null}
                onClick={function () { handlePick(opt); }}
                className={'min-h-[68px] sm:min-h-[78px] p-4 border-2 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-1 ' + cls}
              >
                <span className="font-jp text-lg sm:text-2xl font-black">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Phản hồi & giải thích kiến thức ngay lập tức */}
        {feedback && (
          <div
            className={
              'max-w-2xl mx-auto p-3.5 sm:p-4 rounded-2xl border flex items-start gap-2.5 text-xs sm:text-sm font-semibold animate-in fade-in duration-200 ' +
              (feedback.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-950')
            }
          >
            {feedback.ok ? (
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-black block">
                {feedback.ok ? 'Chính xác tuyệt đối!' : 'Đáp án đúng là: ' + feedback.correct}
              </span>
              <span className="text-xs opacity-90">{feedback.text}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
