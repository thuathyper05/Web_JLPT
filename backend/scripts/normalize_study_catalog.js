const curriculum = require('../data/jlpt_curriculum.json');

const withoutBrackets = value => String(value || '').replace(/\[[^\]]*\]|［[^］]*］/g, '').trim();
const normalized = value => withoutBrackets(value.normalize('NFKC')).replace(/[\s。、，,・.]/gu, '').replace(/～/gu, '~');
const keyOf = row => {
  const word = normalized(row.kanji || row.kana);
  const reading = normalized(row.kana);
  if (row.level === 'N5' && /^~?(?:さん|ちゃん)$/.test(word) && /^~?(?:さん|ちゃん)$/.test(reading)) {
    return row.level + '|suffix|' + reading.replace(/^~/, '');
  }
  return [row.level, word, reading].join('|');
};
const kanaKey = row => row.level + '|' + normalized(row.kana);
const kanaOnly = value => !/\p{Script=Han}/u.test(value);
const unique = values => [...new Set(values)];

function conciseMeaning(value) {
  const concise = withoutBrackets(value).replace(/\s*\(([^()]*)\)/g, (part, note) => {
    return /^(?:sáng\.|lit\.|nghĩa đen[:.]|thường được (?:sử dụng|dùng)|trả lời)\s*/iu.test(note) ? '' : part;
  }).replace(/\s+/g, ' ').trim();
  return unique(concise.replace(/^;+|;+$/g, '').split(';').map(part => part.trim()).filter(Boolean)).join('; ');
}

const modernReadings = {
  行: 'hành', 日: 'nhật', 生: 'sinh', 上: 'thượng', 下: 'hạ',
  大: 'đại', 長: 'trường', 重: 'trọng', 人: 'nhân', 椋: 'lương', 蕗: 'lộ'
};

function cleanKanji(row) {
  const readings = row.han_viet.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const radical = (row.radical_vi || '').split(/\s+/);
  const prior = curriculum.readings[row.kanji]?.toLowerCase();
  const annotated = [...row.meaning_vi.matchAll(/\[([^\]]+)\]/g)].map(match => match[1].toLowerCase());
  const hanViet = modernReadings[row.kanji] ||
    (readings.includes(prior) ? prior : '') ||
    (radical[1] === row.kanji && readings.includes(radical[0]) ? radical[0] : '') ||
    annotated.sort((a, b) => annotated.filter(x => x === b).length - annotated.filter(x => x === a).length)
      .find(reading => readings.includes(reading)) || readings[0] || '';
  const meaning = row.kanji === '行' ? 'đi; thực hiện; hàng, dòng' : conciseMeaning(row.meaning_vi);
  return { ...row, han_viet: hanViet, meaning, meaning_vi: meaning };
}

function applyCurriculum(vocabulary) {
  const lessons = curriculum.lessons.map((row, index) => ({ ...row, id: index + 1, vocab_count: 0 }));
  const lessonMap = new Map(lessons.map(row => [row.level + ':' + row.lesson_number, row]));
  const rows = vocabulary.map(row => {
    let kanji = withoutBrackets(row.kanji);
    let kana = withoutBrackets(row.kana);
    let romaji = withoutBrackets(row.romaji);
    let meaning = conciseMeaning(row.vietnamese);
    if (row.level === 'N5' && row.kanji.includes('よろしく') && row.kanji.includes('こちらこそ')) {
      kanji = 'こちらこそよろしくお願いします';
      kana = 'こちらこそよろしくおねがいします';
      romaji = 'kochira koso yoroshiku onegaishimasu';
      meaning = 'Tôi cũng rất vui được gặp bạn.';
    } else if (row.level === 'N5' && row.kanji.includes('よろしく')) {
      kanji = 'どうぞよろしくお願いします';
      kana = 'どうぞよろしくおねがいします';
      romaji = 'douzo yoroshiku onegaishimasu';
      meaning = 'Rất vui được gặp bạn.';
    } else if (row.level === 'N5' && /^(初めまして|はじめまして)[。.]?$/.test(kanji)) {
      kanji = 'はじめまして';
      kana = kanji;
      romaji = 'hajimemashite';
      meaning = 'Rất vui được gặp bạn lần đầu.';
    }
    return {
      ...row, kanji: kanji || kana, kana: kana || kanji, clean_kana: kana || kanji,
      romaji, meaning_vi: meaning, vietnamese: meaning, clean_vietnamese: meaning
    };
  }).filter(row => row.kana && row.vietnamese && !/^(?:công ty|một viện|một bệnh viện|trường đại học) (?:hư cấu|giả)[.!]?$/iu.test(row.vietnamese));
  const exact = new Map();
  const byKana = new Map();
  let nextId = Math.max(...vocabulary.map(row => row.id)) + 1;
  for (const row of rows.sort((a, b) => a.id - b.id)) {
    const key = keyOf(row);
    if (!exact.has(key)) exact.set(key, []);
    exact.get(key).push(row);
    const reading = kanaKey(row);
    if (!byKana.has(reading)) byKana.set(reading, []);
    byKana.get(reading).push(row);
  }
  const result = [];
  const placedKeys = new Set();
  const usedIds = new Set();
  const usedInLesson = new Set();
  const nextOrder = new Map();
  function place(row, number) {
    const lessonKey = row.level + ':' + number;
    const entry = lessonKey + ':' + keyOf(row);
    if (usedInLesson.has(entry)) return;
    usedInLesson.add(entry);
    placedKeys.add(keyOf(row));
    const id = usedIds.has(row.id) || !row.id ? nextId++ : row.id;
    usedIds.add(id);
    const order = (nextOrder.get(lessonKey) || 0) + 1;
    nextOrder.set(lessonKey, order);
    const lesson = lessonMap.get(lessonKey);
    if (lesson) lesson.vocab_count++;
    result.push({
      ...row, id, lesson_number: number, order_num: order,
      lesson: lesson ? 'Bài ' + number + ' ' + row.level : ''
    });
  }

  for (const [level, number, spelling, reading, romaji, vietnamese] of curriculum.words) {
    const kana = withoutBrackets(reading);
    const kanji = withoutBrackets(spelling) || kana;
    if (!kana || !kanji) continue;
    const anchor = { level, kanji, kana };
    const candidates = exact.get(keyOf(anchor)) || [];
    const aliases = (byKana.get(kanaKey(anchor)) || []).filter(row =>
      kanaOnly(kanji) === kanaOnly(row.kanji) && kanaOnly(row.kanji));
    const matched = candidates.find(row => row.lesson_number === number) || candidates[0] ||
      (unique(aliases.map(keyOf)).length === 1 ? aliases[0] : undefined);
    if (matched) {
      const translation = (vietnamese && !/よろしく|はじめまして/.test(matched.kana)) ? conciseMeaning(vietnamese) : matched.vietnamese;
      place({ ...matched, vietnamese: translation, clean_vietnamese: translation, meaning_vi: translation }, number);
    } else if (vietnamese) {
      const meaning = conciseMeaning(vietnamese);
      if (!meaning) continue;
      place({
        ...anchor, clean_kana: kana, romaji: withoutBrackets(romaji), vietnamese: meaning,
        clean_vietnamese: meaning, meaning_vi: meaning, example_jp: '', example_vi: '', usage_note: ''
      }, number);
    }
  }

  for (const row of rows) {
    if (placedKeys.has(keyOf(row))) continue;
    // The source assigns free-form word groups beyond the textbook's lessons.
    const originalLesson = lessonMap.has(row.level + ':' + row.lesson_number);
    const inMinna = originalLesson && (row.level === 'N5' || row.level === 'N4');
    place(row, inMinna ? row.lesson_number : 0);
  }
  return { lessons, vocabulary: result };
}

module.exports = { applyCurriculum, cleanKanji, conciseMeaning };
