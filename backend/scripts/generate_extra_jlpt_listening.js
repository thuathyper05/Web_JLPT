// Bổ sung thêm bài tập nghe chuẩn JLPT (Mondai 1, 2, 4) cho N5, N4 và N3 để mỗi bài có nhiều bài nghe phong phú hơn
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../../frontend/src/data/listeningTracks.js');
const data = require(filePath).listeningTracksByLevel;

const EXTRA_TRACKS = [
  // N5 - Thêm bài luyện tập chuẩn Mondai 1 & 2 cho Bài 1 đến 10
  {
    l: 1, lv: 'N5', m: 'mondai2', topic: 'Bài 01 - Phần 4: Xác nhận tuổi và nghề nghiệp',
    sit: 'Hai đồng nghiệp mới trò chuyện tại tiệc chào mừng nhân viên mới.',
    lines: [
      ['Tanaka', 'A', 'ワンさんは何歳ですか。', 'わんさんはなんさいですか。', 'Anh Wang bao nhiêu tuổi rồi?'],
      ['Wang', 'B', '二十四歳です。田中さんは？', 'にじゅうよんさいです。たなかさんは？', 'Tôi 24 tuổi. Còn anh Tanaka?'],
      ['Tanaka', 'A', '私は二十八歳です。ワンさんは医者ですか。', 'わたしはにじゅうはっさいです。わんさんはいしゃですか。', 'Tôi 28 tuổi. Anh Wang là bác sĩ à?'],
      ['Wang', 'B', 'いいえ、エンジニアです。病院ではなく、コンピューターの会社で働いています。', 'いいえ、えんじにあです。びょういんではなく、こんぴゅーたーのかいしゃではたらいています。', 'Không, tôi là kỹ sư. Tôi làm ở công ty máy tính chứ không phải bệnh viện.']
    ],
    q: 'Anh Wang bao nhiêu tuổi và làm nghề gì?',
    o: ['24 tuổi, làm kỹ sư công ty máy tính', '28 tuổi, làm bác sĩ ở bệnh viện', '24 tuổi, làm bác sĩ ở bệnh viện', '28 tuổi, làm kỹ sư công ty máy tính'],
    ex: 'Anh Wang nói 「二十四歳です」 và đính chính 「エンジニアです」.',
    kw: '二十四歳 và エンジニア',
    tip: 'Chú ý phủ định 「いいえ」 để loại nghề bác sĩ do người A đoán nhầm.'
  },
  {
    l: 2, lv: 'N5', m: 'mondai2', topic: 'Bài 02 - Phần 4: Mua quà lưu niệm ở cửa hàng',
    sit: 'Khách du lịch hỏi mua đồ lưu niệm trong cửa hàng ở Asakusa.',
    lines: [
      ['Khách', 'A', 'すみません、それは何ですか。', 'すみません、それはなんですか。', 'Xin lỗi, cái đó là gì vậy?'],
      ['Nhân viên', 'B', 'これは日本のお茶です。お土産に人気がありますよ。', 'これはにほんのおちゃです。おみやげににんきがありますよ。', 'Đây là trà Nhật. Rất được ưa chuộng làm quà đấy ạ.'],
      ['Khách', 'A', 'そうですか。じゃ、これを二つください。', 'そうですか。じゃ、これをふたつください。', 'Vậy à. Thế cho tôi 2 hộp này nhé.']
    ],
    q: 'Khách hàng quyết định mua món gì và bao nhiêu hộp?',
    o: ['2 hộp trà Nhật Bản', '1 hộp bánh ngọt Nhật Bản', '2 bộ tách trà gốm sứ', '3 gói trà xanh'],
    ex: 'Nhân viên giới thiệu 「日本のお茶」 và khách đặt 「これを二つください」.',
    kw: '日本のお茶 và 二つ',
    tip: 'Bắt số lượng đếm đồ vật 「一つ、二つ、三つ」 ở câu chốt cuối.'
  },
  {
    l: 3, lv: 'N5', m: 'mondai2', topic: 'Bài 03 - Phần 4: Mua áo sơ mi và chọn tầng',
    sit: 'Khách hỏi nhân viên quầy bán áo sơ mi và giày trong trung tâm thương mại.',
    lines: [
      ['Khách', 'A', 'すみません、靴売り場は何階ですか。', 'すみません、くつうりばはなんがいですか。', 'Xin lỗi, quầy giày ở tầng mấy ạ?'],
      ['Nhân viên', 'B', '靴は三階です。かばんは二階でございます。', 'くつはさんがいです。かばんはにかいでございます。', 'Giày ở tầng 3. Túi xách ở tầng 2 ạ.'],
      ['Khách', 'A', 'わかりました。先に靴を見てから、二階へ行きます。', 'わかりました。さきにくつをみてから、にかいへいきます。', 'Tôi hiểu rồi. Tôi xem giày trước rồi mới xuống tầng 2.']
    ],
    q: 'Khách hàng sẽ đi đến tầng mấy trước tiên?',
    o: ['Tầng 3 để xem giày', 'Tầng 2 để xem túi xách', 'Tầng 1 quầy mỹ phẩm', 'Tầng hầm khu ẩm thực'],
    ex: 'Khách nói 「先に靴を見てから」(xem giày trước) mà giày ở tầng 3.',
    kw: '先に靴 và 三階',
    tip: 'Từ khóa 「先に」(trước tiên) quyết định thứ tự hành động trong Mondai 1 & 2.'
  },
  {
    l: 4, lv: 'N5', m: 'mondai1', topic: 'Bài 04 - Phần 4: Lịch hẹn khám nha khoa',
    sit: 'Nhân viên phòng khám xác nhận lịch hẹn với bệnh nhân qua điện thoại.',
    lines: [
      ['Bệnh nhân', 'A', '明日の午後三時に予約したいんですが。', 'あしたのごごさんじによやくしたいんですが。', 'Tôi muốn đặt lịch vào 3 giờ chiều mai.'],
      ['Lễ tân', 'B', '申し訳ありません。三時はいっぱいです。四時か五時はいかがですか。', 'もうしわけありません。さんじはいっぱいです。よじかごじはいかがですか。', 'Xin lỗi, 3 giờ đã kín lịch. 4 giờ hoặc 5 giờ có được không ạ?'],
      ['Bệnh nhân', 'A', '五時は用事がありますから、四時でお願いします。', 'ごじはようじがありますから、よじでおねがいします。', '5 giờ tôi có việc bận nên cho tôi đặt lúc 4 giờ nhé.']
    ],
    q: 'Bệnh nhân cuối cùng đặt lịch khám lúc mấy giờ?',
    o: ['4 giờ chiều mai', '3 giờ chiều mai', '5 giờ chiều mai', '4 giờ sáng mai'],
    ex: '3 giờ kín lịch, 5 giờ bận, bệnh nhân chốt 「四時でお願いします」.',
    kw: '四時でお願いします',
    tip: 'Trong đề JLPT giờ đầu tiên nêu ra hầu như luôn bị từ chối — hãy nghe câu chốt cuối.'
  },
  {
    l: 5, lv: 'N5', m: 'mondai2', topic: 'Bài 05 - Phần 4: Lịch công tác tháng sau',
    sit: 'Đồng nghiệp hỏi kế hoạch đi công tác của trưởng phòng.',
    lines: [
      ['Nhân viên', 'A', '部長、いつ北海道へ行きますか。', 'ぶちょう、いつほっかいどうへいきますか。', 'Trưởng phòng khi nào đi Hokkaido vậy ạ?'],
      ['Trưởng phòng', 'B', '来月の十日に行きます。飛行機で行きますよ。', 'らいげつのとおかにいきます。ひこうきでいきますよ。', 'Tôi đi vào ngày 10 tháng sau. Đi bằng máy bay.'],
      ['Nhân viên', 'A', 'いつ帰りますか。', 'いつかえますか。', 'Khi nào ngài về ạ?'],
      ['Trưởng phòng', 'B', '十四日に帰ります。', 'じゅうよっかにかえります。', 'Ngày 14 tôi về.']
    ],
    q: 'Trưởng phòng đi Hokkaido ngày nào và về ngày nào?',
    o: ['Đi ngày 10, về ngày 14 tháng sau', 'Đi ngày 4, về ngày 10 tháng sau', 'Đi ngày 10, về ngày 24 tháng sau', 'Đi ngày 14, về ngày 20 tháng sau'],
    ex: 'Đi 「十日 (とおか - ngày 10)」 và về 「十四日 (じゅうよっか - ngày 14)」.',
    kw: '十日 và 十四日',
    tip: 'Ghi nhớ cách đọc ngày đặc biệt từ mùng 1 đến 10 và 14, 20, 24.'
  },
  {
    l: 6, lv: 'N5', m: 'mondai2', topic: 'Bài 06 - Phần 4: Đi siêu thị mua nguyên liệu',
    sit: 'Hai vợ chồng gọi điện dặn mua đồ trên đường đi làm về.',
    lines: [
      ['Vợ', 'A', '帰りにスーパーで牛乳と卵を買ってきてくれませんか。', 'かえりにすーぱーでぎゅうにゅうとたまごをかってきてくれませんか。', 'Trên đường về anh ghé siêu thị mua giúp em sữa và trứng nhé.'],
      ['Chồng', 'B', 'わかった。パンも買う？', 'わかった。ぱんもかう？', 'Anh biết rồi. Có mua bánh mì không?'],
      ['Vợ', 'A', 'パンはさっき買いましたから、大丈夫です。あ、リンゴも三つお願いします。', 'ぱんはさっきかいましたから、だいじょうぶです。あ、りんごもみっつおねがいします。', 'Bánh mì em vừa mua rồi nên không cần đâu. À, mua thêm 3 quả táo nữa nhé.']
    ],
    q: 'Người chồng cần mua những món gì ở siêu thị?',
    o: ['Sữa, trứng và 3 quả táo', 'Sữa, trứng và bánh mì', 'Chỉ mua bánh mì và 3 quả táo', 'Sữa, bánh mì và 3 quả táo'],
    ex: 'Bánh mì đã mua rồi (「さっき買いました」), cần mua sữa, trứng và 3 quả táo.',
    kw: '牛乳、卵、リンゴ三つ',
    tip: 'Loại ngay món đi kèm cụm 「大丈夫です / もう買いました」.'
  },
  {
    l: 7, lv: 'N5', m: 'mondai2', topic: 'Bài 07 - Phần 4: Ai đã dạy tiếng Nhật',
    sit: 'Hai học viên trò chuyện về người dạy tiếng Nhật.',
    lines: [
      ['Nam', 'A', 'リンさんの日本語、上手ですね。誰に習いましたか。', 'りんさんのにほんご、じょうずですね。だれにならいましたか。', 'Tiếng Nhật của Linh giỏi thật đấy. Bạn học từ ai thế?'],
      ['Nữ', 'B', '大学の日本人の友達に習いました。毎日一緒に話しましたよ。', 'だいがくのにほんじんのともだちにならいました。まいにちいっしょにはなしましたよ。', 'Mình học từ người bạn Nhật ở đại học. Ngày nào cũng nói chuyện cùng nhau.']
    ],
    q: 'Bạn Linh đã học tiếng Nhật từ ai?',
    o: ['Người bạn Nhật ở trường đại học', 'Giáo viên trung tâm tiếng Nhật', 'Đồng nghiệp ở công ty', 'Tự học qua sách và video'],
    ex: 'Linh nói 「大学の日本人の友達に習いました」.',
    kw: '友達に習いました',
    tip: 'Trợ từ 「に」 đi với 「習います」 chỉ người dạy mình.'
  },
  {
    l: 8, lv: 'N5', m: 'mondai2', topic: 'Bài 08 - Phần 4: Chọn căn hộ để thuê',
    sit: 'Sinh viên xem phòng trọ với nhân viên bất động sản.',
    lines: [
      ['Nhân viên', 'A', 'この部屋は駅から近くて、とても便利ですよ。', 'このへやはえきからちかくて、とてもべんりですよ。', 'Phòng này gần ga nên rất tiện lợi ạ.'],
      ['Sinh viên', 'B', 'うーん、でも、ちょっと狭いですね。もう少し広くて静かな部屋はありますか。', 'うーん、でも、ちょっとせまいですね。もうすこしひろくてしずかなへやはありますか。', 'Ừm, nhưng hơi chật nhỉ. Có phòng nào rộng hơn chút và yên tĩnh không ạ?'],
      ['Nhân viên', 'A', 'じゃ、駅から十分ぐらい歩きますが、あちらの部屋はどうですか。', 'じゃ、えきからじゅっぷんぐらいあるきますが、あちらのへやはどうですか。', 'Vậy đi bộ từ ga khoảng 10 phút nhưng phòng bên kia thì sao ạ?']
    ],
    q: 'Bạn sinh viên muốn tìm căn phòng như thế nào?',
    o: ['Rộng rãi hơn và yên tĩnh', 'Gần ga nhất có thể dù hơi chật', 'Giá rẻ nhất gần trung tâm thương mại', 'Có sẵn toàn bộ đồ nội thất mới'],
    ex: 'Sinh viên nêu yêu cầu 「広くて静かな部屋」(phòng rộng và yên tĩnh).',
    kw: '広くて静かな部屋',
    tip: 'Chú ý hai tính từ nối nhau qua thể て (広くて静か).'
  },
  // N4 - Thêm bài luyện tập chuẩn Mondai 1 & 2 cho các bài trọng điểm
  {
    l: 26, lv: 'N4', m: 'mondai2', topic: 'Bài 26 - Phần 4: Hỏi đường đến bưu điện',
    sit: 'Khách hỏi người dân địa phương cách đi tới bưu điện gần nhất.',
    lines: [
      ['Khách', 'A', 'すみません、この近くに郵便局はありますか。', 'すみません、このちかくにゆうびんきょくはありますか。', 'Xin lỗi, gần đây có bưu điện không ạ?'],
      ['Người dân', 'B', 'ええ、この道をまっすぐ行って、二つ目の信号を右に曲がると、左側にありますよ。', 'ええ、このみちをまっすぐいって、ふたつめのしんごうをみぎにまがると、ひだりがわにありますよ。', 'Có đấy, đi thẳng đường này, đến đèn đỏ thứ 2 rẽ phải thì nằm ở phía bên trái.']
    ],
    q: 'Bưu điện nằm ở đâu theo hướng dẫn?',
    o: ['Rẽ phải ở đèn đỏ thứ 2, nằm bên trái đường', 'Rẽ trái ở đèn đỏ thứ 2, nằm bên phải đường', 'Rẽ phải ở đèn đỏ đầu tiên, nằm bên trái', 'Đi thẳng qua 3 đèn đỏ nằm ngay bên phải'],
    ex: 'Hướng dẫn rõ: 「二つ目の信号を右に曲がると、左側」.',
    kw: '二つ目の信号、右、左側',
    tip: 'Khi nghe chỉ đường, ghi nhanh nháp: 2 - phải - trái.'
  },
  {
    l: 27, lv: 'N4', m: 'mondai1', topic: 'Bài 27 - Phần 4: Đặt vé xem hòa nhạc',
    sit: 'Hai người bạn bàn mua vé buổi hòa nhạc cuối tháng.',
    lines: [
      ['Nữ', 'A', 'コンサートのチケット、もう予約した？', 'こんさーとのちけっと、もうよやくした？', 'Cậu đặt vé hòa nhạc chưa?'],
      ['Nam', 'B', '電話したんだけど、土曜日の席はもう取れなかったんだ。日曜日の午後ならまだあるって。', 'でんわしたんだけど、どようびのせきはもうとれなかったんだ。にちようびのごごならまだあるって。', 'Tớ gọi rồi nhưng ghế thứ 7 hết sạch. Chiều chủ nhật thì vẫn còn đấy.'],
      ['Nữ', 'A', '日曜日の午後なら行けるよ！すぐ予約して。', 'にちようびのごごならいけるよ！すぐよやくして。', 'Chiều chủ nhật tớ đi được! Đặt ngay đi nhé.']
    ],
    q: 'Hai người sẽ đặt vé đi xem hòa nhạc vào lúc nào?',
    o: ['Chiều Chủ nhật', 'Chiều Thứ bảy', 'Tối Thứ bảy', 'Sáng Chủ nhật'],
    ex: 'Thứ 7 không đặt được (「取れなかった」), cả hai chốt 「日曜日の午後」.',
    kw: '日曜日の午後',
    tip: 'Chú ý thể khả năng phủ định 「取れなかった」 để loại phương án Thứ 7.'
  },
  {
    l: 33, lv: 'N4', m: 'mondai1', topic: 'Bài 33 - Phần 4: Thông báo đổi phòng học',
    sit: 'Giáo viên đọc thông báo cuối buổi học cho cả lớp.',
    lines: [
      ['Giáo viên', 'A', '皆さん、来週の火曜日の授業についてお知らせします。', 'みなさん、らいしゅうのかようびのじゅぎょうについておしらせします。', 'Cả lớp, cô thông báo về buổi học thứ ba tuần tới.'],
      ['Giáo viên', 'A', 'いつもの三百一号室は工事がありますから、二百五号室で勉強します。時間は変わりません。', 'いつものさんびゃくいちごうしつはこうじがありますから、にひゃくごごうしつでべんきょうします。じかんはかわりません。', 'Phòng 301 như thường lệ có sửa chữa nên chúng ta học ở phòng 205. Giờ học không đổi.']
    ],
    q: 'Thứ ba tuần tới lớp học ở phòng nào và giờ học có đổi không?',
    o: ['Phòng 205, giờ học giữ nguyên', 'Phòng 301, đổi sang buổi chiều', 'Phòng 205, bắt đầu muộn hơn 1 tiếng', 'Nghỉ học vì phòng đang sửa chữa'],
    ex: 'Đổi sang 「二百五号室」(205) và 「時間は変わりません」(giờ không đổi).',
    kw: '二百五号室 và 時間は変わりません',
    tip: 'Bắt số phòng mới và cụm phủ định thay đổi 「変わりません」.'
  },
  {
    l: 35, lv: 'N4', m: 'mondai2', topic: 'Bài 35 - Phần 4: Điều kiện đổi trả hàng',
    sit: 'Nhân viên cửa hàng giải thích chính sách đổi cỡ áo cho khách.',
    lines: [
      ['Khách', 'A', 'すみません、サイズが合わなかったら、交換できますか。', 'すみません、さいずがあわなかったら、こうかんできますか。', 'Xin lỗi, nếu mặc không vừa cỡ thì có đổi được không?'],
      ['Nhân viên', 'B', 'はい、一週間以内で、レシートがあれば交換できますよ。ただ、値札は切らないでくださいね。', 'はい、いっしゅうかんいないで、れしーとがあればこうかんできますよ。ただ、ねふだはきらないでくださいね。', 'Dạ được, trong vòng 1 tuần và còn hóa đơn là đổi được. Chỉ cần đừng cắt mác giá nhé.']
    ],
    q: 'Điều kiện để được đổi cỡ áo là gì?',
    o: ['Trong 1 tuần, còn hóa đơn và chưa cắt mác giá', 'Trong 1 tháng, không cần hóa đơn', 'Chỉ cần mang áo đến trong ngày hôm nay', 'Chỉ đổi được màu sắc, không đổi được cỡ'],
    ex: 'Đủ 3 điều kiện: 「一週間以内」, 「レシートがあれば」, và 「値札は切らないで」.',
    kw: '一週間以内、レシート、値札',
    tip: 'Chú ý điều kiện thêm sau từ 「ただ」(chỉ là / lưu ý).'
  },
  // N3 - Bổ sung bài nghe chuẩn JLPT N3 (Mondai 1, 2, 4) cho các bài đầu
  {
    l: 1, lv: 'N3', m: 'mondai1', topic: 'Bài 01 - Phần 2: Mondai 1 - Phân công tổ chức sự kiện',
    sit: 'Hai nhân viên chuẩn bị cho hội thảo khách hàng vào chiều nay.',
    lines: [
      ['Trưởng nhóm', 'A', '午後のセミナーの準備、どこまで終わった？', 'ごごのせみなーのじゅんび、どこまでおわった？', 'Chuẩn bị hội thảo chiều nay xong đến đâu rồi?'],
      ['Nhân viên', 'B', '資料の印刷と椅子の並べ替えは終わりました。あとはマイクのテストと受付の案内板だけです。', 'しりょうのいんさつといすのならべかえはおわりました。あとはまいくのてすととうけつけのあんないばんだけです。', 'In tài liệu và xếp ghế xong rồi ạ. Chỉ còn thử micro và đặt bảng hướng dẫn lễ tân thôi.'],
      ['Trưởng nhóm', 'A', 'わかった。マイクは僕がやっておくから、案内板をお願いできる？', 'わかった。まいくはぼくがやっておくから、あんないばんをおねがいできる？', 'Anh hiểu rồi. Micro để anh làm cho, em lo bảng hướng dẫn nhé?'],
      ['Nhân viên', 'B', 'はい、すぐ設置してきます。', 'はい、すぐせっちしてきます。', 'Vâng, em đi đặt ngay đây ạ.']
    ],
    q: 'Người nhân viên sẽ làm việc gì tiếp theo?',
    o: ['Đặt bảng hướng dẫn ở quầy lễ tân', 'Kiểm tra âm thanh micro', 'In thêm tài liệu hội thảo', 'Xếp lại bàn ghế trong hội trường'],
    ex: 'Trưởng nhóm nhận thử micro và giao 「案内板をお願い」(nhờ làm bảng hướng dẫn).',
    kw: '案内板をお願い',
    tip: 'Trong N3 Mondai 1, luôn phân biệt rõ việc ĐÃ XONG, việc NGƯỜI KIA LÀM và việc MÌNH LÀM.'
  },
  {
    l: 2, lv: 'N3', m: 'mondai2', topic: 'Bài 02 - Phần 2: Mondai 2 - Lý do chuyển nhà',
    sit: 'Hai người bạn lâu ngày gặp lại nói chuyện về việc chuyển nhà.',
    lines: [
      ['Nữ', 'A', '先月引っ越したんだって？前のマンション、駅から近くて良かったのに。', 'せんげつひっこしたんだって？まえのまんしょん、えきからちかくてよかったのに。', 'Nghe nói tháng trước cậu chuyển nhà à? Căn hộ cũ gần ga thích thế mà.'],
      ['Nam', 'B', 'うん、便利だったんだけど、大通りに面していて夜もうるさかったんだ。在宅勤務が増えて、集中できなくてね。', 'うん、べんりだったんだけど、おおどおりにめんしていてよるもうるさかったんだ。ざいたくきんむがふえて、しゅうちゅうできなくてね。', 'Ừ, tiện thật nhưng sát đường lớn nên tối cũng ồn lắm. Giờ làm việc tại nhà nhiều hơn nên không tập trung nổi.']
    ],
    q: 'Lý do chính khiến người nam chuyển nhà là gì?',
    o: ['Vì nhà cũ quá ồn, khó tập trung làm việc tại nhà', 'Vì tiền thuê nhà cũ tăng quá cao', 'Vì nhà cũ quá xa ga tàu điện', 'Vì muốn sống gần nhà bố mẹ hơn'],
    ex: 'Người nam nói rõ 「うるさかった」「在宅勤務が増えて集中できなくて」.',
    kw: 'うるさかった và 集中できなくて',
    tip: 'Trong N3 Mondai 2, câu trả lời thường nằm ngay sau từ nối tương phản 「〜んだけど」.'
  },
  {
    l: 3, lv: 'N3', m: 'mondai4', topic: 'Bài 03 - Phần 2: Mondai 4 - Phản xạ kính ngữ công sở',
    sit: 'Đồng nghiệp nhắc bạn về tập hồ sơ bạn sắp mang sang phòng họp.',
    lines: [
      ['Đồng nghiệp', 'A', 'あ、その荷物重そうですね。お持ちしましょうか。', 'あ、そのにもつおもそうですね。おもちしましょうか。', 'À, đồ đó trông nặng quá. Để tôi mang giúp bạn nhé?']
    ],
    q: 'Hãy chọn câu đáp lại lịch sự và tự nhiên nhất:',
    o: ['すみません、助かります。お願いします。', 'はい、重かったですよ。', 'いいえ、持ってあげます。', 'どういたしまして。'],
    ex: 'Khi người khác đề nghị giúp đỡ 「お持ちしましょうか」, đáp cảm kích 「すみません、助かります」(Xin lỗi làm phiền, may quá).',
    kw: 'お持ちしましょうか và 助かります',
    tip: 'Cụm 「助かります」(thật may quá / giúp tôi nhiều quá) xuất hiện rất thường xuyên trong JLPT N3.'
  }
];

const LETTERS = ['A', 'B', 'C', 'D'];
const existing = new Set();
['N5', 'N4', 'N3'].forEach(function (lv) {
  if (Array.isArray(data[lv])) {
    data[lv].forEach(function (t) { existing.add(t.topic); });
  }
});

let nextId = 5000;
let added = 0;

EXTRA_TRACKS.forEach(function (d, idx) {
  if (existing.has(d.topic)) return;
  const arranged = d.o.slice();
  for (let i = 0; i < (idx + 2) % 4; i++) {
    arranged.push(arranged.shift());
  }
  const correctText = d.o[0];
  const opts = arranged.map(function (txt, oi) {
    return { id: LETTERS[oi], text: txt };
  });
  const ans = opts.find(function (o) { return o.text === correctText; }).id;

  const partLabel =
    d.m === 'mondai1'
      ? 'Mondai 1 - Hiểu nhiệm vụ'
      : d.m === 'mondai2'
      ? 'Mondai 2 - Điểm mấu chốt'
      : 'Mondai 4 - Phản xạ nhanh';

  data[d.lv].push({
    id: nextId++,
    lesson: d.l,
    partName: partLabel,
    mondaiType: d.m,
    topic: d.topic,
    situation: d.sit,
    audioText: d.lines.map(function (ln) { return ln[2]; }).join(''),
    dialogue: d.lines.map(function (ln) {
      return { speaker: ln[0], role: ln[1], kanji: ln[2], kana: ln[3], vi: ln[4] };
    }),
    question: d.q,
    options: opts,
    correctAnswer: ans,
    explanation: d.ex + ' Đáp án đúng là ' + ans + '.',
    keyword: d.kw,
    tip: d.tip,
    level: d.lv
  });
  added++;
});

['N5', 'N4', 'N3'].forEach(function (lv) {
  data[lv].sort(function (a, b) {
    if (a.lesson !== b.lesson) return a.lesson - b.lesson;
    return a.id - b.id;
  });
});

const out = '// Hệ thống dữ liệu Luyện Nghe Choukai Đa Cấp Độ (N5 - N1)\n' +
  '// Bám sát giáo trình chuẩn Minna no Nihongo I và II, Soumatome, Shinkanzen Master và đề thi JLPT thật\n' +
  '// ZERO ARROWS RULE: Không dùng ký tự mũi tên\n\n' +
  'export const listeningTracksByLevel = ' + JSON.stringify(data, null, 2) + ';\n';

fs.writeFileSync(filePath, out, 'utf8');
console.log('Added extra JLPT tracks:', added, 'N5:', data.N5.length, 'N4:', data.N4.length, 'N3:', data.N3.length);
