// Gemini transport and Japanese study responses.

const https = require('https');
const path = require('path');
const { STUDY_POLICY, getStudyReferences } = require('./aiStudyPolicy');

// Load environment variables safely
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();

const keyEntries = [...new Set(
  Object.entries(process.env)
    .filter(([name]) => /^GEMINI_API_KEY(?:S|_\d+)?$/.test(name))
    .flatMap(([, value]) => value.split(',').map(key => key.trim()).filter(Boolean))
)].map(key => ({ key, cooldownUntil: 0 }));
const models = ['gemini-3.5-flash-lite', 'gemini-3.6-flash'];
let currentPointer = 0;

function getNextAvailableKey(attempted) {
  const now = Date.now();
  for (let i = 0; i < keyEntries.length; i++) {
    const index = (currentPointer + i) % keyEntries.length;
    const entry = keyEntries[index];
    if (!attempted.has(entry) && entry.cooldownUntil <= now) {
      currentPointer = (index + 1) % keyEntries.length;
      attempted.add(entry);
      return entry;
    }
  }
  return null;
}

function retryDelay(header) {
  if (!header) return 0;
  const seconds = Number(header);
  const duration = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - Date.now();
  return Number.isFinite(duration) ? Math.max(0, duration) : 0;
}

/**
 * Sanitizes and formats AI output:
 * - Strips all markdown asterisks (*, **, ***)
 * - Converts any arrows to words ('sang' or 'chuyen sang')
 * - Removes bullet dots
 * - Enforces clean paragraph and example breaks
 */
function sanitizeAiText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let cleaned = raw;

  // Remove markdown headers
  cleaned = cleaned.replace(/^#{1,6}\s+/gm, '');

  // Strip asterisks
  cleaned = cleaned.replace(/\*{1,3}([^*]+)\*{1,3}/g, '$1');
  cleaned = cleaned.replace(/\*/g, '');

  // Replace arrow symbols with Vietnamese transition words
  cleaned = cleaned.replace(/[\u2192\u2794\u21D2]|-\x3E|=\x3E/g, ' sang ');

  // Remove bullet dots
  cleaned = cleaned.replace(/[\u2022\u25CF\u25AA]/g, '-');

  // Clean font encoding glitches and artifacts
  cleaned = cleaned.replace(/\uFFFD/g, '');

  // Format Japanese example line breaks if needed
  cleaned = cleaned.replace(/Câu tiếng Nhật:\s*/gi, '\nCâu tiếng Nhật: ');
  cleaned = cleaned.replace(/Cách đọc:\s*/gi, '\nCách đọc: ');
  cleaned = cleaned.replace(/Dịch nghĩa:\s*/gi, '\nDịch nghĩa: ');

  // Clean excessive blank lines
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n').trim();

  return cleaned;
}

/**
 * Low-level HTTP call to Gemini API for a single key attempt
 */
function executeGeminiRequest(apiKey, promptText, modelName, systemInstruction, timeout) {
  return new Promise(function (resolve, reject) {
    const genCfg = {
      temperature: 0.2,
      maxOutputTokens: 1000
    };
    if (modelName && modelName.indexOf('2.5-flash') !== -1) {
      genCfg.thinkingConfig = { thinkingBudget: 0 };
    }
    const postData = JSON.stringify({
      contents: [
        {
          parts: [{ text: promptText }]
        }
      ],
      systemInstruction: systemInstruction ? { parts: [{ text: systemInstruction }] } : undefined,
      generationConfig: genCfg
    });

    const options = {
      hostname: 'generativelanguage.googleapis.com',
      family: 4,
      path: `/v1beta/models/${modelName}:generateContent`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'Content-Length': Buffer.byteLength(postData)
      },
      signal: AbortSignal.timeout(timeout)
    };

    const req = https.request(options, function (res) {
      let body = '';
      const retryAfterMs = retryDelay(res.headers['retry-after']);
      res.on('data', chunk => {
        body += chunk;
        if (body.length > 262144) req.destroy();
      });
      res.on('error', reject);
      res.on('aborted', () => reject(new Error('Interrupted AI response')));
      res.on('end', function () {
        try {
          const parsed = JSON.parse(body);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            const parts = parsed && parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content && parsed.candidates[0].content.parts;
            const text = Array.isArray(parts) ? parts.filter(function (pt) { return pt && !pt.thought && typeof pt.text === "string"; }).map(function (pt) { return pt.text; }).join("") : "";
            if (text) {
              return resolve({ text: sanitizeAiText(text), modelUsed: modelName });
            }
          }
          const errMsg = (parsed && parsed.error && parsed.error.message) || `HTTP ${res.statusCode}: ${body}`;
          const isQuota = res.statusCode === 429 || res.statusCode === 403 || /quota|exhausted|rate/i.test(errMsg);
          const isHighDemand = res.statusCode === 503 || /high demand|spikes/i.test(errMsg);
          reject({ statusCode: res.statusCode, message: errMsg, retryAfterMs, isQuota: isQuota, isHighDemand: isHighDemand });
        } catch (e) {
          reject({ statusCode: res.statusCode || 500, message: e.message, retryAfterMs, isQuota: false });
        }
      });
    });

    req.on('error', function (err) {
      reject({ statusCode: 500, message: err.message, isQuota: false });
    });

    req.write(postData);
    req.end();
  });
}

/**
 * Multi-Key Round-Robin & Auto-Failover Execution Engine
 */
async function callGemini(promptText, systemInstruction) {
  const deadline = Date.now() + 20000;
  const attempted = new Set();
  while (Date.now() < deadline) {
    const entry = getNextAvailableKey(attempted);
    if (!entry) break;

    for (const model of models) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) break;
      try {
        return await executeGeminiRequest(entry.key, promptText, model, systemInstruction, Math.min(remaining, 4500));
      } catch (error) {
        const status = error.statusCode;
        if (status === 404 && model !== models.at(-1)) continue;
        const minimum = status === 401 || status === 403 || status === 404 ? 300000 :
          status === 429 || error.isQuota ? 60000 : 15000;
        entry.cooldownUntil = Date.now() + Math.max(minimum, error.retryAfterMs || 0);
        break;
      }
    }
  }
  throw new Error('Gemini is currently unavailable');
}

function buildRoadmapPedagogicalData(userProgress, targetDays, targetHours) {
  const days = targetDays || 30;
  const hours = targetHours || 0.5;
  const streak = (userProgress && userProgress.streak) || 1;
  const masteredCount = (userProgress && userProgress.masteredCount) || 0;
  const activeLesson = (userProgress && userProgress.activeLesson) || 1;
  const reviewWords = (userProgress && userProgress.reviewWords) || [];

  const phases = [
    {
      phase: 'Giai đoạn 1: Nền tảng phản xạ',
      focus: 'Củng cố 25 bài từ vựng Minna no Nihongo & 100 chữ Hán cốt lõi',
      goal: 'Nhìn mặt chữ nhận diện nghĩa tức thì trong 1 giây qua Flashcard SRS'
    },
    {
      phase: 'Giai đoạn 2: Bứt phá ngữ pháp',
      focus: 'Làm chủ các thể chia động từ (Thể Te, Thể Nai, Thể Ta, Thể Khả Năng)',
      goal: 'Tự tin nối câu, diễn đạt nguyện vọng, điều kiện và lý do mạch lạc'
    },
    {
      phase: 'Giai đoạn 3: Thực chiến luyện nghe & Giải đề',
      focus: 'Luyện nghe Choukai phản xạ đàm thoại và làm đề thi thử chuẩn JLPT',
      goal: 'Đạt điểm tối đa phần nghe hiểu và ngữ pháp, không còn vấp bẫy'
    }
  ];

  const dailyRoutine = `Dành ${hours} giờ mỗi ngày: 10 phút ôn Flashcard các từ cần củng cố (${reviewWords.length > 0 ? reviewWords.slice(0, 3).join(', ') : 'từ mới'}), 15 phút luyện bài tập ngữ pháp Bài ${activeLesson}, và 5 phút luyện nghe Choukai.`;

  const aiAdvice = `Chào bạn! Bạn đang duy trì chuỗi học tập ${streak} ngày rất đáng khen ngợi và đã nắm vững ${masteredCount} từ vựng. Với mục tiêu ${days} ngày này, bí quyết cốt lõi là không học dồn mà học đều đặn mỗi ngày. Khi gặp từ khó, hãy dùng tính năng Hỏi Trợ Lý AI ngay để giải mã bản chất thay vì học vẹt nhé!`;

  return {
    title: `Lộ trình chinh phục JLPT (${days} Ngày)`,
    target: `Mục tiêu: Hoàn thành trong ${days} ngày (mỗi ngày ${hours} giờ)`,
    phases: phases,
    daily_routine: dailyRoutine,
    aiAdvice: aiAdvice,
    explanation: aiAdvice,
    answer: aiAdvice,
    reply: aiAdvice
  };
}

/**
 * Parses vocabulary analysis from raw Gemini text output
 */
function parseVocabAnalysis(text, context) {
  let nuance = '';
  let mnemonic = '';
  let commonTraps = '';
  let jp = '';
  let romaji = '';
  let vi = '';

  const nuanceMatch = text.match(/(?:1\.\s*Ý nghĩa|Ý nghĩa cốt lõi|Sắc thái)[^:\n]*:\s*([\s\S]*?)(?=(?:2\.\s*Mẹo|Mẹo ghi nhớ|\n\n2\.|$))/i);
  if (nuanceMatch) nuance = nuanceMatch[1].trim();

  const mnemMatch = text.match(/(?:2\.\s*Mẹo|Mẹo ghi nhớ|Tượng hình|Câu chuyện)[^:\n]*:\s*([\s\S]*?)(?=(?:3\.\s*Ví dụ|Ví dụ thực tế|\n\n3\.|$))/i);
  if (mnemMatch) mnemonic = mnemMatch[1].trim();

  const trapMatch = text.match(/(?:Bẫy nhầm lẫn|Bẫy thường gặp|Lưu ý)[^:\n]*:\s*([\s\S]*?)(?=(?:3\.\s*Ví dụ|\n\n3\.|$))/i);
  if (trapMatch) commonTraps = trapMatch[1].trim();

  const jpMatch = text.match(/Câu tiếng Nhật:\s*([^\n]+)/i);
  if (jpMatch) jp = jpMatch[1].trim();

  const romajiMatch = text.match(/Cách đọc:\s*([^\n]+)/i);
  if (romajiMatch) romaji = romajiMatch[1].trim();

  const viMatch = text.match(/Dịch nghĩa:\s*([^\n]+)/i);
  if (viMatch) vi = viMatch[1].trim();

  const word = typeof context === 'string'
    ? context
    : (context && (context.kanji || context.word || context.clean_kana || context.title || ''));
  const kana = typeof context === 'object' && context ? (context.clean_kana || context.kana || '') : '';
  const vietnamese = typeof context === 'object' && context ? (context.clean_vietnamese || context.vietnamese || context.meaning || context.translation || '') : '';

  return {
    kanji: (typeof context === 'object' && context && context.kanji) || (typeof context === 'string' ? context : ''),
    kana: kana,
    clean_kana: kana,
    clean_vietnamese: vietnamese,
    vietnamese: vietnamese,
    level: (typeof context === 'object' && context && context.level) || 'N5',
    explanation: text,
    nuance: nuance || text,
    mnemonic: mnemonic || null,
    common_traps: commonTraps || null,
    golden_rule: null,
    example: jp ? { jp: jp, vi: vi, romaji: romaji } : null
  };
}

/**
 * Parses sentence grammar breakdown from raw Gemini text output
 */
function parseSentenceAnalysis(text, original) {
  let translation = '';
  const breakdown = [];
  let advice = '';

  const transMatch = text.match(/(?:Dịch nghĩa|Nghĩa là|Dịch):\s*([^\n]+)/i);
  if (transMatch) translation = transMatch[1].trim();

  const adviceMatch = text.match(/(?:Lời khuyên(?: của Sensei)?|Lưu ý):\s*([^\n]+(?:\n[^\n]+)?)/i);
  if (adviceMatch) advice = adviceMatch[1].trim();

  const lines = text.split('\n');
  for (const line of lines) {
    const bMatch = line.match(/^[-*]\s*([^(:]+)(?:\(([^)]+)\))?:\s*(.+)$/);
    if (bMatch) {
      breakdown.push({
        part: bMatch[1].trim(),
        text: bMatch[2] ? bMatch[2].trim() : bMatch[1].trim(),
        note: bMatch[3].trim()
      });
    }
  }

  return {
    original: original || 'Câu tiếng Nhật',
    translation: translation || 'Dịch nghĩa chuẩn tiếng Việt',
    breakdown: breakdown.length > 0 ? breakdown : [
      { part: 'Ngữ pháp', text: original || 'Câu tiếng Nhật', note: 'Phân tích thành phần câu hoàn chỉnh' }
    ],
    advice: advice || 'Chú ý chia đuôi động từ và chọn trợ từ chính xác theo ngữ cảnh.',
    explanation: text
  };
}

/**
 * Parses study roadmap diagnosis from raw Gemini text output
 */
function parseRoadmapDiagnosis(text, targetDays, targetHours) {
  const days = targetDays || 30;
  const hours = targetHours || 0.5;
  const phases = [];
  let dailyRoutine = `Dành ${hours} giờ mỗi ngày luyện 1 bài Minna và 10 từ vựng phản xạ.`;

  const routineMatch = text.match(/(?:Thói quen mỗi ngày|Luyện tập hàng ngày|Mỗi ngày):\s*([^\n]+)/i);
  if (routineMatch) dailyRoutine = routineMatch[1].trim();

  const lines = text.split('\n');
  for (const line of lines) {
    const pMatch = line.match(/(?:Giai đoạn|Tuần|Chặng)\s*(\d+|[1-4]|I|II|III):\s*([^:\-]+)(?:[:\-]\s*(.+))?/i);
    if (pMatch) {
      phases.push({
        phase: `Giai đoạn ${pMatch[1]}`,
        focus: pMatch[2].trim(),
        goal: pMatch[3] ? pMatch[3].trim() : 'Nắm vững kiến thức trọng tâm bài học'
      });
    }
  }

  if (phases.length === 0) {
    phases.push(
      { phase: 'Giai đoạn 1 (Khởi động)', focus: 'Từ vựng & Trợ từ nền tảng', goal: 'Thuộc từ vựng cốt lõi và các trợ từ cơ bản qua flashcard' },
      { phase: 'Giai đoạn 2 (Bứt phá)', focus: 'Chia động từ & Mẫu câu Minna', goal: 'Luyện gõ Romaji và thuộc làu các thể Te, Nai, Ta' },
      { phase: 'Giai đoạn 3 (Về đích)', focus: 'Luyện nghe Choukai & Thi thử', goal: 'Tự tin đạt điểm tối đa phần nghe hiểu và ngữ pháp' }
    );
  }

  return {
    title: `Lộ trình chinh phục JLPT (${days} Ngày)`,
    target: `Mục tiêu: Hoàn thành trong ${days} ngày (mỗi ngày ${hours} giờ)`,
    phases: phases,
    daily_routine: dailyRoutine,
    aiAdvice: text
  };
}

/**
 * Main Controller: Generates response using real Gemini with automatic fallback to Built-in Engine
 */
async function generateAiResponse(params) {
  const action = (params && params.action) || 'chat';
  const prompt = (params && params.prompt) || '';
  const context = params && params.context;
  const userProgress = params && params.userProgress;
  const username = (params && params.username) || 'Học viên';

  // Base Teacher Persona Instruction for Gemini
  const baseInstruction = `Bạn là AI Sensei - chuyên gia sư phạm tiếng Nhật hàng đầu của hệ thống HYPER Japanese.
QUY TẮC TRẢ LỜI BẮT BUỘC:
1. ĐÚNG CHUẨN XÁC: Kiến thức ngữ pháp, từ vựng, phát âm theo chuẩn Tokyo và giáo trình chuẩn JLPT.
2. DỄ HIỂU VÀ NGẮN GỌN: Đi thẳng vào trọng tâm, giải thích mạch lạc, súc tích, dễ hiểu cho người mới học. Mỗi ý tối đa 1-2 câu.
3. TUYỆT ĐỐI KHÔNG DÙNG DẤU HOA THỊ (*) VÀ KHÔNG DÙNG DẤU MŨI TÊN. Dùng các con số 1, 2, 3 hoặc gạch ngang (-) cho các ý.
4. KHI ĐƯA RA VÍ DỤ BẮT BUỘC TRÌNH BÀY XUỐNG DÒNG RIÊNG BIỆT:
   Câu tiếng Nhật: [Câu Kanji và Kana]
   Cách đọc: [Romaji hoặc Hiragana]
   Dịch nghĩa: [Tiếng Việt]
5. KHÔNG VIẾT KHỐI VĂN NÉN: Tách các ý bằng dòng trắng rõ ràng.`;

  let userPrompt = '';

  if (action === 'user_diagnosis') {
    const masteredCount = (userProgress && userProgress.masteredCount) || 0;
    const reviewWords = (userProgress && userProgress.reviewWords) || [];
    const streak = (userProgress && userProgress.streak) || 1;
    const activeLesson = (userProgress && userProgress.activeLesson) || 1;

    userPrompt = `${baseInstruction}
Nhiệm vụ: Phân tích dữ liệu học tập thực tế của học viên "${username}":
- Đang học ở: Bài ${activeLesson} Minna no Nihongo.
- Chuỗi học tập: ${streak} ngày liên tục.
- Đã nắm vững: ${masteredCount} từ vựng.
- Danh sách từ vựng đang bị sai hoặc cần ôn lại: ${reviewWords.length > 0 ? reviewWords.slice(0, 8).join(', ') : 'Chưa có từ nào bị đánh dấu sai'}.

Hãy phản hồi ngắn gọn:
1. Nhận xét chân thực về phong độ phản xạ hiện tại (1-2 câu).
2. Lời khuyên cụ thể để củng cố các từ hay quên.
3. Bài tập phản xạ 10 phút phù hợp cho hôm nay.`;
  } else if (action === 'analyze_sentence') {
    const sentence = prompt || (context && context.sentence) || '';
    userPrompt = `${baseInstruction}
Nhiệm vụ: Phân tích cấu trúc ngữ pháp câu tiếng Nhật: "${sentence}"
Yêu cầu phân tích:
1. Dịch nghĩa tiếng Việt chuẩn xác.
2. Phân tích ngữ pháp từng thành phần trong câu (trình bày theo từng dòng gạch đầu dòng dạng: - [Thành phần] ([Cách đọc]): [Giải thích chức năng]).
3. Lời khuyên của Sensei về ngữ cảnh sử dụng và lưu ý.`;
  } else if (action === 'free_question') {
    const wordTitle = (context && (context.word_title || context.word)) || '';
    const q = (context && (context.question || context.message)) || prompt || (wordTitle && ('Giải thích cách dùng ' + wordTitle)) || 'Hãy tư vấn cách học tiếng Nhật hiệu quả cho tôi.';
    const extraStats = (context && context.stats)
      ? ('Dữ liệu học tập hiện tại: đã học ' + (context.stats.studied || 0) + ' từ, thành thạo ' + (context.stats.mastered || 0) + ' từ, cần ôn ' + (context.stats.needsReview || 0) + ' từ.')
      : '';
    userPrompt = `${baseInstruction}
${wordTitle ? 'Chủ đề đang xem: 「' + wordTitle + '」' : ''}
${extraStats}
Câu hỏi cụ thể của học viên: "${q}"

Nhiệm vụ: Phân tích trực tiếp, sâu sắc và đúng trọng tâm câu hỏi trên (không trả lời chung chung khuôn mẫu). Nếu có từ vựng hoặc ngữ pháp cụ thể, hãy phân tích sắc thái, cách dùng thực tế và ví dụ minh họa rõ ràng.`;
  } else if (action === 'explain_vocab') {
    const word = (context && (context.kanji || context.word || context.clean_kana)) || prompt;
    const kana = (context && (context.clean_kana || context.kana)) || '';
    const meaning = (context && (context.clean_vietnamese || context.vietnamese || context.meaning)) || '';

    userPrompt = `${baseInstruction}
Nhiệm vụ: Phân tích chuyên sâu từ vựng tiếng Nhật 「${word}」 (Đọc là: ${kana}, nghĩa: ${meaning}):
1. Ý nghĩa cốt lõi và sắc thái sử dụng thực tế trong đời sống/công việc tại Nhật (khác gì với các từ gần nghĩa nếu có).
2. Mẹo ghi nhớ cụ thể riêng cho từ 「${word}」 (tách bộ thủ chữ Hán hoặc liên tưởng âm thanh đặc trưng, tuyệt đối không viết câu chung chung).
3. Bẫy nhầm lẫn hoặc lưu ý ngữ pháp khi dùng từ 「${word}」 trong đề JLPT.
4. 1 câu ví dụ tự nhiên đúng ngữ cảnh (trình bày xuống dòng đúng 3 dòng: Câu tiếng Nhật, Cách đọc, Dịch nghĩa).`;
  } else if (action === 'explain_kanji') {
    const kanji = (context && context.kanji) || prompt;
    const hanViet = (context && context.han_viet) || '';
    const meaning = (context && context.meaning) || '';

    userPrompt = `${baseInstruction}
Nhiệm vụ: Phân tích Hán tự 「${kanji}」 (Âm Hán Việt: ${hanViet}, Nghĩa: ${meaning}):
1. Câu chuyện hình ảnh tượng hình giúp nhớ mặt chữ.
2. Âm On và Kun thông dụng kèm 1 từ ghép thông dụng nhất.
3. 1 câu ví dụ thực tế (trình bày xuống dòng đúng 3 dòng: Câu tiếng Nhật, Cách đọc, Dịch nghĩa).`;
  } else if (action === 'explain_particle') {
    const particle = (context && context.particle) || prompt;
    const title = (context && context.title) || `Trợ từ 「${particle}」`;

    userPrompt = `${baseInstruction}
Nhiệm vụ: Phân tích bản chất trợ từ ${title}:
1. Công dụng chính và điểm mấu chốt để không dùng sai (1-2 câu).
2. Bẫy nhầm lẫn điển hình trong đề thi JLPT.
3. 2 câu ví dụ ngắn (mỗi ví dụ trình bày xuống dòng đúng 3 dòng: Câu tiếng Nhật, Cách đọc, Dịch nghĩa).`;
  } else if (action === 'explain_quiz' || action === 'explain_listening') {
    const question = (context && context.question) || prompt;
    const correctAnswer = (context && (context.correct_answer || context.correctAnswer)) || '';
    const dialogue = (context && (context.audioText || context.dialogue)) || '';

    userPrompt = `${baseInstruction}
Nhiệm vụ: Phân tích câu hỏi kiểm tra:
Câu hỏi: "${question}"
Đáp án đúng: "${correctAnswer}"
${dialogue ? `Nội dung hội thoại: "${dialogue}"` : ''}

Hãy giải thích:
1. Tại sao đáp án trên là chính xác (ngắn gọn).
2. Từ khóa mấu chốt (Keyword) trong bài nghe hoặc câu hỏi.
3. Bẫy thường gặp của câu này.`;
  } else if (action === 'summarize_article') {
    const title = (context && context.title) || '';
    const content = (context && context.content) || prompt;

    userPrompt = `${baseInstruction}
Nhiệm vụ: Phân tích bài viết tin tức:
Tiêu đề: "${title}"
Nội dung: "${content}"

Hãy trình bày:
1. 3 điểm mấu chốt quan trọng nhất.
2. 4 từ vựng tiếng Nhật tiêu biểu liên quan (kèm Kanji, Furigana, và nghĩa tiếng Việt).
3. Lời khuyên định hướng của Sensei.`;
  } else {
    // General chat
    userPrompt = `${baseInstruction}
Học viên hỏi: "${prompt}"
Hãy giải đáp cụ thể, thân thiện, súc tích, đi thẳng vào bản chất, trình bày ví dụ xuống dòng rõ ràng nếu có.`;
  }

  // 1. Try real Gemini API first
  try {
    const references = getStudyReferences({ action, context, prompt });
    const evidence = references.length ? '\nDữ liệu từ vựng và ngữ pháp trong bài học: ' + JSON.stringify(references) : '';
    const geminiRes = await callGemini(userPrompt + evidence, STUDY_POLICY);
    const sanitizedText = sanitizeAiText(geminiRes.text);

    let extraData = {};
    if (action === 'analyze_sentence') {
      extraData = parseSentenceAnalysis(sanitizedText, prompt || (context && context.sentence));
    } else if (action === 'user_diagnosis') {
      extraData = parseRoadmapDiagnosis(sanitizedText);
    } else if (action === 'explain_vocab' || action === 'explain_kanji' || action === 'explain_particle') {
      extraData = parseVocabAnalysis(sanitizedText, context);
    }

    return {
      success: true,
      data: Object.assign({
        title: `AI Sensei: ${(context && (context.word || context.kanji || context.title || context.word_title)) || 'Phân Tích Chuyên Sâu'}`,
        explanation: sanitizedText,
        nuance: sanitizedText,
        answer: sanitizedText,
        reply: sanitizedText,
        aiGenerated: true
      }, extraData)
    };
  } catch {
    return generateStudyFallback(params);
  }
}

function generateStudyFallback({ action, context, prompt, userProgress }) {
  const references = getStudyReferences({ action, context, prompt });
  const lines = references.map(item => [item.word, item.kana && item.kana !== item.word ? '(' + item.kana + ')' : '', '–', item.meaning].filter(Boolean).join(' '));
  const details = action === 'user_diagnosis' ? buildRoadmapPedagogicalData(userProgress) : {};
  let reply;
  if (action === 'user_diagnosis') {
    const review = userProgress?.reviewWords?.length || 0;
    reply = 'Tiến độ hiện tại: ' + (userProgress?.masteredCount || 0) + ' từ thành thạo, chuỗi ' + (userProgress?.streak || 0) + ' ngày.\n\n' +
      (review ? 'Dành 5 phút ôn ' + review + ' từ cần xem lại, sau đó đặt một câu cho mỗi từ khó.' : 'Hôm nay, ôn một bài đã học và tự đặt 3 câu với các mẫu câu trong bài.');
  } else if (action === 'analyze_sentence') {
    const sentence = prompt || context?.sentence || '';
    details.original = sentence;
    details.breakdown = references.map(item => ({ part: 'Từ vựng', text: item.word, note: item.meaning }));
    details.advice = 'Hãy xác định vị ngữ ở cuối câu, sau đó tìm trợ từ đánh dấu chủ đề và bổ ngữ.';
    reply = 'Chưa có bản dịch đã kiểm chứng cho cả câu.' + (lines.length ? '\n\nTừ trong câu: \n' + lines.join('\n') : '') + '\n\n' + details.advice;
  } else if (lines.length) {
    reply = lines.join('\n') + '\n\nNguồn: dữ liệu học liệu HYPER.';
  } else if (['explain_quiz', 'explain_listening'].includes(action) && (context?.correctAnswer || context?.correct_answer)) {
    reply = 'Đáp án trong bài: ' + (context.correctAnswer || context.correct_answer) +
      (context.explanation ? '\n\n' + context.explanation : '\n\nChưa có lời giải trong học liệu cho câu này.');
  } else {
    reply = 'Chưa tìm thấy câu trả lời đã kiểm chứng trong học liệu. Bạn có thể gửi từ tiếng Nhật, chữ Kanji hoặc mẫu ngữ pháp cụ thể để tra cứu.';
  }
  return { success: true, data: { ...details, reply, explanation: reply, answer: reply, aiGenerated: false } };
}

module.exports = { generateAiResponse, generateStudyFallback, callGemini };
