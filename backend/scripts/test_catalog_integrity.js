const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { indexKanjiExamples, getKanjiExamples } = require('../services/kanjiExamples');
const lessons = require('../data/all_lessons.json');
const words = require('../data/all_vocabularies.json');
const kanji = require('../data/all_kanji.json');
const grammar = require('../data/all_grammar.json');
const catalog = require('../../frontend/src/data/importedJlptCatalog.json');
const dataDir = path.join(__dirname, '../data/imported-exams');
const curriculum = { N5: [1, 25], N4: [26, 50], N3: [1, 25], N2: [1, 25], N1: [1, 30] };

test('all lesson counts, study fields and kanji examples match the catalog', () => {
  const examples = indexKanjiExamples(words);
  const positions = new Map();
  for (const word of words) {
    assert(word.vietnamese && word.kana && curriculum[word.level]);
    const key = word.level + ':' + word.lesson_number;
    positions.set(key, (positions.get(key) || 0) + 1);
    assert(!/\[[^\]]*\]|［[^］]*］/.test(word.vietnamese));
  }
  assert.equal(new Set(words.map(row => row.id)).size, words.length);
  for (const [level, [start, end]] of Object.entries(curriculum)) {
    const actual = lessons.filter(lesson => lesson.level === level);
    assert.deepEqual(actual.map(lesson => lesson.lesson_number), Array.from({ length: end - start + 1 }, (_, i) => i + start));
    for (const lesson of actual) {
      const key = level + ':' + lesson.lesson_number;
      assert.equal(positions.get(key), lesson.vocab_count);
      positions.delete(key);
    }
    assert(kanji.some(row => row.level === level));
    assert(grammar.some(row => row.level === level));
  }
  assert([...positions.keys()].every(key => key.endsWith(':0')));
  for (const entry of kanji) {
    assert(entry.kanji && entry.meaning && (entry.onyomi || entry.kunyomi) && entry.stroke_count > 0);
    assert(!/\s/.test(entry.han_viet));
    assert(getKanjiExamples(examples, entry.kanji, entry.level).every(row =>
      row.word.includes(entry.kanji) && row.meaning && row.reading
    ));
  }
});

test('all exam sections, answer indexes and media references are complete', () => {
  for (const level of Object.keys(curriculum)) {
    assert.equal(catalog.filter(entry => entry.level === level).length, 10);
  }
  for (const entry of catalog) {
    const base = path.join(dataDir, entry.id);
    const exam = JSON.parse(fs.readFileSync(path.join(base, 'exam.json'), 'utf8'));
    assert.equal(exam.exam_id, entry.id);
    assert.equal(exam.level, entry.level);
    assert(fs.statSync(path.join(base, exam.audio)).size > 0);
    let count = 0;
    let minutes = 0;
    for (const [key, section] of Object.entries(exam.sections)) {
      const ids = new Set();
      minutes += section.time_minutes;
      for (const group of section.mondai) {
        for (const q of group.questions || group.passages.flatMap(passage => passage.questions)) {
          assert(!ids.has(q.id), entry.id + ' ' + q.id);
          ids.add(q.id);
          assert(Number.isInteger(q.answer) && q.answer > 0 && q.answer <= q.choices.length);
          if (key === 'choukai') assert(fs.statSync(path.join(base, 'audio', q.id + '.mp3')).size > 0);
          if (q.image) assert(fs.statSync(path.join(base, q.image)).size > 0);
          count++;
        }
      }
    }
    assert.equal(count, entry.questionCount);
    assert.equal(minutes, entry.minutes);
  }
});
