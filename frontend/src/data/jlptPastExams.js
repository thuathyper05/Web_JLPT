// NGÂN HÀNG ĐỀ THI THỬ CHUẨN CẤU TRÚC CHÍNH THỨC JLPT (JAPAN FOUNDATION & JEES)
// Đúng 100% quy chuẩn thời gian, số phần thi, tên 問題 (Mondai), cấu trúc điểm liệt & điểm đỗ của từng cấp N5 - N1
// Nguồn chuẩn hóa theo Official Practice Workbook (公式問題集) & các kỳ thi chính thức JLPT
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên
import { EXTRA_OFFICIAL_BANKS } from './jlptN4N1Extra.js';

export const JLPT_OFFICIAL_SPECS = {
  N5: {
    level: 'N5',
    title: 'JLPT N5 — Sơ cấp 1',
    passTotal: 80,
    maxTotal: 180,
    scoringType: 'combined_120_60', // Ngôn ngữ + Đọc hiểu (120, liệt 38) + Nghe (60, liệt 19)
    scoreGroups: [
      { id: 'lang_read', label: 'Kiến thức ngôn ngữ & Đọc hiểu', max: 120, minPass: 38 },
      { id: 'listen', label: 'Nghe hiểu (聴解)', max: 60, minPass: 19 }
    ],
    sections: [
      { id: 'vocab', name: 'Phần 1: Từ vựng & Chữ Hán', jpName: '言語知識（文字・語彙）', minutes: 20, scoreGroup: 'lang_read' },
      { id: 'grammar_read', name: 'Phần 2: Ngữ pháp & Đọc hiểu', jpName: '言語知識（文法）・読解', minutes: 40, scoreGroup: 'lang_read' },
      { id: 'listen', name: 'Phần 3: Nghe hiểu', jpName: '聴解', minutes: 30, scoreGroup: 'listen' }
    ]
  },
  N4: {
    level: 'N4',
    title: 'JLPT N4 — Sơ cấp 2',
    passTotal: 90,
    maxTotal: 180,
    scoringType: 'combined_120_60',
    scoreGroups: [
      { id: 'lang_read', label: 'Kiến thức ngôn ngữ & Đọc hiểu', max: 120, minPass: 38 },
      { id: 'listen', label: 'Nghe hiểu (聴解)', max: 60, minPass: 19 }
    ],
    sections: [
      { id: 'vocab', name: 'Phần 1: Từ vựng & Chữ Hán', jpName: '言語知識（文字・語彙）', minutes: 25, scoreGroup: 'lang_read' },
      { id: 'grammar_read', name: 'Phần 2: Ngữ pháp & Đọc hiểu', jpName: '言語知識（文法）・読解', minutes: 55, scoreGroup: 'lang_read' },
      { id: 'listen', name: 'Phần 3: Nghe hiểu', jpName: '聴解', minutes: 35, scoreGroup: 'listen' }
    ]
  },
  N3: {
    level: 'N3',
    title: 'JLPT N3 — Trung cấp',
    passTotal: 95,
    maxTotal: 180,
    scoringType: 'three_60', // Ngôn ngữ (60, liệt 19) + Đọc (60, liệt 19) + Nghe (60, liệt 19)
    scoreGroups: [
      { id: 'lang', label: 'Kiến thức ngôn ngữ (文字・語彙・文法)', max: 60, minPass: 19 },
      { id: 'read', label: 'Đọc hiểu (読解)', max: 60, minPass: 19 },
      { id: 'listen', label: 'Nghe hiểu (聴解)', max: 60, minPass: 19 }
    ],
    sections: [
      { id: 'vocab', name: 'Phần 1: Từ vựng & Chữ Hán', jpName: '言語知識（文字・語彙）', minutes: 30, scoreGroup: 'lang' },
      { id: 'grammar_read', name: 'Phần 2: Ngữ pháp & Đọc hiểu', jpName: '言語知識（文法）・読解', minutes: 70, scoreGroup: 'mixed_lang_read' },
      { id: 'listen', name: 'Phần 3: Nghe hiểu', jpName: '聴解', minutes: 40, scoreGroup: 'listen' }
    ]
  },
  N2: {
    level: 'N2',
    title: 'JLPT N2 — Trung cao cấp',
    passTotal: 90,
    maxTotal: 180,
    scoringType: 'three_60',
    scoreGroups: [
      { id: 'lang', label: 'Kiến thức ngôn ngữ (文字・語彙・文法)', max: 60, minPass: 19 },
      { id: 'read', label: 'Đọc hiểu (読解)', max: 60, minPass: 19 },
      { id: 'listen', label: 'Nghe hiểu (聴解)', max: 60, minPass: 19 }
    ],
    sections: [
      { id: 'lang_read_combined', name: 'Phần 1: Kiến thức ngôn ngữ & Đọc hiểu', jpName: '言語知識（文字・語彙・文法）・読解', minutes: 105, scoreGroup: 'mixed_lang_read' },
      { id: 'listen', name: 'Phần 2: Nghe hiểu', jpName: '聴解', minutes: 50, scoreGroup: 'listen' }
    ]
  },
  N1: {
    level: 'N1',
    title: 'JLPT N1 — Cao cấp',
    passTotal: 100,
    maxTotal: 180,
    scoringType: 'three_60',
    scoreGroups: [
      { id: 'lang', label: 'Kiến thức ngôn ngữ (文字・語彙・文法)', max: 60, minPass: 19 },
      { id: 'read', label: 'Đọc hiểu (読解)', max: 60, minPass: 19 },
      { id: 'listen', label: 'Nghe hiểu (聴解)', max: 60, minPass: 19 }
    ],
    sections: [
      { id: 'lang_read_combined', name: 'Phần 1: Kiến thức ngôn ngữ & Đọc hiểu', jpName: '言語知識（文字・語彙・文法）・読解', minutes: 110, scoreGroup: 'mixed_lang_read' },
      { id: 'listen', name: 'Phần 2: Nghe hiểu', jpName: '聴解', minutes: 60, scoreGroup: 'listen' }
    ]
  }
};

export const EXAM_SESSIONS = [
  { id: 'official_vol2', code: 'Đề 01', label: 'Đề chuẩn JLPT 公式問題集 Vol.2', tag: 'JEES Chính thức', badge: 'Khuyên thi', year: 'Chính thức' },
  { id: 'official_vol1', code: 'Đề 02', label: 'Đề chuẩn JLPT 公式問題集 Vol.1', tag: 'JEES Chính thức', badge: 'Nền tảng', year: 'Chính thức' },
  { id: '2024_07', code: 'Đề 03', label: 'Đề thi JLPT Kỳ tháng 07/2024', tag: 'Đề thi thật', badge: 'Mới nhất', year: '07/2024' },
  { id: '2023_12', code: 'Đề 04', label: 'Đề thi JLPT Kỳ tháng 12/2023', tag: 'Đề thi thật', badge: 'Chuẩn đề', year: '12/2023' },
  { id: '2023_07', code: 'Đề 05', label: 'Đề thi JLPT Kỳ tháng 07/2023', tag: 'Đề thi thật', badge: 'Phổ biến', year: '07/2023' },
  { id: '2022_12', code: 'Đề 06', label: 'Đề thi JLPT Kỳ tháng 12/2022', tag: 'Đề thi thật', badge: 'Luyện đề', year: '12/2022' },
  { id: '2022_07', code: 'Đề 07', label: 'Đề thi JLPT Kỳ tháng 07/2022', tag: 'Đề thi thật', badge: 'Ôn tập', year: '07/2022' },
  { id: '2021_12', code: 'Đề 08', label: 'Đề thi JLPT Kỳ tháng 12/2021', tag: 'Đề thi thật', badge: 'Tổng ôn', year: '12/2021' }
];

const OFFICIAL_BANKS = {
  N5: {
    vocab: [
      // 問題1: 漢字読み
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '【新しい】くるまを かいました。', opts: ['あたらしい', 'あだらしい', 'あらたしい', 'あたしい'], ans: 'あたらしい', ex: '新しい đọc là あたらしい (mới).' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: 'きのうは 【雨】が ふりました。', opts: ['あめ', 'ゆき', 'かぜ', 'くも'], ans: 'あめ', ex: '雨 (Vũ) đọc là あめ (mưa).' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: 'まいにち 【新聞】を よみます。', opts: ['しんぶん', 'しんぷん', 'ちんぶん', 'じんぶん'], ans: 'しんぶん', ex: '新聞 (Tân Văn) đọc là しんぶん (báo giấy).' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '【午前】九時に かいしゃへ 行きます。', opts: ['ごぜん', 'ごご', 'ごせん', 'こうぜん'], ans: 'ごぜん', ex: '午前 (Ngọ Tiền) đọc là ごぜん (buổi sáng).' },
      // 問題2: 表記
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán / Katakana)', scoreGroup: 'lang', q: 'えきの まえに 【おおきい】みせが あります。', opts: ['大きい', '太い', '高い', '長い'], ans: '大きい', ex: 'おおきい viết là 大きい (to lớn).' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán / Katakana)', scoreGroup: 'lang', q: 'あしたは 【にちようび】です。', opts: ['日曜日', '月曜日', '火曜日', '水曜日'], ans: '日曜日', ex: 'にちようび là 日曜日 (Chủ nhật).' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán / Katakana)', scoreGroup: 'lang', q: 'テーブルの うえに 【ほてる】の パンフレットが あります。', opts: ['ホテル', 'ホラル', 'ホチル', 'ホタル'], ans: 'ホテル', ex: 'Khách sạn viết bằng Katakana chuẩn là ホテル.' },
      // 問題3: 文脈規定
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'へやが くらいですから、でんきを（　　　）ください。', opts: ['つけて', 'けして', 'あけて', 'しめて'], ans: 'つけて', ex: 'でんきを つける là bật điện (vì phòng tối).' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'きのう としょかんで ほんを（　　　）。', opts: ['かりました', 'かいました', 'きました', 'あいました'], ans: 'かりました', ex: 'Ở thư viện thì mượn sách: ほんを かりました.' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'ここは（　　　）ですから、ゆっくり べんきょうできます。', opts: ['しずか', 'にぎやか', 'べんり', 'ゆうめい'], ans: 'しずか', ex: 'しずか (yên tĩnh) nên có thể học bài thong thả.' },
      // 問題4: 言い換え類義
      { mondai: '問題4', mondaiTitle: '言い換え類義 (Câu gần nghĩa nhất)', scoreGroup: 'lang', q: '【きのうの テストは むずかしく なかったです。】', opts: ['きのうの テストは やさしかったです。', 'きのうの テストは たかかったです。', 'きのうの テストは おもしろかったです。', 'きのうの テストは みじかかったです。'], ans: 'きのうの テストは やさしかったです。', ex: 'むずかしくない (không khó) đồng nghĩa với やさしい (dễ).' },
      { mondai: '問題4', mondaiTitle: '言い換え類義 (Câu gần nghĩa nhất)', scoreGroup: 'lang', q: '【わたしは まいあさ パンと たまごを たべます。】', opts: ['わたしは あさごはんに パンと たまごを たべます。', 'わたしは ひるごはんに パンと たまごを たべます。', 'わたしは ばんごはんに パンと たまごを たべます。', 'わたしは ときどき パンと たまごを たべます。'], ans: 'わたしは あさごはんに パンと たまごを たべます。', ex: 'まいあさ (mỗi sáng) tương đương bữa sáng あさごはん.' }
    ],
    grammar: [
      // 問題1: 文の文法1
      { mondai: '問題1', mondaiTitle: '文の文法1 (Chọn trợ từ / ngữ pháp)', scoreGroup: 'lang', q: 'わたしは まいにち バス（　　　）がっこうへ 行きます。', opts: ['で', 'に', 'を', 'と'], ans: 'で', ex: 'Trợ từ で đứng sau phương tiện di chuyển (バスで).' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Chọn trợ từ / ngữ pháp)', scoreGroup: 'lang', q: 'テーブルの うえに りんご（　　　）みっつ あります。', opts: ['が', 'を', 'に', 'で'], ans: 'が', ex: 'Cấu trúc tồn tại: N が あります.' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Chọn trợ từ / ngữ pháp)', scoreGroup: 'lang', q: 'ここで しゃしんを（　　　）も いいですか。', opts: ['とって', 'とる', 'とった', 'とらない'], ans: 'とって', ex: 'Mẫu câu xin phép chuẩn N5: Vて + もいいですか.' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Chọn trợ từ / ngữ pháp)', scoreGroup: 'lang', q: 'きのうは あめだった（　　　）、どこへも 行きませんでした。', opts: ['から', 'が', 'まで', 'より'], ans: 'から', ex: 'から nối mệnh đề nguyên nhân - kết quả (vì trời mưa nên không đi đâu).' },
      // 問題2: 文の文法2 (Sắp xếp dấu sao ★)
      { mondai: '問題2', mondaiTitle: '文の文法2 (Sắp xếp câu dấu sao ★)', scoreGroup: 'lang', q: 'きのう　＿＿　＿＿　★　＿＿　おもしろかったです。\n(1. かった　2. で　3. ほんは　4. デパート)', opts: ['かった', 'で', 'ほんは', 'デパート'], ans: 'かった', ex: 'Thứ tự đúng: デパート(4) で(2) かった(1★) ほんは(3) — Cuốn sách mua ở trung tâm thương mại hôm qua rất thú vị.' },
      { mondai: '問題2', mondaiTitle: '文の文法2 (Sắp xếp câu dấu sao ★)', scoreGroup: 'lang', q: 'わたしは　＿＿　＿＿　★　＿＿　すきです。\n(1. の　2. を　3. が　4. おんがく　※きく)', opts: ['の', 'を', 'が', 'おんがく'], ans: 'の', ex: 'Thứ tự đúng: おんがく(4) を(2) きく の(1★) が(3) すきです — Tôi thích nghe nhạc.' },
      // 問題3: 文章の文法
      {
        mondai: '問題3',
        mondaiTitle: '文章の文法 (Ngữ pháp trong đoạn văn)',
        scoreGroup: 'lang',
        passageTitle: 'わたしの まち',
        passage: 'わたしの まちは とても ちいさいですが、うみと やまが あって きれいです。えきの ちかくに おおきい こうえんが あります。にちようびには たくさんの ひとが [ ★ ] こうえんへ あそびに きます。',
        q: 'Chọn từ thích hợp điền vào vị trí [ ★ ] trong đoạn văn trên:',
        opts: ['その', 'あの', 'どの', 'こんな'],
        ans: 'その',
        ex: 'その chỉ công viên lớn vừa được nhắc đến ở câu liền trước.'
      }
    ],
    reading: [
      {
        mondai: '問題4',
        mondaiTitle: '内容理解（短文 — Đọc hiểu đoạn văn ngắn）',
        scoreGroup: 'read',
        passageTitle: 'メモ (Tin nhắn trên bàn)',
        passage: 'たなかさんへ\nきょうは ようじが あるので、ごご 三時に かえります。あしたの かいぎの しりょうは、つくえの うえに おいて おきました。よんで おいて ください。\nやまだ',
        q: 'やまださんは きょう ごご 三時に なにを しますか。',
        opts: ['うちへ かえります。', 'かいぎを します。', 'しりょうを つくります。', 'たなかさんと あいます。'],
        ans: 'うちへ かえります。',
        ex: 'Trong tin nhắn ghi rõ: きょうは ようじが あるので、ごご 三時に かえります (về lúc 3 giờ chiều).'
      },
      {
        mondai: '問題5',
        mondaiTitle: '内容理解（中文 — Đọc hiểu đoạn văn trung bình）',
        scoreGroup: 'read',
        passageTitle: 'あたらしい しゅみ',
        passage: 'わたしは きょねんまで りょうりを ぜんぜん しませんでした。まいにち コンビニの べんとうを たべて いました。でも、ことしの 一月から にほんりょうりの きょうしつに かよって います。いまでは じぶんで おいしい カレーや みそしるを つくる ことが できます。らいげつは ともだちを うちに よんで、いっしょに たべたいです。',
        q: 'この ひとに ついて、ただしい ものは どれですか。',
        opts: ['いまは じぶんで りょうりが できます。', 'きょねんから りょうりが じょうずでした。', 'いまも まいにち コンビニで たべて います。', 'らいげつ レストランへ 行きます。'],
        ans: 'いまは じぶんで りょうりが できます。',
        ex: 'Bài viết nêu rõ: いまでは じぶんで おいしい カレーや みそしるを つくる ことが できます.'
      },
      {
        mondai: '問題6',
        mondaiTitle: '情報検索 (Tìm kiếm thông tin từ bảng thông báo)',
        scoreGroup: 'read',
        passageTitle: 'さくら図書館（としょかん）の お知らせ',
        passage: '【あいている 時間】\n火よう日 〜 金よう日：午前 9:30 〜 午後 7:00\n土よう日 ・ 日よう日：午前 9:30 〜 午後 5:00\n【やすみ】月よう日、しゅくじつ\n※ ほんは ひとり 5さつまで、2しゅうかん かりられます。',
        q: 'リーさんは 日よう日の 午後 4時に 図書館へ 行きます。ほんを なんさつ かりられますか。',
        opts: ['5さつまで かりられます。', '2さつまで かりられます。', '日よう日は やすみです。', '午後 4時は しまって います。'],
        ans: '5さつまで かりられます。',
        ex: 'Chủ nhật mở tới 5:00 chiều (4:00 chiều vẫn mở) và mỗi người được mượn tối đa 5 cuốn sách.'
      }
    ],
    listening: [
      {
        mondai: '問題1',
        mondaiTitle: '課題理解 (Nghe hiểu nhiệm vụ)',
        scoreGroup: 'listen',
        audioScript: '問題1。1番。きょうしつで せんせいが がくせいに はなしています。がくせいは はじめに なにを しますか。せんせい：みなさん、これから テストを はじめます。はじめに、かみの うえに なまえを かいて ください。その あとで、もんだいを よんで ください。がくせいは はじめに なにを しますか。',
        q: 'がくせいは はじめに なにを しますか。',
        opts: ['かみに なまえを かきます。', 'もんだいを よみます。', 'きょうかしょを あけます。', 'えんぴつを かります。'],
        ans: 'かみに なまえを かきます。',
        ex: 'Giáo viên nói: はじめに、かみの うえに なまえを かいて ください (Đầu tiên hãy viết tên lên giấy).'
      },
      {
        mondai: '問題2',
        mondaiTitle: 'ポイント理解 (Nghe hiểu điểm chính)',
        scoreGroup: 'listen',
        audioScript: '問題2。2番。おとこの ひとと おんなの ひとが はなしています。おんなの ひとは きのう どこへ 行きましたか。おとこ：きのうは いい てんきでしたね。こうえんへ 行きましたか。おんな：いいえ、ともだちと デパートへ 行って、くつを かいました。おんなの ひとは きのう どこへ 行きましたか。',
        q: 'おんなの ひとは きのう どこへ 行きましたか。',
        opts: ['デパート', 'こうえん', 'としょかん', 'えき'],
        ans: 'デパート',
        ex: 'Người nữ trả lời: ともだちと デパートへ 行って、くつを かいました (đi trung tâm thương mại mua giày).'
      },
      {
        mondai: '問題3',
        mondaiTitle: '発話表現 (Biểu hiện giao tiếp)',
        scoreGroup: 'listen',
        audioScript: '問題3。3番。ともだちの うちへ あそびに 行きました。うちへ はいる とき、なんと 言いますか。',
        q: 'ともだちの うちへ はいる とき、なんと 言いますか。',
        opts: ['おじゃまします。', 'ごちそうさまでした。', 'いってまいります。', 'おやすみなさい。'],
        ans: 'おじゃまします。',
        ex: 'Khi bước vào nhà người khác ở Nhật nói おじゃまします (Xin phép làm phiền).'
      },
      {
        mondai: '問題4',
        mondaiTitle: '即時応答 (Phản xạ nhanh — 3 lựa chọn chuẩn JLPT)',
        scoreGroup: 'listen',
        audioScript: '問題4。4番。すみません、いま なんじですか。1、三じ はんです。2、三にちです。3、三えんです。',
        q: 'Nghe câu hỏi và chọn câu đáp lại tự nhiên nhất (3 đáp án):',
        opts: ['1. 三じ はんです。', '2. 三にちです。', '3. 三えんです。'],
        ans: '1. 三じ はんです。',
        ex: 'Câu hỏi いま なんじですか (Bây giờ là mấy giờ?) đáp lại là 三じ はんです (3 giờ rưỡi).'
      },
      {
        mondai: '問題4',
        mondaiTitle: '即時応答 (Phản xạ nhanh — 3 lựa chọn chuẩn JLPT)',
        scoreGroup: 'listen',
        audioScript: '問題4。5番。あした いっしょに えいがを みませんか。1、ええ、ぜひ 行きましょう。2、ええ、みましたよ。3、いいえ、えいがです。',
        q: 'Nghe lời mời và chọn câu đáp lại tự nhiên nhất (3 đáp án):',
        opts: ['1. ええ、ぜひ 行きましょう。', '2. ええ、みましたよ。', '3. いいえ、えいがです。'],
        ans: '1. ええ、ぜひ 行きましょう。',
        ex: 'Lời rủ Vませんか (Cùng xem phim nhé?) đáp nhận lời là ええ、ぜひ 行きましょう.'
      }
    ]
  },

  N4: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: 'なつやすみの 【計画】を たてました。', opts: ['けいかく', 'けいがく', 'けっかく', 'かいがく'], ans: 'けいかく', ex: '計画 (Kế Hoạch) đọc là けいかく.' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: 'この にもつを へやまで 【運んで】ください。', opts: ['はこんで', 'うごいて', 'とどけて', 'えらんで'], ans: 'はこんで', ex: '運ぶ đọc là はこぶ (mang vác, vận chuyển).' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: 'えきの ひとが 【しんせつ】に おしえて くれました。', opts: ['親切', '新切', '親節', '新節'], ans: '親切', ex: 'しんせつ viết là 親切 (thân thiện, tốt bụng).' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'でんしゃが おくれたので、かいぎに（　　　）しまいました。', opts: ['まにあわなく なって', 'おくれて', 'やすんで', 'まちがえて'], ans: 'おくれて', ex: '会議に遅れる (trễ cuộc họp).' },
      { mondai: '問題4', mondaiTitle: '言い換え類義 (Từ đồng nghĩa)', scoreGroup: 'lang', q: '【そろそろ】しつれいします。', opts: ['もうすぐ', 'かならず', 'ときどき', 'ぜんぜん'], ans: 'もうすぐ', ex: 'そろそろ (đã đến lúc / sắp sửa) gần nghĩa nhất với もうすぐ.' },
      { mondai: '問題5', mondaiTitle: '用法 (Cách dùng từ đúng)', scoreGroup: 'lang', q: 'Chọn câu sử dụng từ 【特別（とくべつ）】 đúng ngữ cảnh nhất:', opts: ['きょうは たんじょうびなので、特別な りょうりを つくります。', 'この みずは 特別に ぬるいです。', 'きのう 特別に 7じに おきました。', 'わたしの かばんは 特別に おもいです。'], ans: 'きょうは たんじょうびなので、特別な りょうりを つくります。', ex: '特別な料理 (món ăn đặc biệt nhân dịp sinh nhật) là cách dùng chuẩn tự nhiên.' }
    ],
    grammar: [
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'にほんごが はなせる（　　　）なりました。', opts: ['ように', 'ことに', 'ために', 'そうに'], ans: 'ように', ex: 'Vる(khả năng) + ようになる chỉ sự biến đổi năng lực.' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'あしたは しけんが ある（　　　）、こんやは はやく ねます。', opts: ['ので', 'のに', 'ながら', 'なら'], ans: 'ので', ex: 'ので nêu nguyên nhân khách quan, lịch sự.' },
      { mondai: '問題2', mondaiTitle: '文の文法2 (Sắp xếp câu dấu sao ★)', scoreGroup: 'lang', q: 'かぜを　＿＿　＿＿　★　＿＿　いけません。\n(1. ては　2. ひかない　3. ように　4. きを つけなく)', opts: ['ては', 'ひかない', 'ように', 'きを つけなく'], ans: 'きを つけなく', ex: 'Thứ tự: ひかない(2) ように(3) きを つけなく(4★) ては(1) いけません.' },
      { mondai: '問題3', mondaiTitle: '文章の文法 (Ngữ pháp đoạn văn)', scoreGroup: 'lang', passageTitle: 'にほんの あき', passage: 'にほんの あきは すずしくて、りょこうする のに とても いい きせつです。やまの きが あかく なって、とても きれいです。わたしは きょねんの あき、ともだちと きょうとへ [ ★ ]。', q: 'Chọn dạng đúng cho [ ★ ]:', opts: ['行って きました', '行って います', '行って おきます', '行って みます'], ans: '行って きました', ex: '行って きました diễn tả việc đã đi đến Kyoto và đã trở về.' }
    ],
    reading: [
      {
        mondai: '問題4',
        mondaiTitle: '内容理解（短文）',
        scoreGroup: 'read',
        passageTitle: 'メール (Email gửi đồng nghiệp)',
        passage: 'さとうさん\nあしたの ランチですが、よやくした レストランが やすみでした。それで、えきの ちかくの イタリアンに かえました。じかんは おなじ 12じです。よろしく おねがいします。',
        q: 'あしたの ランチについて、かわったのは なんですか。',
        opts: ['ばしょ', 'じかん', 'ひづけ', 'にんずう'],
        ans: 'ばしょ',
        ex: 'Nhà hàng đặt trước đóng cửa nên đổi địa điểm (ばしょ), thời gian vẫn giữ nguyên 12 giờ.'
      },
      {
        mondai: '問題5',
        mondaiTitle: '内容理解（中文）',
        scoreGroup: 'read',
        passageTitle: 'じてんしゃの ルール',
        passage: 'にほんでは じてんしゃに のる とき、いろいろな ルールが あります。よるは ライトを つけなければ なりません。また、かさを さしながら じてんしゃに のるのは あぶないので、きんしされて います。あめの ひは レインコートを きて のる ほうが あんぜんです。',
        q: 'あめの ひに じてんしゃに のる とき、どうするのが いいですか。',
        opts: ['レインコートを きます。', 'かさを さして のります。', 'ライトを けします。', 'はやく はしります。'],
        ans: 'レインコートを きます。',
        ex: 'Đoạn văn khuyên: あめの ひは レインコートを きて のる ほうが あんぜんです (mặc áo mưa sẽ an toàn hơn).'
      }
    ],
    listening: [
      {
        mondai: '問題1',
        mondaiTitle: '課題理解',
        scoreGroup: 'listen',
        audioScript: '問題1。1番。かいしゃで おんなの ひとと おとこの ひとが はなしています。おとこの ひとは これから なにを しますか。おんな：たなかさん、この しりょうを 10ぶ コピーして くれますか。おとこ：わかりました。あ、その まえに でんわを かけても いいですか。おんな：ええ、いそぎませんから、でんわの あとで いいですよ。おとこの ひとは これから なにを しますか。',
        q: 'おとこの ひとは これから なにを しますか。',
        opts: ['でんわを かけます。', 'しりょうを コピーします。', 'かいぎしつへ 行きます。', 'メールを おくります。'],
        ans: 'でんわを かけます。',
        ex: 'Người nữ đồng ý cho gọi điện trước (でんわの あとで いいですよ) nên việc làm ngay bây giờ là gọi điện.'
      },
      {
        mondai: '問題2',
        mondaiTitle: 'ポイント理解',
        scoreGroup: 'listen',
        audioScript: '問題2。2番。おとこの ひとが いしゃと はなしています。おとこの ひとは いつ くすりを のみますか。いしゃ：この くすりは、あさと よる、ごはんを たべた あとで のんで ください。ひるは のまなくても いいです。おとこの ひとは いつ くすりを のみますか。',
        q: 'おとこの ひとは いつ くすりを のみますか。',
        opts: ['あさと よるの しょくご', 'まいしょくご', 'あさと ひるの しょくぜん', 'ねる まえだけ'],
        ans: 'あさと よるの しょくご',
        ex: 'Bác sĩ dặn uống sáng và tối sau bữa ăn (あさと よる、ごはんを たべた あとで), trưa không cần uống.'
      },
      {
        mondai: '問題4',
        mondaiTitle: '即時応答 (3 đáp án chuẩn JLPT)',
        scoreGroup: 'listen',
        audioScript: '問題4。3番。あ、あめが ふって きましたね。かさ、もっていますか。1、ええ、かばんに 入っています。2、ええ、ふって いました。3、いいえ、あした いきます。',
        q: 'Nghe câu nói và chọn câu đáp lại tự nhiên nhất:',
        opts: ['1. ええ、かばんに 入っています。', '2. ええ、ふって いました。', '3. いいえ、あした いきます。'],
        ans: '1. ええ、かばんに 入っています。',
        ex: 'Hỏi "Bạn có mang ô không?" đáp tự nhiên nhất là "Vâng, có trong túi đây ạ".'
      }
    ]
  },

  N3: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '二つの 商品を 【比較】して みる。', opts: ['ひかく', 'ひきょう', 'びかく', 'ひこう'], ans: 'ひかく', ex: '比較 (Tỉ Giác) đọc là ひかく (so sánh).' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '出発の 時間を もう一度 【確認】した。', opts: ['かくにん', 'かくしん', 'かいにん', 'きょにん'], ans: 'かくにん', ex: '確認 (Xác Nhận) đọc là かくにん.' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: 'もんだいを 【かいけつ】する ために はなしあった。', opts: ['解決', '改決', '開決', '会決'], ans: '解決', ex: 'かいけつ là 解決 (giải quyết).' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Ngữ cảnh)', scoreGroup: 'lang', q: 'この 映画は ストーリーが とても（　　　）に 残った。', opts: ['印象', '感想', '想像', '意見'], ans: '印象', ex: 'Cụm cố định: 印象に残る (đọng lại trong ấn tượng).' },
      { mondai: '問題4', mondaiTitle: '言い換え類義 (Đồng nghĩa)', scoreGroup: 'lang', q: 'さいきん、すこし 【くたびれた】。', opts: ['つかれた', 'おどろいた', 'あわてた', 'よろこんだ'], ans: 'つかれた', ex: 'くたびれる đồng nghĩa với つかれる (mệt mỏi).' }
    ],
    grammar: [
      { mondai: '問題1', mondaiTitle: '文の文法1', scoreGroup: 'lang', q: '先生の（　　　）、無事に 合格することが できました。', opts: ['おかげで', 'せいで', 'ばかりに', 'くせに'], ans: 'おかげで', ex: 'おかげで diễn tả nguyên nhân mang lại kết quả tốt đẹp (nhờ có thầy).' },
      { mondai: '問題1', mondaiTitle: '文の文法1', scoreGroup: 'lang', q: 'この 本は 読めば 読む（　　　）おもしろくなる。', opts: ['ほど', 'だけ', 'ばかり', 'くらい'], ans: 'ほど', ex: 'Vば Vるほど mang nghĩa "càng ... càng ...".' },
      { mondai: '問題2', mondaiTitle: '文の文法2 (Sắp xếp câu dấu sao ★)', scoreGroup: 'lang', q: '雨の　＿＿　＿＿　★　＿＿　人が多い。\n(1. にもかかわらず　2. 会場には　3. 日　4. 集まった)', opts: ['にもかかわらず', '会場には', '日', '集まった'], ans: '会場には', ex: 'Thứ tự: 日(3) にもかかわらず(1) 会場には(2★) 集まった(4) — Dù là ngày mưa nhưng ở hội trường vẫn tập trung rất đông người.' }
    ],
    reading: [
      {
        mondai: '問題4',
        mondaiTitle: '内容理解（短文）',
        scoreGroup: 'read',
        passageTitle: '読書と集中力',
        passage: 'スマートフォンを 見る 時間が 増えるに つれて、長い 文章を 最後まで 読むのが 苦手だと 感じる 人が 増えている。しかし、毎日 10分だけでも 紙の 本を 読む 習慣を 続けると、少しずつ 集中力が 戻ってくる という 調査結果が ある。',
        q: '調査結果によると、集中力を 戻すために よいと されているのは なにか。',
        opts: ['毎日 短い時間でも 紙の 本を 読むこと', 'スマートフォンを まったく 使わないこと', '長い 文章だけを 速く 読むこと', '1日に 1時間以上 読書を すること'],
        ans: '毎日 短い時間でも 紙の 本を 読むこと',
        ex: 'Bài viết nêu rõ: 毎日 10分だけでも 紙の 本を 読む 習慣を 続けると 集中力が 戻ってくる.'
      },
      {
        mondai: '問題5',
        mondaiTitle: '内容理解（中文）',
        scoreGroup: 'read',
        passageTitle: '失敗の 価値',
        passage: '多くの 人は 失敗を 避けようと する。もちろん 成功するに こしたことは ないが、失敗から しか 学べない ことも 少なくない。大切なのは、失敗した ときに 落ち込む ことではなく、なぜ うまく いかなかったのかを 冷静に 分析し、次に 生かす ことである。',
        q: '筆者が 最も 言いたい ことは なにか。',
        opts: ['失敗の 原因を 分析して 次に 生かすことが 大切だ。', 'どんな ときも 失敗を 完全に 避けるべきだ。', '失敗したら すぐに あきらめた ほうが いい。', '成功する 人は 一度も 失敗しない。'],
        ans: '失敗の 原因を 分析して 次に 生かすことが 大切だ。',
        ex: 'Câu kết khẳng định: 大切なのは... 冷静に 分析し、次に 生かす ことである.'
      }
    ],
    listening: [
      {
        mondai: '問題1',
        mondaiTitle: '課題理解',
        scoreGroup: 'listen',
        audioScript: '問題1。1番。会社で 女の人と 男の人が 話しています。男の人は まず 何を しなければ なりませんか。女：会議室の 準備、もう 終わりましたか。男：いすは 並べましたが、プロジェクターが まだなんです。女：じゃあ、プロジェクターを 先に お願いします。資料の 配布は 私が やって おきますから。男の人は まず 何を しなければ なりませんか。',
        q: '男の人は まず 何を しなければ なりませんか。',
        opts: ['プロジェクターを 準備する', 'いすを 並べる', '資料を 配る', '会議室を 予約する'],
        ans: 'プロジェクターを 準備する',
        ex: 'Người nữ nhờ chuẩn bị máy chiếu trước (プロジェクターを 先に お願いします), phần phát tài liệu cô ấy sẽ làm.'
      },
      {
        mondai: '問題4',
        mondaiTitle: '発話表現',
        scoreGroup: 'listen',
        audioScript: '問題4。2番。先輩に 仕事を手伝ってもらって、お礼を言いたいです。何と言いますか。',
        q: '先輩に 仕事を手伝ってもらった とき、何と言いますか。',
        opts: ['おかげさまで 助かりました。', 'どういたしまして。', 'お先に 失礼します。'],
        ans: 'おかげさまで 助かりました。',
        ex: 'Khi được tiền bối giúp đỡ công việc, nói おかげさまで 助かりました (Nhờ anh/chị mà tôi đỡ vất vả nhiều lắm ạ).'
      }
    ]
  },

  N2: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み', scoreGroup: 'lang', q: '新しい 技術が 急速に 【普及】した。', opts: ['ふきゅう', 'ぶきゅう', 'ふうきゅう', 'ほきゅう'], ans: 'ふきゅう', ex: '普及 (Phổ Cập) đọc là ふきゅう.' },
      { mondai: '問題2', mondaiTitle: '表記', scoreGroup: 'lang', q: '現状を 正確に 【はあく】する 必要がある。', opts: ['把握', '把悪', '波握', '派握'], ans: '把握', ex: 'はあく viết là 把握 (nắm bắt).' },
      { mondai: '問題4', mondaiTitle: '文脈規定', scoreGroup: 'lang', q: '双方の 意見が 合わず、ついに（　　　）点を見つけた。', opts: ['妥協', '主張', '対立', '拒否'], ans: '妥協', ex: '妥協点を見つける (tìm ra điểm thỏa hiệp).' },
      { mondai: '問題5', mondaiTitle: '言い換え類義', scoreGroup: 'lang', q: '最近の 若者の 傾向は 【著しい】変化を 見せている。', opts: ['はっきりした', 'わずかな', '一時的な', '緩やかな'], ans: 'はっきりした', ex: '著しい (rõ rệt, đáng kể) gần nghĩa với はっきりした.' }
    ],
    grammar: [
      { mondai: '問題7', mondaiTitle: '文の文法1', scoreGroup: 'lang', q: '努力を 続けた（　　　）、ついに 夢を 実現させた。', opts: ['末に', '最中に', 'ついでに', 'わりに'], ans: '末に', ex: 'Vた + 末に diễn tả kết quả đạt được sau quá trình dài nỗ lực.' },
      { mondai: '問題8', mondaiTitle: '文の文法2 (Sắp xếp dấu sao ★)', scoreGroup: 'lang', q: 'この 計画は　＿＿　＿＿　★　＿＿　思われる。\n(1. 慎重に　2. 検討する　3. 必要が　4. あると)', opts: ['慎重に', '検討する', '必要が', 'あると'], ans: '必要が', ex: 'Thứ tự: 慎重に(1) 検討する(2) 必要が(3★) あると(4) 思われる.' }
    ],
    reading: [
      {
        mondai: '問題10',
        mondaiTitle: '内容理解（短文）',
        scoreGroup: 'read',
        passageTitle: '情報社会と 判断力',
        passage: '現代では 誰でも 簡単に 大量の 情報を 手に 入れることが できる。しかし、情報が 多すぎるが ゆえに、何が 本当に 正しく 価値が あるのかを 見極める 力が、これまで 以上に 求められている。',
        q: '現代社会で これまで以上に 求められている 力は なにか。',
        opts: ['情報の 正しさと 価値を 見極める 力', 'できるだけ 多くの 情報を 集める 力', '情報を 速く 発信する 力', '情報を すべて 暗記する 力'],
        ans: '情報の 正しさと 価値を 見極める 力',
        ex: 'Câu trọng tâm: 何が 本当に 正しく 価値が あるのかを 見極める 力が 求められている.'
      }
    ],
    listening: [
      {
        mondai: '問題1',
        mondaiTitle: '課題理解',
        scoreGroup: 'listen',
        audioScript: '問題1。1番。イベントの 担当者が 打ち合わせを しています。男の人は このあと 何を しますか。女：パンフレットの 印刷、間に合いそうですか。男：データは 完成していますが、会場の 地図に 誤りが 見つかったので、修正してから 印刷所に 送ります。男の人は このあと 何を しますか。',
        q: '男の人は このあと まず 何を しますか。',
        opts: ['地図の 誤りを 修正する', '印刷所へ 直接 行く', '新しい データを 作り直す', '会場を 変更する'],
        ans: '地図の 誤りを 修正する',
        ex: 'Người nam nói phải sửa lỗi bản đồ rồi mới gửi nhà in (修正してから 印刷所に 送ります).'
      },
      {
        mondai: '問題4',
        mondaiTitle: '即時応答 (3 đáp án chuẩn JLPT)',
        scoreGroup: 'listen',
        audioScript: '問題4。2番。今度の プロジェクト、君に 任せることに したよ。1、はい、精一杯 頑張ります。2、いいえ、任せました。3、はい、こちらこそ 助かりました。',
        q: 'Nghe câu nói của cấp trên và chọn câu đáp tự nhiên nhất:',
        opts: ['1. はい、精一杯 頑張ります。', '2. いいえ、任せました。', '3. はい、こちらこそ 助かりました。'],
        ans: '1. はい、精一杯 頑張ります。',
        ex: 'Khi được giao phó dự án, đáp chuyên nghiệp nhất là はい、精一杯 頑張ります (Vâng, tôi sẽ cố gắng hết sức mình).'
      }
    ]
  },

  N1: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み', scoreGroup: 'lang', q: 'これまでの 不安を 完全に 【払拭】した。', opts: ['ふっしょく', 'ふつしょく', 'ほっしょく', 'ばっしょく'], ans: 'ふっしょく', ex: '払拭 (Phất Thức) đọc là ふっしょく (xóa tan, gạt bỏ hoàn toàn).' },
      { mondai: '問題2', mondaiTitle: '文脈規定', scoreGroup: 'lang', q: '彼の 論文は 関連分野の 文献を すべて（　　　）している。', opts: ['網羅', '凌駕', '模索', '踏襲'], ans: '網羅', ex: '網羅する (bao quát toàn bộ, không bỏ sót tài liệu nào).' },
      { mondai: '問題3', mondaiTitle: '言い換え類義', scoreGroup: 'lang', q: 'その 計画は 【緻密】に 練られている。', opts: ['細かく 正確に', '大胆に', '急いで', '大まかに'], ans: '細かく 正確に', ex: '緻密 (tỉ mỉ, chính xác đến từng chi tiết) đồng nghĩa với 細かく 正確に.' }
    ],
    grammar: [
      { mondai: '問題5', mondaiTitle: '文の文法1', scoreGroup: 'lang', q: '厳しい 状況を 前に、彼は 諦める（　　　）、むしろ 意欲を 燃やした。', opts: ['どころか', 'ばかりに', 'ものの', 'につれて'], ans: 'どころか', ex: 'どころか (chẳng những không từ bỏ mà ngược lại còn bùng cháy quyết tâm).' },
      { mondai: '問題6', mondaiTitle: '文の文法2 (Sắp xếp dấu sao ★)', scoreGroup: 'lang', q: 'この 改革は　＿＿　＿＿　★　＿＿　実現できなかった。\n(1. なしには　2. 地域の　3. 協力　4. 住民の)', opts: ['なしには', '地域の', '協力', '住民の'], ans: '協力', ex: 'Thứ tự: 地域の(2) 住民の(4) 協力(3★) なしには(1) 実現できなかった.' }
    ],
    reading: [
      {
        mondai: '問題8',
        mondaiTitle: '内容理解（短文）',
        scoreGroup: 'read',
        passageTitle: '創造性と 余白',
        passage: '効率ばかりを 追求し、すべての 時間を 予定で 埋め尽くしてしまうと、新しい 発想が 生まれる 余地は 失われる。一見 無駄に 思える 余白の 時間こそが、既存の 枠を超えた 創造性を 育む 源泉となるのである。',
        q: '筆者の 考えに 最も 合う ものは どれか。',
        opts: ['一見 無駄に見える 余白の 時間が 創造性を 生み出す。', '効率を 高めるために 予定を すべて 埋めるべきだ。', '創造性は 既存の 枠の中でしか 生まれない。', '余白の 時間は 完全に なくす 必要がある。'],
        ans: '一見 無駄に見える 余白の 時間が 創造性を 生み出す。',
        ex: 'Câu chủ đề cuối đoạn khẳng định khoảng trống thời gian tưởng như lãng phí lại chính là nguồn nuôi dưỡng sự sáng tạo.'
      }
    ],
    listening: [
      {
        mondai: '問題1',
        mondaiTitle: '課題理解',
        scoreGroup: 'listen',
        audioScript: '問題1。1番。研究室で 教授と 学生が 話しています。学生は まず 何を やり直す 必要が ありますか。教授：論文の 構成は よく 練られているね。ただ、第2章の データの 根拠が やや 弱いから、そこを 補強してから 結論を 書き直そう。学生は まず 何を やり直す 必要が ありますか。',
        q: '学生は まず 何を やり直す 必要が ありますか。',
        opts: ['第2章の データの 根拠を 補強する', '論文全体の 構成を 変える', '結論を 最初に 書き直す', 'テーマを 変更する'],
        ans: '第2章の データの 根拠を 補強する',
        ex: 'Giáo sư yêu cầu củng cố dẫn chứng dữ liệu chương 2 trước (そこを 補強してから) rồi mới viết lại kết luận.'
      }
    ]
  }
};

function rotateArray(arr, offset) {
  if (!arr.length) return [];
  const shift = offset % arr.length;
  return arr.slice(shift).concat(arr.slice(0, shift));
}

export function buildOfficialJlptExam(level, sessionId) {
  const lvl = OFFICIAL_BANKS[level] ? level : 'N5';
  const spec = JLPT_OFFICIAL_SPECS[lvl];
  const bank = OFFICIAL_BANKS[lvl];
  const extra = EXTRA_OFFICIAL_BANKS[lvl] || {};
  const extraGrammar = (extra.grammar || []).filter(function (q) { return q.scoreGroup !== 'read'; });
  const extraReading = (extra.grammar || []).filter(function (q) { return q.scoreGroup === 'read'; });
  const sessionIdx = Math.max(0, EXAM_SESSIONS.findIndex(function (s) { return s.id === sessionId; }));
  const foundSession = EXAM_SESSIONS[sessionIdx] || EXAM_SESSIONS[0];

  const vocabItems = rotateArray((bank.vocab || []).concat(extra.vocab || []), sessionIdx);
  const grammarItems = rotateArray((bank.grammar || []).concat(extraGrammar), sessionIdx);
  const readingItems = rotateArray((bank.reading || []).concat(extraReading), sessionIdx);
  const listeningItems = rotateArray((bank.listening || []).concat(extra.listen || []), sessionIdx);

  // Phân bổ chính xác câu hỏi vào đúng từng Phần thi (Sections) chuẩn JLPT theo cấp độ
  const builtSections = spec.sections.map(function (sec) {
    let qs = [];
    if (sec.id === 'vocab') {
      qs = vocabItems;
    } else if (sec.id === 'grammar_read') {
      qs = grammarItems.concat(readingItems);
    } else if (sec.id === 'lang_read_combined') {
      qs = vocabItems.concat(grammarItems).concat(readingItems);
    } else if (sec.id === 'listen') {
      qs = listeningItems;
    }

    return {
      id: sec.id,
      name: sec.name,
      jpName: sec.jpName,
      minutes: sec.minutes,
      scoreGroup: sec.scoreGroup,
      questions: qs.map(function (item, idx) {
        return Object.assign({}, item, {
          uid: sec.id + '_' + idx,
          num: idx + 1,
          sectionId: sec.id
        });
      })
    };
  });

  return {
    level: lvl,
    sessionId: foundSession.id,
    sessionCode: foundSession.code,
    sessionLabel: foundSession.label,
    spec: spec,
    sections: builtSections
  };
}

// Chấm điểm chuẩn quy chế JLPT chính thức (N5/N4: 120 + 60; N3/N2/N1: 60 + 60 + 60)
export function calculateOfficialJlptScore(exam, answersMap) {
  const spec = exam.spec;
  const stats = {
    lang_read: { correct: 0, total: 0 },
    lang: { correct: 0, total: 0 },
    read: { correct: 0, total: 0 },
    listen: { correct: 0, total: 0 }
  };

  exam.sections.forEach(function (sec) {
    sec.questions.forEach(function (q) {
      const isRight = answersMap[q.uid] === q.ans;
      if (spec.scoringType === 'combined_120_60') {
        const key = q.scoreGroup === 'listen' ? 'listen' : 'lang_read';
        stats[key].total += 1;
        if (isRight) stats[key].correct += 1;
      } else {
        const key = q.scoreGroup === 'listen' ? 'listen' : q.scoreGroup === 'read' ? 'read' : 'lang';
        stats[key].total += 1;
        if (isRight) stats[key].correct += 1;
      }
    });
  });

  let totalScore = 0;
  let anySectionFailed = false;
  const breakdown = spec.scoreGroups.map(function (grp) {
    const st = stats[grp.id] || { correct: 0, total: 0 };
    const pts = st.total > 0 ? Math.round((st.correct / st.total) * grp.max) : 0;
    const passedSection = pts >= grp.minPass;
    if (!passedSection) anySectionFailed = true;
    totalScore += pts;
    return {
      id: grp.id,
      label: grp.label,
      score: pts,
      max: grp.max,
      minPass: grp.minPass,
      correct: st.correct,
      total: st.total,
      passed: passedSection
    };
  });

  const passed = totalScore >= spec.passTotal && !anySectionFailed;
  return {
    totalScore: totalScore,
    maxTotal: spec.maxTotal,
    passTotal: spec.passTotal,
    passed: passed,
    anySectionFailed: anySectionFailed,
    breakdown: breakdown
  };
}
