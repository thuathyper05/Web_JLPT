import useRoundTimers from './useRoundTimers';
import React, { useState, useEffect, useRef } from 'react';
import { speakJapanese } from '../../services/api';
import { sounds } from '../../services/sounds';
import { Heart, Volume2, Flame, Search, Sparkles, CheckCircle2, AlertCircle, RotateCcw } from 'lucide-react';

// 5 TRÒ CHƠI TIẾNG NHẬT TƯƠNG TÁC THỰC THỤ (HTML5 CANVAS 60FPS + ĐỒ HỌA NHẬT BẢN CAO CẤP, NỀN SÁNG)
// 1. listen_bell: Chuông Gió Nghe Hiểu (Furin đung đưa trên Canvas, chạm chuông đúng tạo sóng âm & cánh hoa)
// 2. particle_bridge: Cây Cầu Trợ Từ (Bè gỗ trôi trên sông cá Koi, ghép ván đúng đưa nhân vật qua cầu)
// 3. verb_dojo: Võ Đường Động Từ (Tấm gỗ tre bay lên trong võ đường, chém Katana đúng thể động từ)
// 4. grammar_lantern: Đèn Lồng Ngữ Pháp (Chạm đèn lồng nổi theo đúng trật tự câu ngữ pháp tiếng Nhật)
// 5. detective: Thám Tử Kanji (Bảng hồ sơ Edo 12 ô Kanji, truy tìm & đóng dấu 発見! đúng chữ Hán)
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const PARTICLE_BANK = {
  N5: [
    { q: 'わたし ___ がくせいです。', ans: 'は', opts: ['は', 'を', 'に', 'で'], trans: 'Tôi là học sinh.', ex: 'Trợ từ は đánh dấu chủ đề của câu.' },
    { q: 'まいにち コーヒー ___ のみます。', ans: 'を', opts: ['を', 'が', 'へ', 'と'], trans: 'Mỗi ngày tôi uống cà phê.', ex: 'Trợ từ を đứng sau tân ngữ trực tiếp của ngoại động từ.' },
    { q: 'がっこう ___ べんきょうします。', ans: 'で', opts: ['で', 'に', 'へ', 'が'], trans: 'Tôi học bài ở trường.', ex: 'Trợ từ で chỉ địa điểm diễn ra hành động.' },
    { q: 'しちじ ___ おきます。', ans: 'に', opts: ['に', 'で', 'を', 'は'], trans: 'Tôi thức dậy lúc 7 giờ.', ex: 'Trợ từ に đi kèm mốc thời gian cụ thể.' },
    { q: 'ともだち ___ えいがを みます。', ans: 'と', opts: ['と', 'で', 'に', 'を'], trans: 'Tôi xem phim cùng với bạn.', ex: 'Trợ từ と mang nghĩa "cùng với ai đó".' },
    { q: 'でんしゃ ___ かいしゃへ いきます。', ans: 'で', opts: ['で', 'に', 'を', 'は'], trans: 'Tôi đi công ty bằng tàu điện.', ex: 'Trợ từ で chỉ phương tiện di chuyển.' },
    { q: 'きょうと ___ いきたいです。', ans: 'へ', opts: ['へ', 'を', 'で', 'が'], trans: 'Tôi muốn đi đến Kyoto.', ex: 'Trợ từ へ chỉ phương hướng di chuyển.' },
    { q: 'くじ ___ ごじまで はたらきます。', ans: 'から', opts: ['から', 'まで', 'に', 'と'], trans: 'Tôi làm việc từ 9 giờ đến 5 giờ.', ex: 'から...まで mang nghĩa "từ ... đến ...".' }
  ],
  N4: [
    { q: 'あめ ___ ふっています。', ans: 'が', opts: ['が', 'を', 'で', 'へ'], trans: 'Trời đang mưa.', ex: 'Trợ từ が đi với hiện tượng tự nhiên và tự động từ.' },
    { q: 'はし ___ ごはんを たべます。', ans: 'で', opts: ['で', 'に', 'を', 'と'], trans: 'Tôi ăn cơm bằng đũa.', ex: 'Trợ từ で chỉ công cụ, dụng cụ.' },
    { q: 'にほんご ___ わかりますか。', ans: 'が', opts: ['が', 'を', 'に', 'で'], trans: 'Bạn có hiểu tiếng Nhật không?', ex: 'Động từ chỉ năng lực (わかる, できる) dùng trợ từ が.' },
    { q: 'えき ___ ちかいです。', ans: 'から', opts: ['から', 'を', 'で', 'へ'], trans: 'Gần nhà ga.', ex: 'A から ちかい diễn tả khoảng cách từ mốc A.' },
    { q: 'ドア ___ あいています。', ans: 'が', opts: ['が', 'を', 'に', 'で'], trans: 'Cửa đang mở.', ex: 'Tự động từ あいている dùng trợ từ が.' },
    { q: 'せんせい ___ しつもんしました。', ans: 'に', opts: ['に', 'を', 'で', 'が'], trans: 'Tôi đã hỏi thầy giáo.', ex: 'Trợ từ に chỉ đối tượng tiếp nhận hành động.' }
  ],
  N3: [
    { q: 'かれは えいご ___ はなせます。', ans: 'が', opts: ['が', 'を', 'に', 'で'], trans: 'Anh ấy có thể nói tiếng Anh.', ex: 'Thể khả năng dùng trợ từ が.' },
    { q: 'しけん ___ ごうかくしました。', ans: 'に', opts: ['に', 'を', 'で', 'へ'], trans: 'Tôi đã đỗ kỳ thi.', ex: 'Cụm cố định: 試験に合格する.' },
    { q: 'にほんの せいかつ ___ なれました。', ans: 'に', opts: ['に', 'を', 'で', 'と'], trans: 'Tôi đã quen với cuộc sống ở Nhật.', ex: 'Cụm cố định: N に慣れる.' },
    { q: 'かぜ ___ がっこうを やすみました。', ans: 'で', opts: ['で', 'に', 'を', 'が'], trans: 'Tôi nghỉ học vì bị cảm.', ex: 'Trợ từ で chỉ nguyên nhân bệnh tật.' },
    { q: 'この ケーキは たまご ___ つくられています。', ans: 'から', opts: ['から', 'を', 'に', 'へ'], trans: 'Bánh này được làm từ trứng.', ex: 'Nguyên liệu biến đổi tính chất dùng から.' },
    { q: 'わたしは かれ ___ せが たかいです。', ans: 'より', opts: ['より', 'ほど', 'まで', 'から'], trans: 'Tôi cao hơn anh ấy.', ex: 'Trợ từ より dùng trong so sánh hơn.' }
  ]
};

const VERB_BANK = {
  N5: [
    { base: '食べます', reading: 'たべます', targetForm: 'Thể て', ans: '食べて', opts: ['食べて', '食べって', '食べんで', '食べいて'], ex: 'Nhóm II bỏ ます thêm て: 食べます thành 食べて.' },
    { base: '飲みます', reading: 'のみます', targetForm: 'Thể て', ans: '飲んで', opts: ['飲んで', '飲みて', '飲って', '飲いて'], ex: 'Nhóm I đuôi み đổi thành んで: 飲みます thành 飲んで.' },
    { base: '行きます', reading: 'いきます', targetForm: 'Thể て', ans: '行って', opts: ['行って', '行いて', '行んで', '行して'], ex: 'Ngoại lệ đặc biệt: 行きます chia thể て là 行って.' },
    { base: '書きます', reading: 'かきます', targetForm: 'Thể ない', ans: '書かない', opts: ['書かない', '書きない', '書くない', '書けない'], ex: 'Nhóm I cột い sang cột あ + ない: 書かない.' },
    { base: '見ます', reading: 'みます', targetForm: 'Thể た', ans: '見た', opts: ['見た', '見った', '見いた', '見んだ'], ex: 'Nhóm II bỏ ます thêm た: 見ます thành 見た.' },
    { base: '来ます', reading: 'きます', targetForm: 'Thể ない', ans: '来ない', opts: ['来ない', 'きない', 'くらない', 'きらない'], ex: 'Nhóm III bất quy tắc: 来ます thành 来ない (こない).' }
  ],
  N4: [
    { base: '話す', reading: 'はなす', targetForm: 'Khả năng', ans: '話せる', opts: ['話せる', '話される', '話させる', '話した'], ex: 'Nhóm I chuyển cột う sang cột え + る: 話せる.' },
    { base: '食べる', reading: 'たべる', targetForm: 'Ý chí', ans: '食べよう', opts: ['食べよう', '食べろう', '食べおう', '食べない'], ex: 'Nhóm II bỏ る thêm よう: 食べよう.' },
    { base: '泳ぐ', reading: 'およぐ', targetForm: 'Thể て', ans: '泳いで', opts: ['泳いで', '泳いて', '泳って', '泳んで'], ex: 'Nhóm I đuôi ぐ đổi thành いで: 泳いで.' },
    { base: '待つ', reading: 'まつ', targetForm: 'Thể ない', ans: '待たない', opts: ['待たない', '待ちない', '待わない', '待てない'], ex: 'Nhóm I đuôi つ chuyển sang た + ない: 待たない.' },
    { base: 'する', reading: 'する', targetForm: 'Khả năng', ans: 'できる', opts: ['できる', 'される', 'させる', 'しよう'], ex: 'Nhóm III: する sang thể khả năng là できる.' },
    { base: '買う', reading: 'かう', targetForm: 'Thể ない', ans: '買わない', opts: ['買わない', '買あない', '買いない', '買えない'], ex: 'Đuôi う nhóm I đổi thành わ + ない: 買わない.' }
  ],
  N3: [
    { base: '褒める', reading: 'ほめる', targetForm: 'Bị động', ans: '褒められる', opts: ['褒められる', '褒めさせる', '褒めれる', '褒めよう'], ex: 'Nhóm II bỏ る thêm られる: 褒められる.' },
    { base: '読む', reading: 'よむ', targetForm: 'Sai khiến', ans: '読ませる', opts: ['読ませる', '読まれる', '読める', '読もう'], ex: 'Nhóm I cột う sang cột あ + せる: 読ませる.' },
    { base: '行く', reading: 'いく', targetForm: 'Điều kiện ば', ans: '行けば', opts: ['行けば', '行かば', '行ったら', '行こう'], ex: 'Nhóm I cột う sang cột え + ば: 行けば.' },
    { base: '来る', reading: 'くる', targetForm: 'Bị động', ans: '来られる', opts: ['来られる', 'きられる', 'くられる', 'こさせる'], ex: 'Nhóm III: 来る chia bị động là 来られる.' },
    { base: '書く', reading: 'かく', targetForm: 'Ý chí', ans: '書こう', opts: ['書こう', '書けよう', '書かよう', '書きよう'], ex: 'Nhóm I cột う sang cột お + う: 書こう.' },
    { base: '食べる', reading: 'たべる', targetForm: 'Sai khiến bị động', ans: '食べさせられる', opts: ['食べさせられる', '食べらされる', '食べさせる', '食べられる'], ex: 'Nhóm II bỏ る thêm させられる.' }
  ]
};

// Ngân hàng ghép câu Đèn Lồng Ngữ Pháp (chơi ghép mảnh câu theo đúng trật tự Nhật)
const LANTERN_SENTENCES = {
  N5: [
    { chunks: ['ここで', 'しゃしんを', 'とっても', 'いいですか。'], trans: 'Tôi chụp ảnh ở đây có được không?', ex: 'Cấu trúc xin phép: Địa điểm で + Tân ngữ を + Vてもいいですか.' },
    { chunks: ['にほんごを', 'べんきょうした', 'ことが', 'あります。'], trans: 'Tôi đã từng học tiếng Nhật.', ex: 'Kinh nghiệm: Vた + ことがあります.' },
    { chunks: ['まいばん', 'ねるまえに', 'はを', 'みがきます。'], trans: 'Mỗi tối trước khi ngủ tôi đánh răng.', ex: 'Trình tự thời gian: Vる + まえに (trước khi).' },
    { chunks: ['ともだちと', 'えいがを', 'みに', 'いきます。'], trans: 'Tôi đi xem phim cùng với bạn.', ex: 'Mục đích di chuyển: V(bỏ ます) + に + いきます.' },
    { chunks: ['このへやは', 'しずかで', 'とても', 'きれいです。'], trans: 'Căn phòng này yên tĩnh và rất đẹp.', ex: 'Nối tính từ đuôi な: しずかで + きれいです.' },
    { chunks: ['きのう', 'デパートで', 'あたらしいくつを', 'かいました。'], trans: 'Hôm qua tôi đã mua đôi giày mới ở trung tâm thương mại.', ex: 'Thời gian + Địa điểm で + Tân ngữ を + Động từ.' }
  ],
  N4: [
    { chunks: ['にほんごが', 'じょうずに', 'はなせるように', 'なりました。'], trans: 'Tôi đã trở nên có thể nói tiếng Nhật giỏi.', ex: 'Biến đổi năng lực: V(khả năng) + ようになりました.' },
    { chunks: ['おんがくを', 'ききながら', 'レポートを', 'かきます。'], trans: 'Tôi vừa nghe nhạc vừa viết báo cáo.', ex: 'Hai hành động song song: V(bỏ ます) + ながら.' },
    { chunks: ['あしたは', 'しけんがあるので', 'はやく', 'ねます。'], trans: 'Vì ngày mai có bài thi nên tôi ngủ sớm.', ex: 'Nguyên nhân lịch sự: Thể thường + ので.' },
    { chunks: ['でんきが', 'ついたまま', 'ねて', 'しまいました。'], trans: 'Tôi đã lỡ ngủ quên trong khi đèn vẫn bật.', ex: 'Giữ nguyên trạng thái: Vた + まま.' },
    { chunks: ['もうすぐ', 'ひるごはんを', 'たべる', 'ところです。'], trans: 'Tôi sắp sửa ăn trưa ngay bây giờ.', ex: 'Sắp bắt đầu hành động: Vる + ところです.' }
  ],
  N3: [
    { chunks: ['かれは', 'やさしいうえに', 'あたまも', 'いいです。'], trans: 'Anh ấy đã tốt bụng lại còn thông minh.', ex: 'Bổ sung cùng chiều: A + うえに + B.' },
    { chunks: ['あめが', 'ふっている', 'にもかかわらず', 'でかけました。'], trans: 'Mặc dù trời đang mưa nhưng vẫn ra ngoài.', ex: 'Tương phản trang trọng: Thể thường + にもかかわらず.' },
    { chunks: ['せんせいの', 'おかげで', 'しけんに', 'ごうかくしました。'], trans: 'Nhờ có thầy giáo mà tôi đã đỗ kỳ thi.', ex: 'Nguyên nhân tích cực: N の おかげで.' },
    { chunks: ['にほんに', 'いるうちに', 'ふじさんに', 'のぼりたいです。'], trans: 'Tranh thủ lúc còn ở Nhật tôi muốn leo núi Phú Sĩ.', ex: 'Tranh thủ lúc chưa đổi: Vている + うちに.' },
    { chunks: ['このほんは', 'よめばよむほど', 'おもしろく', 'なります。'], trans: 'Cuốn sách này càng đọc càng thú vị.', ex: 'Càng... càng...: Vば Vるほど.' }
  ]
};

const FALLBACK_KANJI = [
  { kanji: '日', han_viet: 'NHẬT', meaning: 'Mặt trời, ngày', onyomi: 'ニチ', kunyomi: 'ひ' },
  { kanji: '月', han_viet: 'NGUYỆT', meaning: 'Mặt trăng, tháng', onyomi: 'ゲツ', kunyomi: 'つき' },
  { kanji: '火', han_viet: 'HỎA', meaning: 'Lửa', onyomi: 'カ', kunyomi: 'ひ' },
  { kanji: '水', han_viet: 'THỦY', meaning: 'Nước', onyomi: 'スイ', kunyomi: 'みず' },
  { kanji: '木', han_viet: 'MỘC', meaning: 'Cây, gỗ', onyomi: 'モク', kunyomi: 'き' },
  { kanji: '金', han_viet: 'KIM', meaning: 'Vàng, tiền', onyomi: 'キン', kunyomi: 'かね' },
  { kanji: '土', han_viet: 'THỔ', meaning: 'Đất', onyomi: 'ド', kunyomi: 'つち' },
  { kanji: '山', han_viet: 'SƠN', meaning: 'Núi', onyomi: 'サン', kunyomi: 'やま' },
  { kanji: '川', han_viet: 'XUYÊN', meaning: 'Sông', onyomi: 'セン', kunyomi: 'かわ' },
  { kanji: '人', han_viet: 'NHÂN', meaning: 'Con người', onyomi: 'ジン', kunyomi: 'ひと' },
  { kanji: '学', han_viet: 'HỌC', meaning: 'Học tập', onyomi: 'ガク', kunyomi: 'まなぶ' },
  { kanji: '生', han_viet: 'SINH', meaning: 'Sinh sống', onyomi: 'セイ', kunyomi: 'いきる' },
  { kanji: '先', han_viet: 'TIÊN', meaning: 'Trước', onyomi: 'セン', kunyomi: 'さき' },
  { kanji: '時', han_viet: 'THỜI', meaning: 'Thời gian', onyomi: 'ジ', kunyomi: 'とき' },
  { kanji: '電', han_viet: 'ĐIỆN', meaning: 'Điện', onyomi: 'デン', kunyomi: '' },
  { kanji: '車', han_viet: 'XA', meaning: 'Xe cộ', onyomi: 'シャ', kunyomi: 'くるま' }
];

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

// ══════════════════ 1. CHUÔNG GIÓ NGHE HIỂU (CANVAS FURIN COURTYARD) ══════════════════
export function getLanternSentences(level) {
  return getLevelBank(LANTERN_SENTENCES, level);
}

function WindChimeGame({ stage, vocabPool, paused, restartKey, onWin, onLose }) {
  const scheduleRoundAction = useRoundTimers(stage, restartKey, paused);
  const canvasRef = useRef(null);
  const totalQ = 6;
  const [roundIdx, setRoundIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [mistakes, setMistakes] = useState([]);
  const [currentItem, setCurrentItem] = useState(null);

  const stateRef = useRef({
    bells: [],
    ripples: [],
    petals: [],
    locked: false,
    t: 0
  });

  const safeVocab = (vocabPool && vocabPool.length >= 6) ? vocabPool : [
    { kanji: '先生', clean_kana: 'せんせい', clean_vietnamese: 'Giáo viên' },
    { kanji: '学校', clean_kana: 'がっこう', clean_vietnamese: 'Trường học' },
    { kanji: '友達', clean_kana: 'ともだち', clean_vietnamese: 'Bạn bè' },
    { kanji: '電車', clean_kana: 'でんしゃ', clean_vietnamese: 'Tàu điện' },
    { kanji: '時間', clean_kana: 'じかん', clean_vietnamese: 'Thời gian' },
    { kanji: '図書館', clean_kana: 'としょかん', clean_vietnamese: 'Thư viện' },
    { kanji: '食べる', clean_kana: 'たべる', clean_vietnamese: 'Ăn' },
    { kanji: '飲む', clean_kana: 'のむ', clean_vietnamese: 'Uống' }
  ];

  function setupRound(idx) {
    const pool = shuffle(safeVocab);
    const target = pool[idx % pool.length];
    const distractors = shuffle(pool.filter(function (w) { return w !== target; })).slice(0, 3);
    const choices = shuffle([target].concat(distractors));
    const jpText = target.clean_kana || target.kana || target.kanji || 'せんせい';
    const colors = ['#c81e3a', '#14274e', '#0d9488', '#b45309'];
    stateRef.current.bells = choices.map(function (c, i) {
      return {
        idx: i,
        xRatio: 0.17 + i * 0.22,
        phase: i * 1.1,
        color: colors[i % colors.length],
        label: c.clean_vietnamese || c.vietnamese || '',
        sub: c.kanji || c.clean_kana || '',
        isCorrect: c === target,
        ringAmt: 0,
        status: 'idle'
      };
    });
    stateRef.current.locked = false;
    setCurrentItem({ target: target, jpText: jpText, meaning: target.clean_vietnamese || target.vietnamese || '' });
    setFeedback(null);
    scheduleRoundAction(function () { speakJapanese(jpText, null, 0.92); }, 250);
  }

  useEffect(function () {
    setRoundIdx(0); setLives(3); setScore(0); setCombo(0); setMistakes([]);
    stateRef.current.ripples = [];
    stateRef.current.petals = Array.from({ length: 14 }, function (_, i) {
      return { x: Math.random() * 800, y: Math.random() * 420, vx: -0.6 - Math.random() * 0.7, vy: 0.4 + Math.random() * 0.5, r: 4 + (i % 3) * 2, a: Math.random() * Math.PI };
    });
    setupRound(0);
  }, [stage, restartKey]);

  useEffect(function () {
    let raf;
    function loop() {
      const canvas = canvasRef.current;
      if (canvas && !paused) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const st = stateRef.current;
        st.t += 0.032;

        // Nền sân vườn Nhật Bản buổi sáng trong trẻo
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#eef7fb');
        sky.addColorStop(0.6, '#fcfaf2');
        sky.addColorStop(1, '#f3ebd8');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Mặt trời nhẹ + núi Phú Sĩ mờ xa
        ctx.fillStyle = 'rgba(220, 38, 38, 0.08)';
        ctx.beginPath();
        ctx.arc(W * 0.82, H * 0.25, 58, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(20, 39, 78, 0.07)';
        ctx.beginPath();
        ctx.moveTo(W * 0.48, H);
        ctx.lineTo(W * 0.72, H * 0.52);
        ctx.lineTo(W * 0.96, H);
        ctx.closePath();
        ctx.fill();

        // Thanh gỗ mái hiên trên cùng
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(0, 0, W, 24);
        ctx.fillStyle = '#7c4f2d';
        ctx.fillRect(0, 20, W, 6);

        // Cánh hoa anh đào bay nhẹ
        st.petals.forEach(function (p) {
          p.x += p.vx;
          p.y += p.vy;
          p.a += 0.02;
          if (p.x < -10) p.x = W + 10;
          if (p.y > H + 10) p.y = -10;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.a);
          ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        // Vẽ 4 chuông gió Furin đung đưa vật lý
        st.bells.forEach(function (b) {
          const anchorX = b.xRatio * W;
          const anchorY = 24;
          const sway = Math.sin(st.t * 1.4 + b.phase) * 0.09 + Math.sin(st.t * 14) * b.ringAmt * 0.25;
          b.ringAmt = Math.max(0, b.ringAmt - 0.02);
          b.screenX = anchorX + Math.sin(sway) * 140;
          b.screenY = anchorY + 145;

          ctx.save();
          ctx.translate(anchorX, anchorY);
          ctx.rotate(sway);

          // Dây treo
          ctx.strokeStyle = '#8b5e34';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, 56);
          ctx.stroke();

          // Quả chuông thủy tinh Furin
          const bellGrad = ctx.createRadialGradient(-10, 74, 4, 0, 82, 34);
          if (b.status === 'right') {
            bellGrad.addColorStop(0, '#d1fae5');
            bellGrad.addColorStop(1, '#059669');
          } else if (b.status === 'wrong') {
            bellGrad.addColorStop(0, '#ffe4e6');
            bellGrad.addColorStop(1, '#e11d48');
          } else {
            bellGrad.addColorStop(0, '#ffffff');
            bellGrad.addColorStop(0.55, b.color + '28');
            bellGrad.addColorStop(1, b.color);
          }
          ctx.fillStyle = bellGrad;
          ctx.beginPath();
          ctx.arc(0, 84, 30, Math.PI, 0, false);
          ctx.lineTo(30, 102);
          ctx.quadraticCurveTo(0, 110, -30, 102);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#14274e';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Dây nối xuống thẻ giấy Tanzaku
          ctx.strokeStyle = '#b91c1c';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(0, 104);
          ctx.lineTo(0, 126);
          ctx.stroke();

          // Thẻ giấy Tanzaku chứa nghĩa tiếng Việt
          const cardW = 132;
          const cardH = 124;
          ctx.fillStyle = b.status === 'right' ? '#ecfdf5' : b.status === 'wrong' ? '#fff1f2' : '#fffdf7';
          ctx.strokeStyle = b.status === 'right' ? '#059669' : b.status === 'wrong' ? '#e11d48' : '#c8a96e';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.roundRect(-cardW / 2, 126, cardW, cardH, 10);
          ctx.fill();
          ctx.stroke();

          // Viền vàng trên thẻ giấy
          ctx.fillStyle = b.color;
          ctx.fillRect(-cardW / 2 + 2, 128, cardW - 4, 8);

          ctx.fillStyle = '#14274e';
          ctx.font = '800 15px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          // Ngắt dòng ngắn gọn
          const words = String(b.label || '').split(' ');
          let line1 = '';
          let line2 = '';
          words.forEach(function (w) {
            if ((line1 + ' ' + w).trim().length <= 13) line1 = (line1 + ' ' + w).trim();
            else line2 = (line2 + ' ' + w).trim();
          });
          ctx.fillText(line1, 0, line2 ? 174 : 186, cardW - 14);
          if (line2) ctx.fillText(line2, 0, 196, cardW - 14);

          if (b.status !== 'idle') {
            ctx.fillStyle = '#64748b';
            ctx.font = '700 13px "Noto Sans JP", sans-serif';
            ctx.fillText(b.sub, 0, 228, cardW - 12);
          }

          ctx.restore();
        });

        // Sóng âm tròn lan tỏa khi chạm chuông
        st.ripples = st.ripples.filter(function (rp) { return rp.alpha > 0.02; });
        st.ripples.forEach(function (rp) {
          rp.r += 3.5;
          rp.alpha *= 0.93;
          ctx.strokeStyle = rp.color;
          ctx.globalAlpha = rp.alpha;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        });
      }
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);
    return function () { cancelAnimationFrame(raf); };
  }, [paused]);

  function handleCanvasClick(e) {
    if (paused || stateRef.current.locked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    const hit = stateRef.current.bells.find(function (b) {
      return Math.abs(x - b.screenX) < 74 && y >= 50 && y <= 290;
    });
    if (!hit) return;

    stateRef.current.locked = true;
    hit.ringAmt = 1;
    stateRef.current.ripples.push({ x: hit.screenX, y: 110, r: 16, alpha: 0.9, color: hit.isCorrect ? '#059669' : '#e11d48' });

    if (hit.isCorrect) {
      hit.status = 'right';
      sounds.playCorrect();
      const nextCombo = combo + 1;
      const nextScore = score + 100 + nextCombo * 20;
      setCombo(nextCombo);
      setScore(nextScore);
      setFeedback({ ok: true, text: 'Chuẩn xác! ' + currentItem.jpText + ' = ' + currentItem.meaning });
      scheduleRoundAction(function () {
        if (roundIdx + 1 >= totalQ) {
          sounds.playLevelUp();
          onWin(stage, lives, nextScore, mistakes);
        } else {
          setRoundIdx(roundIdx + 1);
          setupRound(roundIdx + 1);
        }
      }, 950);
    } else {
      hit.status = 'wrong';
      const rightBell = stateRef.current.bells.find(function (b) { return b.isCorrect; });
      if (rightBell) rightBell.status = 'right';
      sounds.playWrong();
      const nl = lives - 1;
      setLives(nl);
      setCombo(0);
      const nm = mistakes.concat([{ prompt: currentItem.jpText, correct: currentItem.meaning, detail: 'Từ vừa nghe: ' + currentItem.jpText + ' (' + currentItem.meaning + ')' }]);
      setMistakes(nm);
      setFeedback({ ok: false, text: 'Chưa đúng! Âm vừa nghe là "' + currentItem.jpText + '" (' + currentItem.meaning + ').' });
      scheduleRoundAction(function () {
        if (nl <= 0) onLose(stage, 0, score, nm);
        else if (roundIdx + 1 >= totalQ) onWin(stage, nl, score, nm);
        else { setRoundIdx(roundIdx + 1); setupRound(roundIdx + 1); }
      }, 1450);
    }
  }

  return (
    <div className="rounded-2xl border border-stone-300 bg-[#fffefb] shadow-md overflow-hidden">
      <div className="px-4 py-3 bg-[#faf7f0] border-b border-stone-200 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[0, 1, 2].map(function (i) { return <Heart key={i} size={17} className={i < lives ? 'text-[#b51f37] fill-[#b51f37]' : 'text-stone-300'} />; })}
          </div>
          <span className="text-xs font-extrabold text-[#14274e]">Màn {stage} | Câu {roundIdx + 1}/{totalQ}</span>
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-black">
              <Flame size={12} /> Combo x{combo}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={function () { if (currentItem) speakJapanese(currentItem.jpText, null, 0.9); }}
            className="min-h-[34px] px-3 rounded-lg bg-[#14274e] hover:bg-[#1e3a6e] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 size={14} />
            <span>Nghe lại</span>
          </button>
          <span className="px-3 py-1 rounded-lg bg-white border border-stone-300 text-xs font-mono font-black text-[#14274e]">
            {score} điểm
          </span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={800}
        height={320}
        onClick={handleCanvasClick}
        className="w-full h-auto block cursor-pointer select-none"
      />

      <div className="px-4 py-2.5 bg-[#faf7f0] border-t border-stone-200 min-h-[42px] flex items-center justify-center text-xs font-bold">
        {feedback ? (
          <span className={'inline-flex items-center gap-1.5 ' + (feedback.ok ? 'text-emerald-700' : 'text-rose-700')}>
            {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span>{feedback.text}</span>
          </span>
        ) : (
          <span className="text-stone-500">Lắng nghe âm thanh rồi bấm trực tiếp vào chiếc chuông gió Furin mang nghĩa đúng</span>
        )}
      </div>
    </div>
  );
}

// ══════════════════ 2. CÂY CẦU TRỢ TỪ (TORII RIVER BRIDGE CROSSING CANVAS) ══════════════════
function ParticleBridgeGame({ level, stage, paused, restartKey, onWin, onLose }) {
  const scheduleRoundAction = useRoundTimers(stage, restartKey, paused);
  const canvasRef = useRef(null);
  const bank = getLevelBank(PARTICLE_BANK, level);
  const totalQ = Math.min(6, bank.length);
  const [roundIdx, setRoundIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [currentQ, setCurrentQ] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [mistakes, setMistakes] = useState([]);

  const stRef = useRef({
    rafts: [],
    walkerX: 90,
    targetWalkerX: 90,
    plankPlaced: null,
    splashes: [],
    t: 0,
    locked: false
  });

  function loadQ(idx) {
    const item = bank[(stage * 2 + idx) % bank.length];
    const opts = shuffle(item.opts);
    stRef.current.rafts = opts.map(function (opt, i) {
      return {
        text: opt,
        x: 110 + i * 185,
        y: 235 + (i % 2) * 34,
        speed: (i % 2 === 0 ? 0.55 : -0.55) * (1 + stage * 0.05),
        isCorrect: opt === item.ans,
        sunk: false
      };
    });
    stRef.current.plankPlaced = null;
    stRef.current.walkerX = 85;
    stRef.current.targetWalkerX = 165;
    stRef.current.locked = false;
    setCurrentQ(item);
    setFeedback(null);
  }

  useEffect(function () {
    setRoundIdx(0); setLives(3); setScore(0); setMistakes([]);
    loadQ(0);
  }, [stage, level, restartKey]);

  useEffect(function () {
    let raf;
    function draw() {
      const canvas = canvasRef.current;
      if (canvas && !paused) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const st = stRef.current;
        st.t += 0.03;

        // Nền bầu trời + dòng sông xanh ngọc Nhật Bản
        const sky = ctx.createLinearGradient(0, 0, 0, 155);
        sky.addColorStop(0, '#eef6fb');
        sky.addColorStop(1, '#fcf8ec');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, 155);

        const river = ctx.createLinearGradient(0, 155, 0, H);
        river.addColorStop(0, '#bae6fd');
        river.addColorStop(0.5, '#7dd3fc');
        river.addColorStop(1, '#38bdf8');
        ctx.fillStyle = river;
        ctx.fillRect(0, 155, W, H - 155);

        // Sóng nước lăn tăn
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        for (let r = 0; r < 5; r++) {
          const ry = 178 + r * 30;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 28) {
            const yy = ry + Math.sin(x * 0.04 + st.t * 2 + r) * 3;
            if (x === 0) ctx.moveTo(x, yy);
            else ctx.lineTo(x, yy);
          }
          ctx.stroke();
        }

        // Hai nhịp cầu gỗ đỏ Torii (chừa khoảng trống ở giữa cho trợ từ)
        ctx.fillStyle = '#8c4a27';
        ctx.fillRect(0, 132, 315, 22);
        ctx.fillRect(485, 132, 315, 22);
        ctx.fillStyle = '#b51f37';
        ctx.fillRect(0, 114, 315, 6);
        ctx.fillRect(485, 114, 315, 6);
        for (let px = 30; px < 310; px += 65) {
          ctx.fillRect(px, 114, 8, 22);
          ctx.fillRect(px + 485, 114, 8, 22);
        }

        // Khoảng trống ghép ván trợ từ ở giữa cầu
        if (st.plankPlaced) {
          ctx.fillStyle = '#059669';
          ctx.beginPath();
          ctx.roundRect(318, 128, 164, 28, 6);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 18px "Noto Sans JP", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(st.plankPlaced, 400, 148);
        } else {
          ctx.setLineDash([7, 5]);
          ctx.strokeStyle = '#b51f37';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(322, 128, 156, 26);
          ctx.setLineDash([]);
          ctx.fillStyle = '#b51f37';
          ctx.font = '800 13px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Chọn bè trợ từ ghép vào đây', 400, 145);
        }

        // Nhân vật lữ khách bước trên cầu
        st.walkerX += (st.targetWalkerX - st.walkerX) * 0.08;
        const bob = Math.abs(Math.sin(st.t * 4)) * 3;
        ctx.save();
        ctx.translate(st.walkerX, 112 - bob);
        // Thân áo kimono xanh navy
        ctx.fillStyle = '#14274e';
        ctx.beginPath();
        ctx.roundRect(-14, -8, 28, 30, 8);
        ctx.fill();
        // Đầu + nón lá Nhật (Kasa)
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, -18, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.moveTo(-22, -22);
        ctx.lineTo(0, -36);
        ctx.lineTo(22, -22);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 4 bè gỗ mang trợ từ trôi nhẹ trên sông
        st.rafts.forEach(function (rf) {
          if (rf.sunk) return;
          rf.x += rf.speed;
          if (rf.x < 68) { rf.x = 68; rf.speed *= -1; }
          if (rf.x > W - 68) { rf.x = W - 68; rf.speed *= -1; }
          const floatY = rf.y + Math.sin(st.t * 2.5 + rf.x * 0.02) * 4;
          rf.drawY = floatY;

          ctx.fillStyle = '#fffdf7';
          ctx.strokeStyle = '#14274e';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(rf.x - 54, floatY - 24, 108, 48, 12);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#d97706';
          ctx.fillRect(rf.x - 52, floatY + 14, 104, 8);

          ctx.fillStyle = '#14274e';
          ctx.font = '900 22px "Noto Sans JP", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(rf.text, rf.x, floatY + 7);
        });

        // Bọt nước bắn lên khi chọn sai
        st.splashes = st.splashes.filter(function (sp) { return sp.alpha > 0.03; });
        st.splashes.forEach(function (sp) {
          sp.r += 2.6;
          sp.alpha *= 0.9;
          ctx.strokeStyle = '#ffffff';
          ctx.globalAlpha = sp.alpha;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        });
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return function () { cancelAnimationFrame(raf); };
  }, [paused]);

  function handleCanvasClick(e) {
    if (paused || stRef.current.locked || !currentQ) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    const hit = stRef.current.rafts.find(function (rf) {
      return !rf.sunk && Math.abs(x - rf.x) <= 58 && Math.abs(y - (rf.drawY || rf.y)) <= 28;
    });
    if (!hit) return;

    stRef.current.locked = true;
    if (hit.isCorrect) {
      sounds.playCorrect();
      stRef.current.plankPlaced = hit.text;
      stRef.current.targetWalkerX = 720;
      const fullJp = currentQ.q.replace('___', hit.text);
      speakJapanese(fullJp, null, 0.94);
      const ns = score + 110;
      setScore(ns);
      setFeedback({ ok: true, text: 'Nối cầu thành công! ' + fullJp + ' — ' + currentQ.trans });
      scheduleRoundAction(function () {
        if (roundIdx + 1 >= totalQ) { sounds.playLevelUp(); onWin(stage, lives, ns, mistakes); }
        else { setRoundIdx(roundIdx + 1); loadQ(roundIdx + 1); }
      }, 1200);
    } else {
      sounds.playWrong();
      hit.sunk = true;
      stRef.current.splashes.push({ x: hit.x, y: hit.drawY || hit.y, r: 10, alpha: 1 });
      const nl = lives - 1;
      setLives(nl);
      const nm = mistakes.concat([{ prompt: currentQ.q, correct: currentQ.ans, detail: currentQ.ex }]);
      setMistakes(nm);
      setFeedback({ ok: false, text: 'Bè gỗ bị chìm! Đáp án đúng là "' + currentQ.ans + '". ' + currentQ.ex });
      scheduleRoundAction(function () {
        if (nl <= 0) onLose(stage, 0, score, nm);
        else { stRef.current.locked = false; }
      }, 1100);
    }
  }

  return (
    <div className="rounded-2xl border border-stone-300 bg-[#fffefb] shadow-md overflow-hidden">
      <div className="px-4 py-3 bg-[#faf7f0] border-b border-stone-200 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[0, 1, 2].map(function (i) { return <Heart key={i} size={17} className={i < lives ? 'text-[#b51f37] fill-[#b51f37]' : 'text-stone-300'} />; })}
          </div>
          <span className="text-xs font-extrabold text-[#14274e]">Nhịp cầu {roundIdx + 1}/{totalQ}</span>
        </div>
        <span className="px-3 py-1 rounded-lg bg-white border border-stone-300 text-xs font-mono font-black text-[#14274e]">
          {score} điểm
        </span>
      </div>

      {currentQ && (
        <div className="px-5 py-3.5 bg-white border-b border-stone-200 text-center space-y-1">
          <div className="font-jp text-lg sm:text-xl font-black text-[#14274e]">{currentQ.q}</div>
          <div className="text-xs font-semibold text-stone-500">{currentQ.trans}</div>
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={800}
        height={310}
        onClick={handleCanvasClick}
        className="w-full h-auto block cursor-pointer select-none"
      />

      <div className="px-4 py-2.5 bg-[#faf7f0] border-t border-stone-200 min-h-[42px] flex items-center justify-center text-xs font-bold">
        {feedback ? (
          <span className={'inline-flex items-center gap-1.5 ' + (feedback.ok ? 'text-emerald-700' : 'text-rose-700')}>
            {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span>{feedback.text}</span>
          </span>
        ) : (
          <span className="text-stone-500">Chạm vào bè gỗ mang trợ từ đúng đang trôi để nối cầu qua sông</span>
        )}
      </div>
    </div>
  );
}

// ══════════════════ 3. VÕ ĐƯỜNG ĐỘNG TỪ (DOJO KATANA SLASH CANVAS) ══════════════════
function VerbDojoGame({ level, stage, paused, restartKey, onWin, onLose }) {
  const scheduleRoundAction = useRoundTimers(stage, restartKey, paused);
  const canvasRef = useRef(null);
  const bank = getLevelBank(VERB_BANK, level);
  const totalQ = Math.min(6, bank.length);
  const [roundIdx, setRoundIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [currentQ, setCurrentQ] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [mistakes, setMistakes] = useState([]);

  const stRef = useRef({
    boards: [],
    slashes: [],
    chips: [],
    t: 0,
    locked: false
  });

  function loadRound(idx) {
    const item = bank[(stage * 2 + idx) % bank.length];
    const opts = shuffle(item.opts);
    stRef.current.boards = opts.map(function (opt, i) {
      return {
        text: opt,
        x: 115 + i * 190,
        y: 230,
        phase: i * 0.9,
        isCorrect: opt === item.ans,
        sliced: false,
        splitOffset: 0,
        wrongShake: 0
      };
    });
    stRef.current.locked = false;
    setCurrentQ(item);
    setFeedback(null);
    speakJapanese(item.base, null, 0.92);
  }

  useEffect(function () {
    setRoundIdx(0); setLives(3); setScore(0); setCombo(0); setMistakes([]);
    loadRound(0);
  }, [stage, level, restartKey]);

  useEffect(function () {
    let raf;
    function draw() {
      const canvas = canvasRef.current;
      if (canvas && !paused) {
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        const st = stRef.current;
        st.t += 0.04;

        // Nền võ đường Shoji sáng ấm kiểu Nhật
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#fcf8ee');
        bg.addColorStop(0.7, '#f5ecd9');
        bg.addColorStop(1, '#e7d5b5');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Khung cửa gỗ Shoji phía sau
        ctx.strokeStyle = 'rgba(139, 94, 52, 0.16)';
        ctx.lineWidth = 3;
        for (let gx = 0; gx < W; gx += 100) {
          ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 240); ctx.stroke();
        }
        for (let gy = 0; gy <= 240; gy += 60) {
          ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
        }

        // Sàn gỗ võ đường
        ctx.fillStyle = '#c89b62';
        ctx.fillRect(0, 252, W, H - 252);
        ctx.fillStyle = '#8b5e34';
        ctx.fillRect(0, 248, W, 6);

        // Vẽ 4 bia gỗ Makiwara nhún nhẹ
        st.boards.forEach(function (b) {
          const bob = Math.sin(st.t * 1.8 + b.phase) * 9;
          const shake = b.wrongShake > 0 ? Math.sin(st.t * 32) * 6 : 0;
          if (b.wrongShake > 0) b.wrongShake = Math.max(0, b.wrongShake - 0.05);
          const bx = b.x + shake;
          const by = 165 + bob;
          b.drawX = bx;
          b.drawY = by;

          // Cọc gỗ giữ bia
          ctx.fillStyle = '#7c4f2d';
          ctx.fillRect(bx - 8, by + 40, 16, 85);

          if (b.sliced) {
            b.splitOffset = Math.min(34, b.splitOffset + 3.5);
            // Hai nửa bia bị chém tách đôi
            ctx.save();
            ctx.translate(bx - b.splitOffset, by - b.splitOffset * 0.3);
            ctx.rotate(-0.18);
            ctx.fillStyle = '#ecfdf5';
            ctx.strokeStyle = '#059669';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(-72, -38, 70, 76, 8);
            ctx.fill(); ctx.stroke();
            ctx.restore();

            ctx.save();
            ctx.translate(bx + b.splitOffset, by + b.splitOffset * 0.3);
            ctx.rotate(0.18);
            ctx.fillStyle = '#ecfdf5';
            ctx.strokeStyle = '#059669';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(2, -38, 70, 76, 8);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillStyle = b.wrongShake > 0 ? '#fff1f2' : '#fffdf8';
            ctx.strokeStyle = b.wrongShake > 0 ? '#e11d48' : '#8b5e34';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.roundRect(bx - 74, by - 40, 148, 80, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#14274e';
            ctx.font = '900 18px "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(b.text, bx, by + 6, 134);
          }
        });

        // Vệt kiếm Katana chém chéo
        st.slashes = st.slashes.filter(function (sl) { return sl.alpha > 0.04; });
        st.slashes.forEach(function (sl) {
          sl.alpha *= 0.86;
          ctx.save();
          ctx.globalAlpha = sl.alpha;
          ctx.strokeStyle = '#b51f37';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sl.x - 75, sl.y + 52);
          ctx.lineTo(sl.x + 75, sl.y - 52);
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
        });

        // Mảnh gỗ bắn ra
        st.chips = st.chips.filter(function (c) { return c.alpha > 0.04; });
        st.chips.forEach(function (c) {
          c.x += c.vx; c.y += c.vy; c.vy += 0.25; c.alpha *= 0.94;
          ctx.globalAlpha = c.alpha;
          ctx.fillStyle = '#d97706';
          ctx.fillRect(c.x, c.y, 7, 4);
          ctx.globalAlpha = 1;
        });
      }
      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return function () { cancelAnimationFrame(raf); };
  }, [paused]);

  function handleSlash(e) {
    if (paused || stRef.current.locked || !currentQ) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    const hit = stRef.current.boards.find(function (b) {
      return !b.sliced && Math.abs(x - (b.drawX || b.x)) <= 78 && Math.abs(y - (b.drawY || 165)) <= 48;
    });
    if (!hit) return;

    stRef.current.slashes.push({ x: hit.drawX, y: hit.drawY, alpha: 1 });
    if (hit.isCorrect) {
      stRef.current.locked = true;
      hit.sliced = true;
      sounds.playCorrect();
      speakJapanese(hit.text, null, 0.94);
      for (let i = 0; i < 12; i++) {
        stRef.current.chips.push({
          x: hit.drawX, y: hit.drawY,
          vx: (Math.random() - 0.5) * 8, vy: -3 - Math.random() * 5, alpha: 1
        });
      }
      const nc = combo + 1;
      const ns = score + 120 + nc * 20;
      setCombo(nc);
      setScore(ns);
      setFeedback({ ok: true, text: 'Chém chuẩn! ' + currentQ.base + ' chia ' + currentQ.targetForm + ' là ' + currentQ.ans });
      scheduleRoundAction(function () {
        if (roundIdx + 1 >= totalQ) { sounds.playLevelUp(); onWin(stage, lives, ns, mistakes); }
        else { setRoundIdx(roundIdx + 1); loadRound(roundIdx + 1); }
      }, 1000);
    } else {
      hit.wrongShake = 1;
      sounds.playWrong();
      const nl = lives - 1;
      setLives(nl);
      setCombo(0);
      const nm = mistakes.concat([{ prompt: currentQ.base + ' (' + currentQ.targetForm + ')', correct: currentQ.ans, detail: currentQ.ex }]);
      setMistakes(nm);
      setFeedback({ ok: false, text: 'Chém hụt! Đáp án đúng là "' + currentQ.ans + '". ' + currentQ.ex });
      if (nl <= 0) {
        stRef.current.locked = true;
        scheduleRoundAction(function () { onLose(stage, 0, score, nm); }, 900);
      }
    }
  }

  return (
    <div className="rounded-2xl border border-stone-300 bg-[#fffefb] shadow-md overflow-hidden">
      <div className="px-4 py-3 bg-[#faf7f0] border-b border-stone-200 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[0, 1, 2].map(function (i) { return <Heart key={i} size={17} className={i < lives ? 'text-[#b51f37] fill-[#b51f37]' : 'text-stone-300'} />; })}
          </div>
          <span className="text-xs font-extrabold text-[#14274e]">Đòn {roundIdx + 1}/{totalQ}</span>
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-black">
              <Flame size={12} /> Liên kích x{combo}
            </span>
          )}
        </div>
        <span className="px-3 py-1 rounded-lg bg-white border border-stone-300 text-xs font-mono font-black text-[#14274e]">
          {score} điểm
        </span>
      </div>

      {currentQ && (
        <div className="px-5 py-3.5 bg-white border-b border-stone-200 flex items-center justify-center gap-3 flex-wrap">
          <span className="font-jp text-xl sm:text-2xl font-black text-[#14274e]">{currentQ.base}</span>
          <span className="text-xs font-bold text-stone-400">({currentQ.reading})</span>
          <span className="px-3 py-1 rounded-lg bg-[#b51f37] text-white text-xs font-extrabold">
            Chém: {currentQ.targetForm}
          </span>
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={800}
        height={300}
        onClick={handleSlash}
        className="w-full h-auto block cursor-crosshair select-none"
      />

      <div className="px-4 py-2.5 bg-[#faf7f0] border-t border-stone-200 min-h-[42px] flex items-center justify-center text-xs font-bold">
        {feedback ? (
          <span className={'inline-flex items-center gap-1.5 ' + (feedback.ok ? 'text-emerald-700' : 'text-rose-700')}>
            {feedback.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span>{feedback.text}</span>
          </span>
        ) : (
          <span className="text-stone-500">Bấm chém tấm bia gỗ mang động từ đã chia đúng thể yêu cầu</span>
        )}
      </div>
    </div>
  );
}

// ══════════════════ 4. ĐÈN LỒNG NGỮ PHÁP (MATSURI LANTERN SENTENCE BUILDER) ══════════════════
export default function JapaneseSkillGames({
  gameId,
  level,
  stage,
  vocabPool,
  kanjiPool,
  paused,
  restartKey,
  onPlayingChange,
  onWin,
  onLose
}) {
  useEffect(function () {
    if (typeof onPlayingChange === 'function') onPlayingChange(true);
  }, [gameId, stage, restartKey]);

  if (gameId === 'listen_bell') {
    return <WindChimeGame stage={stage} vocabPool={vocabPool} paused={paused} restartKey={restartKey} onWin={onWin} onLose={onLose} />;
  }
  if (gameId === 'particle_bridge') {
    return <ParticleBridgeGame level={level} stage={stage} paused={paused} restartKey={restartKey} onWin={onWin} onLose={onLose} />;
  }
  if (gameId === 'verb_dojo') {
    return <VerbDojoGame level={level} stage={stage} paused={paused} restartKey={restartKey} onWin={onWin} onLose={onLose} />;
  }
  return null;
}
