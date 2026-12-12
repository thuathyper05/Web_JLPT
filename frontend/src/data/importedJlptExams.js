import catalog from './importedJlptCatalog.json';
import { JLPT_OFFICIAL_SPECS } from './jlptPastExams';

const SECTION_IDS = {
  moji_goi: 'vocab',
  bunpou_dokkai: 'grammar_read',
  moji_goi_bunpou_dokkai: 'lang_read_combined',
  choukai: 'listen'
};

export function importedExamsForLevel(level) {
  return catalog.filter(item => item.level === level);
}

export async function loadImportedExam(entry, headers) {
  const endpoint = '/api/imported-exams/' + entry.id;
  const response = await fetch(endpoint, { headers });
  if (!response.ok) throw Object.assign(new Error('Unable to load exam ' + entry.id), { status: response.status });
  const source = await response.json();
  const media = relative => endpoint + '/' + relative + '?' + source.mediaQuery;
  const spec = JLPT_OFFICIAL_SPECS[entry.level];
  const sections = Object.entries(source.sections).map(([key, section]) => {
    const id = SECTION_IDS[key];
    const listening = id === 'listen';
    const questions = section.mondai.flatMap(group => {
      const passages = group.passages || [{ questions: group.questions }];
      return passages.flatMap(passage => passage.questions.map(q => ({
        uid: id + '_' + q.id,
        sectionId: id,
        mondai: '問題 ' + group.number,
        mondaiTitle: group.name,
        instruction: group.instruction,
        passage: passage.text,
        q: q.prompt || q.question || q.intro,
        opts: q.choices,
        ans: q.choices[q.answer - 1],
        ex: q.explanation_vi,
        scoreGroup: listening ? 'listen' : passage.text && group.name !== '文章の文法' ? 'read' : 'lang',
        image: q.image && media(q.image),
        audioUrl: listening ? media('audio/' + q.id + '.mp3') : undefined,
        audioScript: listening ? [q.intro, ...q.dialogue.map(line => line.text), q.question]
          .filter(Boolean).join('\n') : undefined
      })));
    });
    return {
      ...spec.sections.find(item => item.id === id),
      id,
      jpName: section.title,
      minutes: section.time_minutes,
      audioUrl: listening ? media(source.audio) : undefined,
      questions: questions.map((question, index) => ({ ...question, num: index + 1 }))
    };
  });
  return { level: entry.level, sessionId: entry.id, sessionCode: entry.code, sessionLabel: entry.label, spec, sections };
}
