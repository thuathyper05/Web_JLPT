// NGÂN HÀNG CÂU HỎI JLPT CHÍNH THỨC N4 - N3 - N2 - N1 ĐẦY ĐỦ CẤU TRÚC JEES
// Bổ sung đầy đủ các 問題 (文字・語彙, 文法, 読解, 聴解 có hội thoại đa lượt + lời giải tiếng Việt)
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

export const EXTRA_OFFICIAL_BANKS = {
  N4: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '【計画】を たててから りょこうに 行きます。', opts: ['けいかく', 'けいがく', 'きかく', 'けっかく'], ans: 'けいかく', ex: '計画 (Kế Hoạch) đọc là けいかく.' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: 'この へやは 【静か】で べんきょうしやすいです。', opts: ['しずか', 'にぎやか', 'あたたか', 'すずか'], ans: 'しずか', ex: '静か (Tĩnh) đọc là しずか (yên tĩnh).' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: 'まいにち 【運動】を して けんこうに なりました。', opts: ['うんどう', 'うんと', 'おんどう', 'うんとう'], ans: 'うんどう', ex: '運動 (Vận Động) đọc là うんどう.' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '【特別】な 日に 家族で レストランへ 行きました。', opts: ['とくべつ', 'とっべつ', 'どくべつ', 'とくぺつ'], ans: 'とくべつ', ex: '特別 (Đặc Biệt) đọc là とくべつ.' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: 'えきで ともだちに 【あいました】。', opts: ['会いました', '合いました', '見いました', '言いました'], ans: '会いました', ex: 'Gặp gỡ dùng chữ 会う (会いました).' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: 'あしたの 【よてい】を おしえて ください。', opts: ['予定', '予約', '用意', '予習'], ans: '予定', ex: 'よてい (dự định, lịch trình) viết là 予定.' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: 'この もんだいの 【こたえ】が わかりません。', opts: ['答え', '問い', '考え', '教え'], ans: '答え', ex: 'こたえ (câu trả lời) viết là 答え.' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'かぜを ひいたので、きょうは うちで（　　　）やすみます。', opts: ['ゆっくり', 'はっきり', 'すっかり', 'びっくり'], ans: 'ゆっくり', ex: 'ゆっくり やすむ nghĩa là nghỉ ngơi thong thả.' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'でんしゃが おくれて、かいぎに（　　　）しまいました。', opts: ['まにあいませんでした', 'おくれて', 'わすれて', 'おちて'], ans: 'おくれて', ex: 'かいぎに おくれて しまう (bị trễ cuộc họp).' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'にほんの せいかつに もう（　　　）か。', opts: ['なれました', 'きめました', 'つづけました', 'しらべました'], ans: 'なれました', ex: 'N に なれる là quen với N.' },
      { mondai: '問題4', mondaiTitle: '言い換え類義 (Từ gần nghĩa nhất)', scoreGroup: 'lang', q: 'しけんの 【じゅんび】は もう おわりましたか。', opts: ['ようい', 'よやく', 'あんない', 'しょうかい'], ans: 'ようい', ex: 'じゅんび (chuẩn bị) gần nghĩa nhất với ようい (用意).' },
      { mondai: '問題4', mondaiTitle: '言い換え類義 (Từ gần nghĩa nhất)', scoreGroup: 'lang', q: 'あしたは 【たぶん】あめが ふるでしょう。', opts: ['きっと', 'ぜったい', 'おおよそ', 'おそらく'], ans: 'おそらく', ex: 'たぶん (có lẽ) gần nghĩa với おそらく.' },
      { mondai: '問題5', mondaiTitle: '用法 (Cách dùng từ đúng)', scoreGroup: 'lang', q: 'Chọn câu dùng đúng từ 【きびしい】:', opts: ['この せんせいは とても きびしいです。', 'きょうは てんきが きびしいです。', 'この りんごは あまくて きびしいです。', 'へやが せまくて きびしいです。'], ans: 'この せんせいは とても きびしいです。', ex: 'きびしい (nghiêm khắc) dùng tự nhiên nhất khi nói về giáo viên.' }
    ],
    grammar: [
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'にほんごが すこし 話せる（　　　）なりました。', opts: ['ように', 'ことに', 'ために', 'そうに'], ans: 'ように', ex: 'V(khả năng) + ようになる: trở nên có thể làm gì.' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'あめが ふり（　　　）ですから、かさを もって 行きましょう。', opts: ['そう', 'よう', 'らしい', 'みたい'], ans: 'そう', ex: 'Vます(bỏ ます) + そうです: trông có vẻ sắp mưa.' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'でんきを つけた（　　　）ねて しまいました。', opts: ['まま', 'ところ', 'ばかり', 'はず'], ans: 'まま', ex: 'Vた + まま: giữ nguyên trạng thái (để đèn sáng mà ngủ).' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'たなかさんは もう うちへ かえった（　　　）です。', opts: ['はず', 'つもり', 'よう', 'こと'], ans: 'はず', ex: 'Vた + はずです: chắc chắn là đã (suy đoán có căn cứ).' },
      { mondai: '問題2', mondaiTitle: '文の文法2 (Sắp xếp dấu sao ★)', scoreGroup: 'lang', q: 'あしたは　＿＿　＿＿　★　＿＿　ねます。\n(1. ので　2. はやく　3. ある　4. しけんが)', opts: ['ので', 'はやく', 'ある', 'しけんが'], ans: 'ので', ex: 'Thứ tự: しけんが(4) ある(3) ので(1★) はやく(2) ねます.' },
      { mondai: '問題2', mondaiTitle: '文の文法2 (Sắp xếp dấu sao ★)', scoreGroup: 'lang', q: 'わたしは　＿＿　＿＿　★　＿＿　つもりです。\n(1. へ　2. だいがく　3. いく　4. にほんの)', opts: ['へ', 'だいがく', 'いく', 'にほんの'], ans: 'へ', ex: 'Thứ tự: にほんの(4) だいがく(2) へ(1★) いく(3) つもりです.' },
      {
        mondai: '問題3',
        mondaiTitle: '文章の文法 (Ngữ pháp đoạn văn)',
        scoreGroup: 'lang',
        passageTitle: 'アルバイトの けいけん',
        passage: 'わたしは 先月から コンビニで アルバイトを はじめました。さいしょは 仕事の おぼえかたが わからなくて たいへんでしたが、てんちょうが やさしく おしえて くれた [ ★ ]、いまは 楽しく はたらいています。',
        q: 'Chọn ngữ pháp đúng điền vào vị trí [ ★ ]:',
        opts: ['おかげで', 'せいで', 'のに', 'ながら'],
        ans: 'おかげで',
        ex: 'おかげで diễn tả kết quả tốt đẹp nhờ có ai đó giúp đỡ.'
      },
      {
        mondai: '問題4',
        mondaiTitle: '内容理解・短文 (Đọc hiểu đoạn ngắn)',
        scoreGroup: 'read',
        passageTitle: 'としょかんの おしらせ',
        passage: 'らいしゅうの 月曜日から 水曜日まで、本だなを あたらしく するため、としょかんは やすみになります。本を かえす 人は、入り口の よこに ある 白い はこに 入れて ください。',
        q: '月曜日に 本を かえしたい 人は どう しますか。',
        opts: ['入り口の よこの 白い はこに 入れる', '木曜日まで まって から 行く', 'としょかんの なかで かえす', 'でんわで れんらくする'],
        ans: '入り口の よこの 白い はこに 入れる',
        ex: 'Thông báo ghi rõ người muốn trả sách hãy bỏ vào hộp trắng bên cạnh lối vào.'
      },
      {
        mondai: '問題5',
        mondaiTitle: '情報検索 (Tìm kiếm thông tin)',
        scoreGroup: 'read',
        passageTitle: 'にほんご きょうしつ スケジュール',
        passage: '・Aクラス（初級）：火・木 18:30〜20:00（月 3,000円）\n・Bクラス（中級）：水・金 19:00〜20:30（月 3,500円）\n・Cクラス（会話）：土 10:00〜12:00（月 2,500円）\n※学生は 毎月 500円 やすくなります。',
        q: '学生の リンさんは 土曜日の 会話クラスに 入りたいです。毎月 いくら はらいますか。',
        opts: ['2,000円', '2,500円', '3,000円', '1,500円'],
        ans: '2,000円',
        ex: 'Lớp C (hội thoại Thứ 7) học phí 2,500 yên, sinh viên được giảm 500 yên còn 2,000 yên.'
      }
    ],
    listen: [
      { mondai: '問題1', mondaiTitle: '課題理解 (Nghe hiểu nhiệm vụ)', scoreGroup: 'listen', audioScript: '女：すみません、あしたの テストは 何時からですか。男：九時半からですよ。でも、九時十五分までに 教室に 来てください。女：わかりました。九時十五分ですね。', q: '女の 人は あした 何時までに 教室に 行きますか。', opts: ['九時十五分', '九時半', '九時', '十時'], ans: '九時十五分', ex: 'Người nam dặn có mặt trước 9h15 (九時十五分までに).' },
      { mondai: '問題2', mondaiTitle: 'ポイント理解 (Nghe hiểu điểm chính)', scoreGroup: 'listen', audioScript: '男：やまださん、夏休みは どこかへ 行きましたか。女：ええ、海へ 行く よていでしたが、台風が 来たので、うちで 映画を 見たり 本を 読んだり しました。', q: '女の 人は 夏休みに 何を しましたか。', opts: ['うちで 映画を見たり 本を読んだりした', '海へ 行った', '山へ のぼった', 'アルバイトを した'], ans: 'うちで 映画を見たり 本を読んだりした', ex: 'Vì có bão nên dự định đi biển hủy, ở nhà xem phim và đọc sách.' },
      { mondai: '問題3', mondaiTitle: '発話表現 (Diễn đạt ngôn ngữ)', scoreGroup: 'listen', audioScript: 'レストランで 料理を 注文したいです。店の 人に 何と 言いますか。', q: '店の 人に 何と 言いますか。', opts: ['すみません、注文 お願いします。', 'ごちそうさまでした。', 'おじゃまします。', 'ただいま。'], ans: 'すみません、注文 お願いします。', ex: 'Khi gọi món ở nhà hàng nói すみません、注文お願いします.' },
      { mondai: '問題4', mondaiTitle: '即時応答 (Phản xạ nhanh)', scoreGroup: 'listen', audioScript: '女：あ、かさ、わすれちゃった。どうしよう。', q: '男の 人は 何と 答えますか。', opts: ['いっしょに 入って いく？', 'きのう 買いましたよ。', 'いい 天気ですね。', 'お先に 失礼します。'], ans: 'いっしょに 入って いく？', ex: 'Bạn quên ô nên câu đáp tự nhiên là mời đi chung ô (いっしょに入って行く？).' },
      { mondai: '問題4', mondaiTitle: '即時応答 (Phản xạ nhanh)', scoreGroup: 'listen', audioScript: '男：この にもつ、おもそうですね。持ちましょうか。', q: '女の 人は 何と 答えますか。', opts: ['ありがとうございます。助かります。', 'いいえ、おもくないでした。', 'どういたしまして。', 'こちらこそ。'], ans: 'ありがとうございます。助かります。', ex: 'Khi người khác đề nghị xách đồ hộ, cảm ơn bằng ありがとうございます。助かります。' }
    ]
  },

  N3: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: 'この 地域は 自然が 【豊か】で 住みやすい。', opts: ['ゆたか', 'しずか', 'さわやか', 'あたたか'], ans: 'ゆたか', ex: '豊か (Phong) đọc là ゆたか (phong phú, trù phú).' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '会議の 【資料】を 全員に 配って ください。', opts: ['しりょう', 'じりょう', 'しりょ', 'ちりょう'], ans: 'しりょう', ex: '資料 (Tư Liệu) đọc là しりょう.' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '【実際】に 行って みないと わからない ことも 多い。', opts: ['じっさい', 'じつさい', 'じっせい', 'ちっさい'], ans: 'じっさい', ex: '実際 (Thực Tế) đọc là じっさい.' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: '新しい ルールを みんなに 【せつめい】した。', opts: ['説明', '設明', '説名', '証明'], ans: '説明', ex: 'せつめい (giải thích) viết là 説明.' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: '努力の 【けっか】、目標を 達成できた。', opts: ['結果', '結課', '決果', '欠果'], ans: '結果', ex: 'けっか (kết quả) viết là 結果.' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: 'この 町は 交通が（　　　）なので、通勤に とても 助かる。', opts: ['便利', '複雑', '真剣', '適当'], ans: '便利', ex: 'Giao thông thuận tiện (便利) giúp ích cho việc đi làm.' },
      { mondai: '問題3', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: '約束の 時間に（　　　）ように、早めに 家を 出た。', opts: ['間に合う', '遅れる', '忘れる', '外れる'], ans: '間に合う', ex: 'Ra khỏi nhà sớm để kịp giờ hẹn: 時間に間に合うように.' },
      { mondai: '問題4', mondaiTitle: '言い換え類義 (Từ gần nghĩa nhất)', scoreGroup: 'lang', q: 'この 計画には 【欠点】が いくつか ある。', opts: ['よくない ところ', 'いい ところ', 'おもしろい ところ', 'あたらしい ところ'], ans: 'よくない ところ', ex: '欠点 (khuyết điểm) đồng nghĩa với よくない ところ.' },
      { mondai: '問題5', mondaiTitle: '用法 (Cách dùng từ đúng)', scoreGroup: 'lang', q: 'Chọn câu dùng đúng từ 【せっかく】:', opts: ['せっかく 作ったのに、だれも 食べて くれなかった。', 'せっかく 雨が 降ったので、うれしかった。', '毎日 せっかく ごはんを 食べます。', 'この りんごは せっかく おいしいです。'], ans: 'せっかく 作ったのに、だれも 食べて くれなかった。', ex: 'せっかく đi với のに diễn tả sự tiếc nuối sau khi đã cất công làm gì.' }
    ],
    grammar: [
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: '日本に いる（　　　）、一度は 富士山に 登って みたい。', opts: ['うちに', 'たびに', 'おかげで', 'せいで'], ans: 'うちに', ex: 'うちに: tranh thủ trong lúc trạng thái hiện tại chưa thay đổi.' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'この 本は 読めば 読む（　　　）おもしろく なる。', opts: ['ほど', 'だけ', 'ばかり', 'くらい'], ans: 'ほど', ex: 'Vば Vるほど: càng... càng...' },
      { mondai: '問題1', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: '田中さんは 忙しい（　　　）、いつも 笑顔で 親切だ。', opts: ['にもかかわらず', 'おかげで', 'ついでに', 'わりに'], ans: 'にもかかわらず', ex: 'にもかかわらず: mặc dù bận rộn nhưng vẫn luôn thân thiện.' },
      { mondai: '問題2', mondaiTitle: '文の文法2 (Sắp xếp dấu sao ★)', scoreGroup: 'lang', q: 'この 店は　＿＿　＿＿　★　＿＿　人気が ある。\n(1. うえに　2. 安い　3. おいしい　4. ので)', opts: ['うえに', '安い', 'おいしい', 'ので'], ans: 'おいしい', ex: 'Thứ tự: 安い(2) うえに(1) おいしい(3★) ので(4) 人気がある.' },
      {
        mondai: '問題3',
        mondaiTitle: '文章の文法 (Ngữ pháp đoạn văn)',
        scoreGroup: 'lang',
        passageTitle: '早起きの 習慣',
        passage: '以前、私は 毎朝 ぎりぎりまで 寝ていた。しかし、先月から 一時間 早く 起きる ように した。最初は 眠かったが、慣れて くると 朝の 静かな 時間に 読書が できる [ ★ ]、一日の 気分が とても よく なった。',
        q: 'Chọn liên kết đúng điền vào [ ★ ]:',
        opts: ['ようになって', 'ことにして', 'ばかりで', 'はずなので'],
        ans: 'ようになって',
        ex: 'Vるようになって diễn tả sự thay đổi tích cực: đã có thể đọc sách vào buổi sáng.'
      },
      {
        mondai: '問題4',
        mondaiTitle: '内容理解・短文 (Đọc hiểu đoạn ngắn)',
        scoreGroup: 'read',
        passageTitle: '買い物の 工夫',
        passage: 'スーパーへ 行く 前に、冷蔵庫の 中を 確認して メモを 書く ように している。そうすれば、必要な ものだけを 買えるし、同じ ものを 二回 買って しまう 失敗も 防げる。',
        q: '筆者が メモを 書く 理由は 何ですか。',
        opts: ['無駄な 買い物や 重複を 防ぐため', '料理の 時間を 短く するため', 'スーパーの 場所を 覚えるため', '安い 店を 探すため'],
        ans: '無駄な 買い物や 重複を 防ぐため',
        ex: 'Tác giả viết ghi chú để chỉ mua thứ cần thiết và tránh mua trùng 2 lần.'
      },
      {
        mondai: '問題5',
        mondaiTitle: '内容理解・中文 (Đọc hiểu đoạn trung bình)',
        scoreGroup: 'read',
        passageTitle: '睡眠と 記憶力',
        passage: '試験の 前日に 徹夜して 勉強する 学生が 多いが、脳科学の 研究に よると、覚えた 知識は 眠っている 間に 整理される という。そのため、夜遅くまで 起きている より、しっかり 睡眠を とった ほうが 結果的に 点数が 上がりやすい。',
        q: 'この 文章の 内容と 合っている ものは どれですか。',
        opts: ['十分な 睡眠を とる ほうが 記憶が 定着しやすい', '試験の 前日は 徹夜した ほうが 点数が 上がる', '睡眠は 記憶力とは 関係が ない', '朝より 夜遅く 勉強する ほうが よい'],
        ans: '十分な 睡眠を とる ほうが 記憶が 定着しやすい',
        ex: 'Bài viết khẳng định kiến thức được sắp xếp khi ngủ nên ngủ đủ giấc giúp điểm cao hơn.'
      }
    ],
    listen: [
      { mondai: '問題1', mondaiTitle: '課題理解 (Nghe hiểu nhiệm vụ)', scoreGroup: 'listen', audioScript: '男：佐藤さん、来週の プレゼンの 資料、もう できましたか。女：グラフは 終わりましたが、最後の まとめの ページが まだなんです。男：じゃあ、そこだけ 今日中に 送って ください。印刷は 僕が やって おきますから。', q: '女の 人は これから 何を しなければ なりませんか。', opts: ['まとめの ページを 作って 送る', '資料を 全員分 印刷する', 'グラフを 作り直す', '会議室を 予約する'], ans: 'まとめの ページを 作って 送る', ex: 'Người nam nhận phần in ấn, chỉ yêu cầu nữ hoàn thành và gửi trang tóm tắt trong hôm nay.' },
      { mondai: '問題2', mondaiTitle: 'ポイント理解 (Nghe hiểu điểm chính)', scoreGroup: 'listen', audioScript: '女：最近、ジョギングを 始めたんだ。男：へえ、ダイエットの ため？女：最初は そう 思ったんだけど、走ると 仕事の ストレスが すっきり 消えるから 続いてるんだ。', q: '女の 人が ジョギングを 続けている 一番の 理由は 何ですか。', opts: ['仕事の ストレスが 解消されるから', '体重を 減らしたいから', '友達に 誘われたから', '大会に 出たいから'], ans: '仕事の ストレスが 解消されるから', ex: 'Ban đầu định giảm cân nhưng lý do tiếp tục là chạy bộ giúp giải tỏa căng thẳng công việc.' },
      { mondai: '問題3', mondaiTitle: '概要理解 (Nghe hiểu khái quát)', scoreGroup: 'listen', audioScript: '店長：最近、レジでの 待ち時間が 長い という 声が 増えています。特に 昼休みは お客様が 集中しますから、十二時から 一時の 間は スタッフを 一人 増やして 対応しましょう。', q: '店長は 何について 話していますか。', opts: ['昼休みの レジ混雑への 対策', '新しい 商品の 紹介', '店の 営業時間の 変更', 'アルバイトの 給料について'], ans: '昼休みの レジ混雑への 対策', ex: 'Cửa hàng trưởng bàn giải pháp tăng thêm nhân viên giờ trưa để giảm thời gian chờ thanh toán.' },
      { mondai: '問題5', mondaiTitle: '即時応答 (Phản xạ nhanh)', scoreGroup: 'listen', audioScript: '男：あ、もう こんな 時間だ。そろそろ 失礼しないと。', q: '女の 人は 何と 答えますか。', opts: ['きょうは 来て くれて ありがとう。気をつけてね。', 'おじゃましました。', 'まだ 始まって いませんよ。', 'お元気で。'], ans: 'きょうは 来て くれて ありがとう。気をつけてね。', ex: 'Khi khách xin phép về, chủ nhà cảm ơn và chúc về cẩn thận.' }
    ]
  },

  N2: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '双方の 意見を 調整し、ようやく 【妥協】点に 達した。', opts: ['だきょう', 'たきょう', 'だぎょう', 'たいきょう'], ans: 'だきょう', ex: '妥協 (Thỏa Hiệp) đọc là だきょう.' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '環境問題に 対する 市民の 意識が 【次第】に 高まっている。', opts: ['しだい', 'じだい', 'つぎだい', 'したい'], ans: 'しだい', ex: '次第に (dần dần) đọc là しだいに.' },
      { mondai: '問題2', mondaiTitle: '表記 (Cách viết chữ Hán)', scoreGroup: 'lang', q: '新製品の 販売を 来月へ 【えんき】する ことに なった。', opts: ['延期', '遠期', '延記', '園期'], ans: '延期', ex: 'えんき (hoãn lại) viết là 延期.' },
      { mondai: '問題3', mondaiTitle: '語形成 (Cấu tạo từ)', scoreGroup: 'lang', q: 'この 地域では 高齢（　　　）が 急速に 進んでいる。', opts: ['化', '性', '的', '風'], ans: '化', ex: '高齢化 (già hóa dân số) dùng hậu tố 化.' },
      { mondai: '問題4', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: '限られた 予算を（　　　）活用して、最大の効果を 目指す。', opts: ['有効に', '急速に', '偶然に', '極端に'], ans: '有効に', ex: '有効に活用する (tận dụng một cách hiệu quả).' },
      { mondai: '問題5', mondaiTitle: '言い換え類義 (Từ gần nghĩa nhất)', scoreGroup: 'lang', q: '会議では さまざまな 角度から 【検討】が 行われた。', opts: ['詳しく 調べること', 'すぐに 決めること', '反対すること', '発表すること'], ans: '詳しく 調べること', ex: '検討 (kiểm thảo, xem xét kỹ lưỡng) đồng nghĩa với 詳しく調べること.' },
      { mondai: '問題6', mondaiTitle: '用法 (Cách dùng từ đúng)', scoreGroup: 'lang', q: 'Chọn câu dùng đúng từ 【把握】:', opts: ['現場の 状況を 正確に 把握する 必要が ある。', '友達の 手を 強く 把握した。', '新しい カバンを 把握して 家を 出た。', 'おいしい 料理を 把握した。'], ans: '現場の 状況を 正確に 把握する 必要が ある。', ex: '把握 (nắm bắt tình hình/thông tin), không dùng cho hành động cầm nắm vật lý.' }
    ],
    grammar: [
      { mondai: '問題7', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: '天候の 悪化（　　　）、本日の 屋外イベントは 中止と なります。', opts: ['に伴い', 'に限り', 'に対して', 'にとって'], ans: 'に伴い', ex: 'N に伴い (cùng với sự biến đổi của N): do thời tiết xấu đi nên sự kiện bị hủy.' },
      { mondai: '問題7', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'いくら 忙しくても、健康を 無視する（　　　）。', opts: ['わけには いかない', 'に ちがいない', 'ことか', 'ものがある'], ans: 'わけには いかない', ex: 'Vるわけにはいかない: không thể nào làm chuyện (vô trách nhiệm/trái đạo lý) đó.' },
      { mondai: '問題7', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: '彼は 経験が 浅い（　　　）、とても 落ち着いた 判断を する。', opts: ['わりに', 'うえに', 'ばかりに', 'だけに'], ans: 'わりに', ex: 'わりに: tuy kinh nghiệm còn ít nhưng xét tương quan lại phán đoán rất điềm tĩnh.' },
      { mondai: '問題8', mondaiTitle: '文の文法2 (Sắp xếp dấu sao ★)', scoreGroup: 'lang', q: 'この 作品は　＿＿　＿＿　★　＿＿　愛されている。\n(1. だけでなく　2. 子供　3. 大人からも　4. 広く)', opts: ['だけでなく', '子供', '大人からも', '広く'], ans: '大人からも', ex: 'Thứ tự: 子供(2) だけでなく(1) 大人からも(3★) 広く(4) 愛されている.' },
      {
        mondai: '問題10',
        mondaiTitle: '内容理解・短文 (Đọc hiểu đoạn ngắn)',
        scoreGroup: 'read',
        passageTitle: 'AIと 働き方の 変化',
        passage: '人工知能の 普及により、定型的な 事務作業は 大幅に 自動化されつつ ある。しかし、人の 感情に 寄り添う 対話や、ゼロから 新しい 価値を 生み出す 創造的な 仕事においては、今後も 人間ならではの 役割が 不可欠である。',
        q: '筆者の 主張として 最も 適切な ものは どれですか。',
        opts: ['自動化が 進んでも、共感力や 創造力など 人間固有の 価値は 重要であり 続ける', 'すべての 仕事が AIに 置き換わる べきだ', '定型作業は 人間が 続ける ほうが 効率的だ', 'AIの 導入は 職場に 悪影響しか 与えない'],
        ans: '自動化が 進んでも、共感力や 創造力など 人間固有の 価値は 重要であり 続ける',
        ex: 'Tác giả nhấn mạnh vai trò không thể thiếu của con người trong sự đồng cảm và sáng tạo.'
      },
      {
        mondai: '問題11',
        mondaiTitle: '内容理解・中文 (Đọc hiểu đoạn trung bình)',
        scoreGroup: 'read',
        passageTitle: '地域コミュニティの 再生',
        passage: '都市部では 近所付き合いが 希薄に なりがちだが、近年、空き家を 改装した 共有スペースが 注目を集めている。そこでは 高齢者から 子育て世代まで 気軽に 集まり、日常の 相談や 災害時の 助け合いへと つながっている。',
        q: '共有スペースの 役割として 本文で 述べられている ことは 何ですか。',
        opts: ['多世代の 交流を 生み、日常や 災害時の 支え合いに つながる', '都市部の 地価を 下げる 効果が ある', '観光客を 呼び込む ためだけに 作られた', '高齢者の 仕事探しを 専門に 支援する'],
        ans: '多世代の 交流を 生み、日常や 災害時の 支え合いに つながる',
        ex: 'Không gian chung kết nối nhiều thế hệ, giúp trao đổi hằng ngày và hỗ trợ khi thiên tai.'
      }
    ],
    listen: [
      { mondai: '問題1', mondaiTitle: '課題理解 (Nghe hiểu nhiệm vụ)', scoreGroup: 'listen', audioScript: '男：部長、来月の 展示会の パンフレット、デザイン案が 二つ 上がって きました。女：ありがとう。A案は 写真が 大きくて 目立つわね。ただ、問い合わせ先の 文字が 小さすぎるから、そこだけ 大きく 修正して 印刷に 回して くれる？', q: '男の 人は このあと まず 何を しますか。', opts: ['A案の 問い合わせ先の 文字を 大きく 修正する', 'B案を そのまま 印刷する', '写真を 別の ものに 差し替える', '展示会の 日程を 変更する'], ans: 'A案の 問い合わせ先の 文字を 大きく 修正する', ex: 'Trưởng phòng chọn phương án A và yêu cầu phóng to chữ thông tin liên hệ trước khi in.' },
      { mondai: '問題2', mondaiTitle: 'ポイント理解 (Nghe hiểu điểm chính)', scoreGroup: 'listen', audioScript: '女：新しい ノートパソコン、軽くて 持ち運びやすそうだね。男：うん、前の 機種は 画面は 大きかったんだけど、バッテリーが 半日しか もたなくて 困ってたんだ。これは 一日中 使えるのが 決め手だったよ。', q: '男の 人が 新しい パソコンを 選んだ 一番の 決め手は 何ですか。', opts: ['バッテリーが 一日中 もつこと', '画面が 大きいこと', '価格が 安かったこと', 'デザインが おしゃれなこと'], ans: 'バッテリーが 一日中 もつこと', ex: 'Yếu tố quyết định (決め手) là pin dùng được cả ngày.' },
      { mondai: '問題4', mondaiTitle: '即時応答 (Phản xạ nhanh)', scoreGroup: 'listen', audioScript: '女：せっかく 企画書を 作ったのに、予算の 都合で 見送りに なっちゃったよ。', q: '男の 人は 何と 答えますか。', opts: ['それは 残念だったね。でも 次回に 活かせるよ。', 'よかったですね、おめでとうございます。', 'すぐ 予算を 振り込みます。', 'もう 提出しなくて いいんですか。'], ans: 'それは 残念だったね。でも 次回に 活かせるよ。', ex: 'Chia sẻ sự tiếc nuối và động viên đồng nghiệp cho lần sau.' }
    ]
  },

  N1: {
    vocab: [
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '両国の 関係改善に 向けて 【緊密】な 連携が 求められている。', opts: ['きんみつ', 'けんみつ', 'かんみつ', 'きんびつ'], ans: 'きんみつ', ex: '緊密 (Khẩn Mật - chặt chẽ, mật thiết) đọc là きんみつ.' },
      { mondai: '問題1', mondaiTitle: '漢字読み (Cách đọc chữ Hán)', scoreGroup: 'lang', q: '長年 続いて きた 慣習を 一朝一夕に 【覆す】のは 容易ではない。', opts: ['くつがえす', 'おおす', 'ひっくりかえす', 'うらがえす'], ans: 'くつがえす', ex: '覆す (lật ngược, đảo ngược) đọc là くつがえす.' },
      { mondai: '問題2', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: '事実関係を 十分に 検証せず、（　　　）な 結論を 下しては ならない。', opts: ['安易', '綿密', '堅実', '謙虚'], ans: '安易', ex: '安易な結論 (kết luận vội vàng, hời hợt).' },
      { mondai: '問題2', mondaiTitle: '文脈規定 (Điền từ vào ngữ cảnh)', scoreGroup: 'lang', q: '彼の 論文は 従来の 学説に 対する 鋭い（　　　）を 含んでいる。', opts: ['示唆', '猶予', '妥当', '執着'], ans: '示唆', ex: '鋭い示唆 (gợi ý, hàm ý sắc bén).' },
      { mondai: '問題3', mondaiTitle: '言い換え類義 (Từ gần nghĩa nhất)', scoreGroup: 'lang', q: '新制度の 導入に 伴う 混乱は 【収束】しつつ ある。', opts: ['落ち着きつつ ある', '広がりつつ ある', '始まりつつ ある', '深刻化しつつ ある'], ans: '落ち着きつつ ある', ex: '収束する (lắng dịu, chấm dứt hỗn loạn) gần nghĩa với 落ち着く.' },
      { mondai: '問題4', mondaiTitle: '用法 (Cách dùng từ đúng)', scoreGroup: 'lang', q: 'Chọn câu dùng đúng từ 【網羅】:', opts: ['この 辞典は 現代の 専門用語を ほぼ すべて 網羅している。', '休日は 公園で ゆっくり 網羅して 過ごした。', '大切な 書類を かばんの 奥に 網羅した。', '二人の 意見が 完全に 網羅した。'], ans: 'この 辞典は 現代の 専門用語を ほぼ すべて 網羅している。', ex: '網羅 (bao quát toàn bộ, không bỏ sót).' }
    ],
    grammar: [
      { mondai: '問題5', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'この プロジェクトの 成否は、メンバー 一人ひとりの 責任感（　　　）と 言っても 過言ではない。', opts: ['にかかっている', 'にたえない', 'をおいてほかにない', 'をよそに'], ans: 'にかかっている', ex: 'N にかかっている: phụ thuộc vào N.' },
      { mondai: '問題5', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: '周囲の 反対（　　　）、彼は 自らの 信念を 貫き通した。', opts: ['をよそに', 'に即して', 'を皮切りに', 'に引き換え'], ans: 'をよそに', ex: 'N をよそに: bất chấp, phớt lờ sự phản đối xung quanh.' },
      { mondai: '問題5', mondaiTitle: '文の文法1 (Ngữ pháp câu)', scoreGroup: 'lang', q: 'プロと して 報酬を 受け取る（　　　）、妥協のない 仕事を したい。', opts: ['からには', 'ものの', 'ばかりに', 'とあって'], ans: 'からには', ex: 'からには: một khi đã nhận thù lao chuyên nghiệp thì phải làm việc không thỏa hiệp.' },
      { mondai: '問題6', mondaiTitle: '文の文法2 (Sắp xếp dấu sao ★)', scoreGroup: 'lang', q: '現代社会において　＿＿　＿＿　★　＿＿　不可欠である。\n(1. 見極める　2. 膨大な　3. 情報の中から　4. 力が)', opts: ['見極める', '膨大な', '情報の中から', '力が'], ans: '見極める', ex: 'Thứ tự: 膨大な(2) 情報の中から(3) 見極める(1★) 力が(4) 不可欠である.' },
      {
        mondai: '問題8',
        mondaiTitle: '内容理解・短文 (Đọc hiểu đoạn ngắn)',
        scoreGroup: 'read',
        passageTitle: '言葉の 変化と 伝統',
        passage: '言葉の 乱れを 嘆く 声は いつの 時代にも 存在する。しかし、歴史を 振り返れば、現在 正しいと される 表現の 多くも、かつては 誤用や 俗語と みなされていた ものだ。言葉とは 固定された 標本ではなく、時代とともに 呼吸し 変化し続ける 生き物なのである。',
        q: '筆者の 言葉に 対する 捉え方として 最も 適切な ものは どれですか。',
        opts: ['時代と ともに 自然に 変化し続ける 柔軟な ものとして 肯定的に 捉えている', '伝統的な 表現は 絶対に 変えては ならないと 主張している', '現代の 若者言葉は すべて 禁止すべきだと 考えている', '誤用は 歴史上 一度も 定着した ことがないと 述べている'],
        ans: '時代と ともに 自然に 変化し続ける 柔軟な ものとして 肯定的に 捉えている',
        ex: 'Tác giả ví ngôn ngữ như sinh vật sống luôn hít thở và biến đổi cùng thời đại.'
      },
      {
        mondai: '問題9',
        mondaiTitle: '内容理解・中文 (Đọc hiểu đoạn trung bình)',
        scoreGroup: 'read',
        passageTitle: '「余白」の 価値',
        passage: '効率性を 極限まで 追求する 現代では、予定表の 空白すら 無駄と 捉えられがちだ。だが、画期的な 発想は 往々にして、忙殺されている 最中ではなく、意識を 緩めた 「余白」の 時間から 生まれる。あえて 何もしない 時間を 確保する ことは、決して 怠慢ではなく、創造的な 思考を 支える 投資なのである。',
        q: '筆者が 述べる 「余白」の 意義とは 何ですか。',
        opts: ['新しい 発想や 創造的思考を 生み出すための 重要な 投資である', '仕事の 効率を 下げる 原因なので 減らすべきである', '予定管理が 苦手な 人の 言い訳に すぎない', '肉体的な 疲労だけを 回復させる ための ものである'],
        ans: '新しい 発想や 創造的思考を 生み出すための 重要な 投資である',
        ex: 'Khoảng trống giúp thả lỏng tâm trí, là khoản đầu tư thiết yếu cho tư duy sáng tạo.'
      }
    ],
    listen: [
      { mondai: '問題1', mondaiTitle: '課題理解 (Nghe hiểu nhiệm vụ)', scoreGroup: 'listen', audioScript: '女：課長、新規事業の 提案書、役員会議に 提出する 前に ご確認 いただけますか。男：ああ、一通り 目を 通したよ。市場分析は 説得力が あるね。ただ、初期費用の 回収見込みが やや 楽観的だから、リスクを 織り込んだ 試算表を 添付して 出し直して くれるかな。', q: '女の 人は 提案書を 提出する 前に 何を しますか。', opts: ['リスクを 考慮した 収支試算表を 作成して 添付する', '市場分析の 章を すべて 書き直す', '役員会議の 日程を 延期する', 'そのままの 内容で 提出する'], ans: 'リスクを 考慮した 収支試算表を 作成して 添付する', ex: 'Trưởng phòng đánh giá phân tích thị trường tốt nhưng yêu cầu đính kèm bảng dự toán có tính đến rủi ro.' },
      { mondai: '問題3', mondaiTitle: '概要理解 (Nghe hiểu khái quát)', scoreGroup: 'listen', audioScript: '専門家：近年、企業の 評価基準は 短期的な 利益だけでなく、環境配慮や 従業員の 働きやすさ といった 持続可能性へと 大きく シフトしています。目先の コスト削減に 走る 企業より、長期的な 信頼を 築く 経営こそが 結果的に 市場から 支持される 時代です。', q: '専門家が 最も 伝えたい ことは 何ですか。', opts: ['持続可能性と 長期的信頼を 重視する 経営が 評価される 時代に なっている', '短期的な コスト削減こそが 企業存続の 唯一の 鍵である', '環境対策は 企業の 利益を 常に 損なう', '従業員の 満足度は 市場評価とは 無関係である'], ans: '持続可能性と 長期的信頼を 重視する 経営が 評価される 時代に なっている', ex: 'Chuyên gia nhấn mạnh xu hướng chuyển dịch sang phát triển bền vững và niềm tin dài hạn.' },
      { mondai: '問題4', mondaiTitle: '即時応答 (Phản xạ nhanh)', scoreGroup: 'listen', audioScript: '男：今回の 交渉、先方の 条件が 厳しくて 難航しそうですね。', q: '女の 人は 何と 答えますか。', opts: ['粘り強く 代替案を 提示して いきましょう。', 'もう 契約が 完了したんですね。', '条件が ゆるくて 助かりました。', '交渉は 始めなくて いいですよ。'], ans: '粘り強く 代替案を 提示して いきましょう。', ex: 'Đáp lại kiên định và chuyên nghiệp: hãy kiên trì đề xuất phương án thay thế.' }
    ]
  }
};
