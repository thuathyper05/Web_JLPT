import { JLPT_OFFICIAL_SPECS } from './jlptPastExams.js';
import REAL_N5_QUESTIONS from './realN5Questions.json' with { type: 'json' };
import REAL_N5_LISTENING from './realN5Listening.json' with { type: 'json' };

// Kho 6 bộ đề thi thật JLPT N5 các năm (2012 - 2024) dạng Đề giấy ảo HYPER kèm file nghe thật MP3/M4A và bảng đáp án chính thức
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

function makePageUrls(examId, pageNums) {
  return pageNums.map(function (n) {
    return '/jlpt-exams/n5/' + examId + '/p' + String(n).padStart(2, '0') + '.webp';
  });
}

function buildSectionQuestions(sectionKey, groups) {
  const list = [];
  let globalNum = 0;
  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g];
    for (let i = 0; i < grp.answers.length; i++) {
      globalNum += 1;
      const ansNum = grp.answers[i];
      list.push({
        uid: sectionKey + '_m' + grp.mondai + '_q' + (i + 1),
        mondai: '問題 ' + grp.mondai,
        mondaiTitle: grp.title || '',
        displayNum: grp.resetPerMondai ? (i + 1) : globalNum,
        opts: ['1', '2', '3', '4'],
        ans: String(ansNum),
        scoreGroup: sectionKey === 'listening' ? 'listen' : 'lang_read'
      });
    }
  }
  return list;
}

export const REAL_N5_EXAMS = [
  {
    id: 'n5-2024-07',
    code: 'T7/2024',
    year: '2024',
    label: 'Đề thi thật JLPT N5 Tháng 07/2024',
    audioUrl: '/jlpt-exams/n5/n5-2024-07.mp3',
    sections: [
      {
        id: 'vocab',
        name: 'Kiến thức ngôn ngữ (Chữ viết - Từ vựng)',
        jpName: '言語知識（文字・語彙）',
        minutes: 20,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2024-07', [1, 2, 3]),
        questions: buildSectionQuestions('vocab', [
          { mondai: 1, title: 'Cách đọc chữ Hán', answers: [3, 4, 2, 3, 4, 1, 2] },
          { mondai: 2, title: 'Chuyển Hiragana sang Kanji / Katakana', answers: [3, 4, 1, 2, 4] },
          { mondai: 3, title: 'Điền từ phù hợp ngữ cảnh', answers: [2, 4, 2, 3, 1, 1] },
          { mondai: 4, title: 'Câu đồng nghĩa', answers: [3, 1, 4] }
        ])
      },
      {
        id: 'grammar_reading',
        name: 'Ngữ pháp & Đọc hiểu',
        jpName: '言語知識（文法）・読解',
        minutes: 40,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2024-07', [4, 5, 6, 7, 8, 9, 10, 11, 12, 13]),
        questions: buildSectionQuestions('grammar', [
          { mondai: 1, title: 'Chọn ngữ pháp đúng', answers: [4, 3, 2, 2, 2, 3, 1, 1, 4] },
          { mondai: 2, title: 'Sắp xếp câu (dấu sao ★)', answers: [1, 1, 2, 3] },
          { mondai: 3, title: 'Ngữ pháp trong đoạn văn', answers: [3, 2, 4, 1] },
          { mondai: 4, title: 'Đọc hiểu đoạn ngắn', answers: [1, 3] },
          { mondai: 5, title: 'Đọc hiểu đoạn trung bình & tìm thông tin', answers: [4, 1] }
        ])
      },
      {
        id: 'listening',
        name: 'Nghe hiểu (Choukai)',
        jpName: '聴解',
        minutes: 30,
        scoreGroup: 'listening',
        audioUrl: '/jlpt-exams/n5/n5-2024-07.mp3',
        pages: makePageUrls('n5-2024-07', [14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25]),
        questions: buildSectionQuestions('listening', [
          { mondai: 1, title: 'Nghe hiểu chủ đề (có tranh)', resetPerMondai: true, answers: [2, 1, 2, 2, 3, 3, 4] },
          { mondai: 2, title: 'Nghe hiểu điểm chính (có tranh)', resetPerMondai: true, answers: [1, 4, 4, 3, 2, 4] },
          { mondai: 3, title: 'Diễn đạt ngôn ngữ theo tranh', resetPerMondai: true, answers: [1, 1, 2, 3, 1] },
          { mondai: 4, title: 'Phản xạ đối đáp nhanh', resetPerMondai: true, answers: [2, 3, 3, 2, 1, 3] }
        ])
      }
    ]
  },
  {
    id: 'n5-2021-12',
    code: 'T12/2021',
    year: '2021',
    label: 'Đề thi thật JLPT N5 Tháng 12/2021',
    audioUrl: '/jlpt-exams/n5/n5-2021-12.mp3',
    sections: [
      {
        id: 'vocab',
        name: 'Kiến thức ngôn ngữ (Chữ viết - Từ vựng)',
        jpName: '言語知識（文字・語彙）',
        minutes: 20,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2021-12', [1, 2, 3]),
        questions: buildSectionQuestions('vocab', [
          { mondai: 1, title: 'Cách đọc chữ Hán', answers: [1, 4, 3, 2, 3, 1, 2] },
          { mondai: 2, title: 'Chuyển Hiragana sang Kanji / Katakana', answers: [3, 1, 4, 2, 3] },
          { mondai: 3, title: 'Điền từ phù hợp ngữ cảnh', answers: [2, 4, 1, 3, 1, 4] },
          { mondai: 4, title: 'Câu đồng nghĩa', answers: [2, 3, 4] }
        ])
      },
      {
        id: 'grammar_reading',
        name: 'Ngữ pháp & Đọc hiểu',
        jpName: '言語知識（文法）・読解',
        minutes: 40,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2021-12', [3, 4, 5, 6, 7, 8]),
        questions: buildSectionQuestions('grammar', [
          { mondai: 1, title: 'Chọn ngữ pháp đúng', answers: [2, 4, 2, 2, 1, 3, 3, 2, 4] },
          { mondai: 2, title: 'Sắp xếp câu (dấu sao ★)', answers: [4, 3, 3, 1] },
          { mondai: 3, title: 'Ngữ pháp trong đoạn văn', answers: [4, 3, 1, 1] },
          { mondai: 4, title: 'Đọc hiểu đoạn ngắn', answers: [2, 2] },
          { mondai: 5, title: 'Đọc hiểu đoạn trung bình', answers: [4, 3] },
          { mondai: 6, title: 'Tìm kiếm thông tin', answers: [1] }
        ])
      },
      {
        id: 'listening',
        name: 'Nghe hiểu (Choukai)',
        jpName: '聴解',
        minutes: 30,
        scoreGroup: 'listening',
        audioUrl: '/jlpt-exams/n5/n5-2021-12.mp3',
        pages: makePageUrls('n5-2021-12', [9, 10, 11, 12, 13, 14, 15, 16, 17]),
        questions: buildSectionQuestions('listening', [
          { mondai: 1, title: 'Nghe hiểu chủ đề (có tranh)', resetPerMondai: true, answers: [3, 4, 1, 4, 1, 2, 1] },
          { mondai: 2, title: 'Nghe hiểu điểm chính (có tranh)', resetPerMondai: true, answers: [2, 4, 4, 1, 3, 4] },
          { mondai: 3, title: 'Diễn đạt ngôn ngữ theo tranh', resetPerMondai: true, answers: [1, 2, 2, 3, 2] },
          { mondai: 4, title: 'Phản xạ đối đáp nhanh', resetPerMondai: true, answers: [3, 2, 2, 3, 1, 3] }
        ])
      }
    ]
  },
  {
    id: 'n5-2018-07',
    code: 'T7/2018',
    year: '2018',
    label: 'Đề thi thật JLPT N5 Tháng 07/2018',
    audioUrl: '/jlpt-exams/n5/n5-2018-07.m4a',
    sections: [
      {
        id: 'vocab',
        name: 'Kiến thức ngôn ngữ (Chữ viết - Từ vựng)',
        jpName: '言語知識（文字・語彙）',
        minutes: 25,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2018-07', [3, 4, 5]),
        questions: buildSectionQuestions('vocab', [
          { mondai: 1, title: 'Cách đọc chữ Hán', answers: [2, 3, 2, 3, 1, 3, 4, 1, 4, 2, 1, 4] },
          { mondai: 2, title: 'Chuyển Hiragana sang Kanji / Katakana', answers: [2, 1, 4, 1, 3, 4, 3, 2] },
          { mondai: 3, title: 'Điền từ phù hợp ngữ cảnh', answers: [4, 3, 2, 4, 1, 1, 2, 1, 2, 4] },
          { mondai: 4, title: 'Câu đồng nghĩa', answers: [3, 1, 4, 2, 2] }
        ])
      },
      {
        id: 'grammar_reading',
        name: 'Ngữ pháp & Đọc hiểu',
        jpName: '言語知識（文法）・読解',
        minutes: 50,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2018-07', [5, 6, 7, 8, 9, 10]),
        questions: buildSectionQuestions('grammar', [
          { mondai: 1, title: 'Chọn ngữ pháp đúng', answers: [3, 1, 4, 3, 2, 1, 2, 3, 1, 4, 3, 2, 1, 4, 2, 1] },
          { mondai: 2, title: 'Sắp xếp câu (dấu sao ★)', answers: [2, 1, 2, 4, 3] },
          { mondai: 3, title: 'Ngữ pháp trong đoạn văn', answers: [2, 3, 3, 1, 4] },
          { mondai: 4, title: 'Đọc hiểu đoạn ngắn', answers: [3, 4, 1] },
          { mondai: 5, title: 'Đọc hiểu đoạn trung bình', answers: [3, 2] },
          { mondai: 6, title: 'Tìm kiếm thông tin', answers: [4] }
        ])
      },
      {
        id: 'listening',
        name: 'Nghe hiểu (Choukai)',
        jpName: '聴解',
        minutes: 30,
        scoreGroup: 'listening',
        audioUrl: '/jlpt-exams/n5/n5-2018-07.m4a',
        pages: makePageUrls('n5-2018-07', [11, 12, 13, 14]),
        questions: buildSectionQuestions('listening', [
          { mondai: 1, title: 'Nghe hiểu chủ đề (có tranh)', resetPerMondai: true, answers: [3, 1, 4, 2, 1, 4, 3] },
          { mondai: 2, title: 'Nghe hiểu điểm chính (có tranh)', resetPerMondai: true, answers: [4, 1, 3, 1, 2, 2] },
          { mondai: 3, title: 'Diễn đạt ngôn ngữ theo tranh', resetPerMondai: true, answers: [3, 3, 1, 2, 2] },
          { mondai: 4, title: 'Phản xạ đối đáp nhanh', resetPerMondai: true, answers: [1, 3, 3, 2, 1, 2] }
        ])
      }
    ]
  },
  {
    id: 'n5-2017-07',
    code: 'T7/2017',
    year: '2017',
    label: 'Đề thi thật JLPT N5 Tháng 07/2017',
    audioUrl: '/jlpt-exams/n5/n5-2017-07.m4a',
    sections: [
      {
        id: 'vocab',
        name: 'Kiến thức ngôn ngữ (Chữ viết - Từ vựng)',
        jpName: '言語知識（文字・語彙）',
        minutes: 25,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2017-07', [2, 3, 4, 5, 6, 7, 8, 9]),
        questions: buildSectionQuestions('vocab', [
          { mondai: 1, title: 'Cách đọc chữ Hán', answers: [2, 4, 1, 2, 2, 3, 4, 2, 2, 3] },
          { mondai: 2, title: 'Chuyển Hiragana sang Kanji / Katakana', answers: [1, 2, 3, 4, 4, 1, 3, 1] },
          { mondai: 3, title: 'Điền từ phù hợp ngữ cảnh', answers: [4, 3, 1, 1, 3, 2, 1, 4, 2, 4] },
          { mondai: 4, title: 'Câu đồng nghĩa', answers: [3, 1, 2, 3, 4] }
        ])
      },
      {
        id: 'grammar_reading',
        name: 'Ngữ pháp & Đọc hiểu',
        jpName: '言語知識（文法）・読解',
        minutes: 50,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2017-07', [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24]),
        questions: buildSectionQuestions('grammar', [
          { mondai: 1, title: 'Chọn ngữ pháp đúng', answers: [2, 3, 2, 4, 3, 2, 3, 1, 3, 3, 1, 1, 4, 2, 4, 1] },
          { mondai: 2, title: 'Sắp xếp câu (dấu sao ★)', answers: [4, 1, 4, 2, 2] },
          { mondai: 3, title: 'Ngữ pháp trong đoạn văn', answers: [4, 2, 4, 3, 1] },
          { mondai: 4, title: 'Đọc hiểu đoạn ngắn', answers: [2, 3, 4] },
          { mondai: 5, title: 'Đọc hiểu đoạn trung bình', answers: [4, 1] },
          { mondai: 6, title: 'Tìm kiếm thông tin', answers: [2] }
        ])
      },
      {
        id: 'listening',
        name: 'Nghe hiểu (Choukai)',
        jpName: '聴解',
        minutes: 30,
        scoreGroup: 'listening',
        audioUrl: '/jlpt-exams/n5/n5-2017-07.m4a',
        pages: makePageUrls('n5-2017-07', [26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39]),
        questions: buildSectionQuestions('listening', [
          { mondai: 1, title: 'Nghe hiểu chủ đề (có tranh)', resetPerMondai: true, answers: [2, 2, 3, 3, 1, 4, 4] },
          { mondai: 2, title: 'Nghe hiểu điểm chính (có tranh)', resetPerMondai: true, answers: [4, 3, 2, 4, 1, 3] },
          { mondai: 3, title: 'Diễn đạt ngôn ngữ theo tranh', resetPerMondai: true, answers: [1, 3, 2, 3, 2] },
          { mondai: 4, title: 'Phản xạ đối đáp nhanh', resetPerMondai: true, answers: [1, 1, 2, 3, 3, 1] }
        ])
      }
    ]
  },
  {
    id: 'n5-2013-07',
    code: 'T7/2013',
    year: '2013',
    label: 'Đề thi thật JLPT N5 Tháng 07/2013',
    audioUrl: '/jlpt-exams/n5/n5-2013-07.mp3',
    sections: [
      {
        id: 'vocab',
        name: 'Kiến thức ngôn ngữ (Chữ viết - Từ vựng)',
        jpName: '言語知識（文字・語彙）',
        minutes: 25,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2013-07', [2, 3, 4]),
        questions: buildSectionQuestions('vocab', [
          { mondai: 1, title: 'Cách đọc chữ Hán', answers: [2, 1, 3, 1, 1, 2, 2, 2, 3, 3, 4, 2] },
          { mondai: 2, title: 'Chuyển Hiragana sang Kanji / Katakana', answers: [1, 4, 3, 3, 3, 1, 2, 3] },
          { mondai: 3, title: 'Điền từ phù hợp ngữ cảnh', answers: [4, 4, 1, 4, 1, 1, 2, 3, 4, 2] },
          { mondai: 4, title: 'Câu đồng nghĩa', answers: [2, 4, 3, 4, 4] }
        ])
      },
      {
        id: 'grammar_reading',
        name: 'Ngữ pháp & Đọc hiểu',
        jpName: '言語知識（文法）・読解',
        minutes: 50,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2013-07', [4, 5, 6, 7, 8, 9]),
        questions: buildSectionQuestions('grammar', [
          { mondai: 1, title: 'Chọn ngữ pháp đúng', answers: [3, 2, 4, 2, 3, 3, 4, 1, 3, 1, 2, 1, 4, 2, 1, 4] },
          { mondai: 2, title: 'Sắp xếp câu (dấu sao ★)', answers: [1, 3, 2, 4, 4] },
          { mondai: 3, title: 'Ngữ pháp trong đoạn văn', answers: [2, 1, 4, 2, 3] },
          { mondai: 4, title: 'Đọc hiểu đoạn ngắn', answers: [2, 3, 1] },
          { mondai: 5, title: 'Đọc hiểu đoạn trung bình', answers: [3, 4] },
          { mondai: 6, title: 'Tìm kiếm thông tin', answers: [4] }
        ])
      },
      {
        id: 'listening',
        name: 'Nghe hiểu (Choukai)',
        jpName: '聴解',
        minutes: 30,
        scoreGroup: 'listening',
        audioUrl: '/jlpt-exams/n5/n5-2013-07.mp3',
        pages: makePageUrls('n5-2013-07', [10, 11, 12, 13]),
        questions: buildSectionQuestions('listening', [
          { mondai: 1, title: 'Nghe hiểu chủ đề (có tranh)', resetPerMondai: true, answers: [4, 1, 1, 2, 3, 4, 2] },
          { mondai: 2, title: 'Nghe hiểu điểm chính (có tranh)', resetPerMondai: true, answers: [3, 1, 4, 3, 2, 2] },
          { mondai: 3, title: 'Diễn đạt ngôn ngữ theo tranh', resetPerMondai: true, answers: [1, 3, 3, 2, 3] },
          { mondai: 4, title: 'Phản xạ đối đáp nhanh', resetPerMondai: true, answers: [3, 3, 1, 3, 2, 2] }
        ])
      }
    ]
  },
  {
    id: 'n5-2012-12',
    code: 'T12/2012',
    year: '2012',
    label: 'Đề thi thật JLPT N5 Tháng 12/2012',
    audioUrl: '/jlpt-exams/n5/n5-2012-12.m4a',
    sections: [
      {
        id: 'vocab',
        name: 'Kiến thức ngôn ngữ (Chữ viết - Từ vựng)',
        jpName: '言語知識（文字・語彙）',
        minutes: 25,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2012-12', [2, 3, 4]),
        questions: buildSectionQuestions('vocab', [
          { mondai: 1, title: 'Cách đọc chữ Hán', answers: [3, 4, 1, 2, 3, 1, 2, 1, 1, 4, 4, 4] },
          { mondai: 2, title: 'Chuyển Hiragana sang Kanji / Katakana', answers: [1, 3, 2, 2, 3, 2, 4, 4] },
          { mondai: 3, title: 'Điền từ phù hợp ngữ cảnh', answers: [1, 3, 3, 4, 2, 4, 2, 3, 4, 1] },
          { mondai: 4, title: 'Câu đồng nghĩa', answers: [3, 1, 2, 3, 2] }
        ])
      },
      {
        id: 'grammar_reading',
        name: 'Ngữ pháp & Đọc hiểu',
        jpName: '言語知識（文法）・読解',
        minutes: 50,
        scoreGroup: 'knowledge',
        pages: makePageUrls('n5-2012-12', [4, 5, 6, 7, 8]),
        questions: buildSectionQuestions('grammar', [
          { mondai: 1, title: 'Chọn ngữ pháp đúng', answers: [4, 1, 4, 3, 4, 2, 2, 1, 4, 4, 3, 2, 1, 2, 3, 2] },
          { mondai: 2, title: 'Sắp xếp câu (dấu sao ★)', answers: [1, 3, 2, 1, 4] },
          { mondai: 3, title: 'Ngữ pháp trong đoạn văn', answers: [1, 2, 3, 4, 2] },
          { mondai: 4, title: 'Đọc hiểu đoạn ngắn', answers: [4, 4, 3] },
          { mondai: 5, title: 'Đọc hiểu đoạn trung bình', answers: [2, 3] },
          { mondai: 6, title: 'Tìm kiếm thông tin', answers: [3] }
        ])
      },
      {
        id: 'listening',
        name: 'Nghe hiểu (Choukai)',
        jpName: '聴解',
        minutes: 30,
        scoreGroup: 'listening',
        audioUrl: '/jlpt-exams/n5/n5-2012-12.m4a',
        pages: makePageUrls('n5-2012-12', [9, 10, 11, 12]),
        questions: buildSectionQuestions('listening', [
          { mondai: 1, title: 'Nghe hiểu chủ đề (có tranh)', resetPerMondai: true, answers: [2, 2, 3, 3, 4, 2, 3] },
          { mondai: 2, title: 'Nghe hiểu điểm chính (có tranh)', resetPerMondai: true, answers: [2, 4, 4, 3, 1, 1] },
          { mondai: 3, title: 'Diễn đạt ngôn ngữ theo tranh', resetPerMondai: true, answers: [1, 2, 3, 3, 1] },
          { mondai: 4, title: 'Phản xạ đối đáp nhanh', resetPerMondai: true, answers: [2, 3, 1, 3, 2, 2] }
        ])
      }
    ]
  }
];

function hydrateSectionQuestions(examId, sectionId, baseQuestions) {
  const key = sectionId === 'vocab' ? 'vocab' : sectionId === 'grammar_reading' ? 'grammar' : null;
  if (!key) return baseQuestions;
  const examData = REAL_N5_QUESTIONS[examId];
  const extracted = examData && Array.isArray(examData[key]) ? examData[key] : [];
  if (extracted.length === 0) return baseQuestions;

  // Lọc các câu có đủ nội dung (câu hỏi hoặc đoạn văn) và đúng 4 phương án chuỗi hợp lệ
  const validExtracted = extracted.filter(function (item) {
    if (!item || (!item.q && !item.passage)) return false;
    if (!Array.isArray(item.opts) || item.opts.length !== 4) return false;
    return item.opts.every(function (o) { return typeof o === 'string' && o.trim().length > 0; });
  });
  if (validExtracted.length === 0) return baseQuestions;

  // Ghép từng câu trích xuất với đáp án chính thức theo vị trí
  const merged = [];
  for (let i = 0; i < validExtracted.length && i < baseQuestions.length; i++) {
    const base = baseQuestions[i];
    const ext = validExtracted[i];
    const ansIdx = Math.max(0, Math.min(3, parseInt(base.ans, 10) - 1));
    const opts = ext.opts.map(function (o) { return String(o || '').trim(); });
    const qText = ext.q && String(ext.q).trim()
      ? String(ext.q).trim()
      : 'Chọn phương án đúng điền vào ô trống (' + (ext.num || (i + 1)) + ') trong đoạn văn trên.';
    merged.push({
      uid: base.uid,
      mondai: ext.mondai ? ('問題 ' + ext.mondai) : base.mondai,
      mondaiTitle: base.mondaiTitle || '',
      displayNum: i + 1,
      passage: ext.passage ? String(ext.passage).trim() : '',
      q: qText,
      opts: opts,
      ans: opts[ansIdx] || opts[0],
      ex: ext.ex ? String(ext.ex).trim() : '',
      scoreGroup: base.scoreGroup
    });
  }
  return merged;
}

function hydrateListeningQuestions(examId, baseQuestions) {
  const examMap = REAL_N5_LISTENING[examId] || {};
  return baseQuestions.map(function (base) {
    // base.uid có dạng 'listening_m1_q2'
    const key = base.uid.replace(/^listening_/, '');
    const ext = examMap[key];
    const ansIdx = Math.max(0, Math.min(3, parseInt(base.ans, 10) - 1));
    const hasImg = Boolean(ext && ext.image);
    const hasTextOpts = Boolean(ext && Array.isArray(ext.opts) && ext.opts.length === 4);

    let opts;
    let qPrompt;
    if (hasTextOpts) {
      opts = ext.opts.map(function (o) { return String(o || '').trim(); });
      qPrompt = base.displayNum + 'ばん — Nghe băng và chọn phương án đúng.';
    } else if (hasImg) {
      opts = ['Hình 1', 'Hình 2', 'Hình 3', 'Hình 4'];
      qPrompt = base.displayNum + 'ばん — Nghe băng và chọn hình đúng (1, 2, 3, 4).';
    } else {
      opts = ['Phương án 1', 'Phương án 2', 'Phương án 3', 'Phương án 4'];
      qPrompt = base.displayNum + 'ばん — Nghe băng và chọn câu đáp lại phù hợp nhất (1, 2, 3, 4).';
    }

    return {
      uid: base.uid,
      mondai: base.mondai,
      mondaiTitle: base.mondaiTitle || '',
      displayNum: base.displayNum,
      image: hasImg ? ext.image : null,
      q: qPrompt,
      opts: opts,
      ans: opts[ansIdx] || opts[0],
      ex: 'Đáp án chính thức của kỳ thi là phương án (' + (ansIdx + 1) + ') ' + (opts[ansIdx] || '') + '.',
      scoreGroup: base.scoreGroup
    };
  });
}

export function buildRealN5PaperExam(examId) {
  const found = REAL_N5_EXAMS.find(function (e) { return e.id === examId; }) || REAL_N5_EXAMS[0];
  const hydratedSections = found.sections.map(function (sec) {
    const qs = sec.id === 'listening'
      ? hydrateListeningQuestions(found.id, sec.questions)
      : hydrateSectionQuestions(found.id, sec.id, sec.questions);
    return {
      id: sec.id,
      name: sec.name,
      jpName: sec.jpName,
      minutes: sec.minutes,
      scoreGroup: sec.scoreGroup,
      audioUrl: sec.audioUrl || null,
      pages: [],
      questions: qs
    };
  });
  return {
    level: 'N5',
    sessionId: found.id,
    sessionCode: found.code,
    sessionLabel: found.label,
    isRealPaper: true,
    audioUrl: found.audioUrl,
    spec: JLPT_OFFICIAL_SPECS.N5,
    sections: hydratedSections
  };
}
