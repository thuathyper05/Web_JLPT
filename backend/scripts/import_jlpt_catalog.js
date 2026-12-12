const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { applyCurriculum, cleanKanji } = require('./normalize_study_catalog');

const source = process.argv[2];
assert(source, 'Usage: node backend/scripts/import_jlpt_catalog.js <source directory>');
const studyOnly = process.argv.includes('--study-only');
const dataDir = path.resolve(__dirname, '../data');
const examOutputDir = path.join(dataDir, 'imported-exams');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value) + '\n');
const writeRows = (file, rows) => fs.writeFileSync(file, '[\n  ' + rows.map(row => JSON.stringify(row)).join(',\n  ') + '\n]\n');
const vocab = [], kanji = [], grammar = [], lessons = [], exams = [];
const files = [];
const fullKanjiFile = path.join(source, 'resources', 'ALL_KANJI_COMPLETE.json');
const kanjiFrequency = new Map(fs.existsSync(fullKanjiFile)
  ? read(fullKanjiFile).filter(row => Number(row.frequency) > 0).map(row => [row.kanji, Number(row.frequency)])
  : []);
const supplementalVocab = [];
const vocabKey = row => JSON.stringify([row.level, row.lesson, row.kanji, row.kana]);
const lessonNumber = (row, level) => {
  const match = new RegExp('^Bài (\\d+) ' + level + '$').exec(row.lesson);
  assert(match, 'Invalid lesson: ' + row.lesson);
  return Number(match[1]);
};

for (const level of ['N5', 'N4', 'N3', 'N2', 'N1']) {
  const lower = level.toLowerCase();
  const readTable = type => {
    const rows = read(path.join(source, level, type, type + '_' + lower + '.json'));
    assert(rows.length && rows.every(row => row.level === level && row.meaning_vi &&
      Object.values(row).every(value => value !== '#NAME?')), level + '/' + type);
    return rows;
  };
  const lessonMap = new Map();
  const levelVocab = readTable('vocab');
  const vocabKeys = new Set(levelVocab.map(vocabKey));
  const splitDir = path.join(source, level, 'vocab', 'lessons');
  for (const file of fs.readdirSync(splitDir).filter(name => /^bai_\d+_n[1-5]\.json$/.test(name)).sort()) {
    for (const row of read(path.join(splitDir, file))) {
      assert.equal(row.level, level);
      const key = vocabKey(row);
      if (vocabKeys.has(key)) continue;
      assert(row.meaning_vi && Object.values(row).every(value => value !== '#NAME?'), file);
      vocabKeys.add(key);
      supplementalVocab.push(row);
    }
  }
  const supplement = 1 + Math.max(...levelVocab.filter(row => row.lesson).map(row => lessonNumber(row, level)));
  for (const row of levelVocab) {
    const number = row.lesson ? lessonNumber(row, level) : supplement;
    if (!lessonMap.has(number)) {
      lessonMap.set(number, {
        id: lessons.length + lessonMap.size + 1, level, lesson_number: number,
        title: row.lesson || 'Từ vựng bổ sung', description: 'Từ vựng JLPT ' + level, vocab_count: 0
      });
    }
    const lesson = lessonMap.get(number);
    vocab.push({
      ...row, id: 1000000000 + vocab.length, lesson_number: number, order_num: ++lesson.vocab_count,
      clean_kana: row.kana, vietnamese: row.meaning_vi, clean_vietnamese: row.meaning_vi,
      example_jp: row.example_ja, example_vi: '', usage_note: ''
    });
  }
  lessons.push(...[...lessonMap.values()].sort((a, b) => a.lesson_number - b.lesson_number));
  for (const row of readTable('kanji')) {
    kanji.push({
      ...row, id: 1000000000 + kanji.length, lesson_number: lessonNumber(row, level),
      meaning: row.meaning_vi, stroke_count: Number(row.strokes), examples: [],
      frequency: Number(row.frequency) || kanjiFrequency.get(row.kanji) || ''
    });
  }
  for (const [index, row] of readTable('grammar').entries()) {
    grammar.push({
      ...row, id: grammar.length + 1, lesson_number: null, order_num: index + 1,
      title: row.pattern, structure: row.formation, meaning: row.meaning_vi,
      usage_notes: row.notes_vi, examples: row.example_ja ? [{ jp: row.example_ja, vi: row.example_vi }] : []
    });
  }

  if (studyOnly) continue;
  for (let number = 1; number <= 10; number++) {
    const no = String(number).padStart(2, '0');
    const dir = path.join(source, level, 'exams', 'JLPT_' + level + '_De_' + no);
    const exam = read(path.join(dir, 'de_thi_' + lower + '_de' + no + '.json'));
    const id = 'JLPT_' + level + '_DE_' + no;
    assert.equal(exam.exam_id, id);
    assert.equal(exam.level, level);
    assert.equal(exam.exam_number, number);
    const manifest = read(path.join(dir, 'listening_manifest.json'));
    const media = new Map();
    const addMedia = (relative, hash) => {
      assert(/^(audio|images)\/[A-Za-z0-9_.-]+$/.test(relative), relative);
      const file = path.join(dir, relative);
      assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), hash, file);
      media.set(relative, file);
    };
    const audio = 'audio/' + id + '_Choukai_FULL.mp3';
    addMedia(audio, manifest.full_sha256);
    let count = 0;
    const minutes = Object.values(exam.sections).reduce((sum, section) => sum + section.time_minutes, 0);
    for (const [key, section] of Object.entries(exam.sections)) {
      const ids = new Set();
      for (const group of section.mondai) {
        const questions = group.questions || group.passages.flatMap(passage => passage.questions);
        for (const question of questions) {
          assert(!ids.has(question.id), id + '/' + question.id);
          ids.add(question.id);
          assert(new Set(question.choices).size === question.choices.length &&
            Number.isInteger(question.answer) && question.answer > 0 &&
            question.answer <= question.choices.length && question.explanation_vi, id + '/' + question.id);
          if (key === 'choukai') {
            const asset = manifest.questions[question.id];
            addMedia('audio/' + question.id + '.mp3', asset.audio_sha256);
            if (question.image) addMedia(question.image, asset.image_sha256);
          }
          count++;
        }
      }
      if (key === 'choukai') assert.equal(ids.size, Object.keys(manifest.questions).length, id);
    }
    assert.equal(count, exam.total_questions, id);
    exams.push({ id, level, number, code: level + ' · ' + no, label: 'Đề thi thử ' + level + ' số ' + no, questionCount: count, minutes });
    files.push({ id, exam, audio, media });
  }
}

// Append after the primary files so existing vocabulary progress IDs stay stable.
for (const row of supplementalVocab) {
  const number = lessonNumber(row, row.level);
  let lesson = lessons.find(item => item.level === row.level && item.lesson_number === number);
  if (!lesson) {
    lesson = {
      id: lessons.length + 1, level: row.level, lesson_number: number,
      title: row.lesson, description: 'Từ vựng JLPT ' + row.level, vocab_count: 0
    };
    lessons.push(lesson);
  }
  vocab.push({
    ...row, id: 1000000000 + vocab.length, lesson_number: number, order_num: ++lesson.vocab_count,
    clean_kana: row.kana, vietnamese: row.meaning_vi, clean_vietnamese: row.meaning_vi,
    example_jp: row.example_ja, example_vi: '', usage_note: ''
  });
}
lessons.sort((a, b) => b.level.localeCompare(a.level) || a.lesson_number - b.lesson_number);
vocab.sort((a, b) => b.level.localeCompare(a.level) || a.lesson_number - b.lesson_number || a.order_num - b.order_num);

// Complete validation before replacing any catalog files.
const study = applyCurriculum(vocab);
for (const [name, rows] of Object.entries({
  vocabularies: study.vocabulary, kanji: kanji.map(cleanKanji), grammar, lessons: study.lessons
})) {
  writeRows(path.join(dataDir, 'all_' + name + '.json'), rows);
}
for (const { id, exam, audio, media } of files) {
  const dir = path.join(examOutputDir, id);
  fs.mkdirSync(path.join(dir, 'audio'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'images'), { recursive: true });
  write(path.join(dir, 'exam.json'), { ...exam, audio });
  for (const [relative, file] of media) fs.copyFileSync(file, path.join(dir, relative));
}
if (!studyOnly) writeRows(path.resolve(__dirname, '../../frontend/src/data/importedJlptCatalog.json'), exams);
console.log({ vocab: study.vocabulary.length, kanji: kanji.length, grammar: grammar.length, lessons: study.lessons.length, exams: exams.length });
