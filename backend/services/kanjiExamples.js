const kanjiPattern = /^\p{Script=Han}$/u;

function indexKanjiExamples(vocabulary) {
  const index = new Map();
  for (const entry of vocabulary) {
    const word = entry.kanji?.trim();
    const reading = (entry.clean_kana || entry.kana)?.trim();
    const meaning = (entry.clean_vietnamese || entry.vietnamese)?.trim();
    if (!word || [...word].length < 2 || [...word].length > 10 || !reading || !meaning ||
        !/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー]+$/u.test(word)) continue;
    const example = { word, reading, meaning, level: entry.level };
    for (const character of new Set([...word].filter(char => kanjiPattern.test(char)))) {
      if (!index.has(character)) index.set(character, []);
      index.get(character).push(example);
    }
  }
  return index;
}

function getKanjiExamples(index, character, level) {
  const entries = index.get(character) || [];
  const ranked = [...entries.filter(entry => entry.level === level), ...entries.filter(entry => entry.level !== level)];
  const unique = new Map();
  for (const entry of ranked) {
    const key = entry.word + '|' + entry.reading;
    if (!unique.has(key)) unique.set(key, entry);
    if (unique.size === 4) break;
  }
  return [...unique.values()];
}

module.exports = { indexKanjiExamples, getKanjiExamples };
