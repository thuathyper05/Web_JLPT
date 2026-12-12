import axios from 'axios';
import { applyServerBillingStatus, applyServerQuotaUpdate } from './subscription';

const api = axios.create({
  baseURL: '/api',
  timeout: 10000,
});

// Attach token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('nihongo_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Active audio stream, session token and utterance references to prevent GC cutoff & overlapping
api.interceptors.response.use(undefined, (error) => {
  const token = localStorage.getItem('nihongo_token');
  if (token && error.response?.data?.code === 'ACCOUNT_LOCKED' &&
      error.config?.headers?.Authorization === 'Bearer ' + token &&
      !/\/auth\/(?:login|social-login)$/.test(error.config.url || '')) {
    window.dispatchEvent(new CustomEvent('account-locked', { detail: error.response.data.message }));
  }
  return Promise.reject(error);
});

let activeAudio = null;
let currentUtterance = null;
let speechSessionId = 0;
let pendingSpeechTimer = null;

// Stop any active speech or audio playback
export const stopSpeaking = function () {
  speechSessionId += 1;
  if (pendingSpeechTimer) {
    clearTimeout(pendingSpeechTimer);
    pendingSpeechTimer = null;
  }
  if (activeAudio) {
    try {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch (e) {}
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
    currentUtterance = null;
  }
};

// Voice cache to ensure browser has loaded voice list
let cachedVoices = [];
const loadVoices = () => {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    cachedVoices = window.speechSynthesis.getVoices();
  }
};
if (typeof window !== 'undefined' && window.speechSynthesis) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

// Splits AI pedagogical text into bilingual segments: Japanese and Vietnamese
export const splitBilingualText = (raw) => {
  if (!raw) return [];
  // Clean markdown bold, asterisks, hashtags and symbols that confuse TTS
  const cleanRaw = raw
    .toString()
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[`~]/g, '')
    .replace(/[\u2022\u2605\u2713]/g, '');

  const lines = cleanRaw.split(/\r?\n/);
  const segments = [];

  const isJapaneseText = (str) => /[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(str);
  const hasViAccents = (str) => /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(str);

  for (let line of lines) {
    line = line.trim();
    if (!line) continue;

    // Line with 'Câu tiếng Nhật:'
    const jpMatch = line.match(/^(?:Câu tiếng Nhật|Ví dụ tiếng Nhật|Tiếng Nhật):\s*(.+)$/i);
    if (jpMatch) {
      segments.push({ lang: 'vi-VN', text: 'Câu tiếng Nhật:' });
      segments.push({ lang: 'ja-JP', text: jpMatch[1].trim() });
      continue;
    }

    // Line with 'Cách đọc:'
    const cdMatch = line.match(/^(?:Cách đọc|Romaji):\s*(.+)$/i);
    if (cdMatch) {
      segments.push({ lang: 'vi-VN', text: 'Cách đọc:' });
      segments.push({ lang: 'ja-JP', text: cdMatch[1].trim() });
      continue;
    }

    // Line with 'Dịch nghĩa:'
    const viMatch = line.match(/^(?:Dịch nghĩa|Ý nghĩa|Nghĩa là):\s*(.+)$/i);
    if (viMatch) {
      segments.push({ lang: 'vi-VN', text: 'Dịch nghĩa: ' + viMatch[1].trim() });
      continue;
    }

    // Pure Japanese line
    if (isJapaneseText(line) && !hasViAccents(line)) {
      segments.push({ lang: 'ja-JP', text: line });
      continue;
    }

    // Line with Japanese quotes or parentheses
    const parts = line.split(/([「『][^」』]+[」』]|\([^\)]*[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]+[^\)]*\))/g);
    for (const part of parts) {
      const p = part.trim();
      if (!p) continue;
      if (p.startsWith('「') || p.startsWith('『')) {
        const inner = p.slice(1, -1).trim();
        if (isJapaneseText(inner) && !hasViAccents(inner)) {
          segments.push({ lang: 'ja-JP', text: inner });
        } else {
          segments.push({ lang: 'vi-VN', text: inner });
        }
      } else if (p.startsWith('(') && p.endsWith(')')) {
        const inner = p.slice(1, -1).trim();
        if (isJapaneseText(inner) && !hasViAccents(inner)) {
          segments.push({ lang: 'ja-JP', text: inner });
        } else {
          segments.push({ lang: 'vi-VN', text: inner });
        }
      } else {
        // If part contains standalone Japanese words interspersed with Vietnamese
        const subTokens = p.split(/([\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]{2,})/g);
        for (const sub of subTokens) {
          const s = sub.trim();
          if (!s) continue;
          if (isJapaneseText(s) && !hasViAccents(s)) {
            segments.push({ lang: 'ja-JP', text: s });
          } else {
            segments.push({ lang: 'vi-VN', text: s });
          }
        }
      }
    }
  }

  // Merge adjacent same-language segments to ensure smooth, natural playback
  const merged = [];
  for (const s of segments) {
    const cleanText = s.text.replace(/[\*#]/g, '').trim();
    if (!cleanText) continue;
    if (merged.length > 0 && merged[merged.length - 1].lang === s.lang) {
      merged[merged.length - 1].text += ' ' + cleanText;
    } else {
      merged.push({ lang: s.lang, text: cleanText });
    }
  }
  return merged;
};

// Chia văn bản dài thành các đoạn <= 140 ký tự theo dấu câu để /api/tts không bao giờ bị lỗi giới hạn 200 ký tự
function splitTextChunks(text, maxLen) {
  const limit = maxLen || 140;
  if (!text) return [];
  if (text.length <= limit) return [text];
  const rawParts = text.split(/(?<=[。！？.!?\n])/g);
  const chunks = [];
  let buf = '';
  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i].trim();
    if (!part) continue;
    if ((buf + ' ' + part).trim().length <= limit) {
      buf = (buf ? buf + ' ' + part : part);
    } else {
      if (buf) chunks.push(buf);
      if (part.length <= limit) {
        buf = part;
      } else {
        for (let k = 0; k < part.length; k += limit) {
          chunks.push(part.slice(k, k + limit));
        }
        buf = '';
      }
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

// Phát 1 đoạn qua /api/tts MP3 (có xử lý cả onerror lẫn play().catch() và tự dự phòng Web Speech)
function playTtsChunk(chunkText, langCode, rate, mySessionId, onDone) {
  if (mySessionId !== speechSessionId) return;

  let finished = false;
  function completeOnce() {
    if (finished) return;
    finished = true;
    if (activeAudio) {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio = null;
    }
    if (onDone && mySessionId === speechSessionId) onDone();
  }

  function triggerFallback() {
    if (finished || mySessionId !== speechSessionId) return;
    finished = true;
    if (activeAudio) {
      try {
        activeAudio.onended = null;
        activeAudio.onerror = null;
        activeAudio.pause();
      } catch (e) {}
      activeAudio = null;
    }
    fallbackSpeechSynthesis(chunkText, rate, langCode === 'vi' ? 'vi-VN' : 'ja-JP', mySessionId, onDone);
  }

  try {
    const audioUrl = '/api/tts?text=' + encodeURIComponent(chunkText) + '&lang=' + encodeURIComponent(langCode || 'ja');
    const audio = new Audio(audioUrl);
    activeAudio = audio;

    if (rate && rate !== 1.0) {
      audio.playbackRate = Math.max(0.7, Math.min(1.5, rate));
    }

    audio.onended = completeOnce;
    audio.onerror = triggerFallback;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(triggerFallback);
    }
  } catch (err) {
    triggerFallback();
  }
}

// Bilingual Speech Engine: Phát tuần tự từng đoạn Nhật (/api/tts) và Việt (Web Speech / /api/tts)
export const speakBilingualText = function (text, onEndCallback = null) {
  if (typeof window === 'undefined') return;

  stopSpeaking();
  const mySessionId = speechSessionId;
  const segments = splitBilingualText(text);
  if (segments.length === 0) {
    if (onEndCallback) onEndCallback();
    return;
  }

  const queue = [];
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const parts = splitTextChunks(seg.text, 140);
    for (let j = 0; j < parts.length; j++) {
      queue.push({ lang: seg.lang === 'ja-JP' ? 'ja' : 'vi', text: parts[j] });
    }
  }

  let idx = 0;
  function playNext() {
    if (mySessionId !== speechSessionId) return;
    if (idx >= queue.length) {
      if (onEndCallback) onEndCallback();
      return;
    }
    const item = queue[idx];
    idx += 1;
    playTtsChunk(item.text, item.lang, item.lang === 'ja' ? 0.92 : 1.02, mySessionId, playNext);
  }

  playNext();
};

// Native Studio-Quality Tokyo Japanese Audio & Speech Synthesis Engine
// Tự động chia đoạn khi câu hội thoại dài > 140 ký tự, có dự phòng Web Speech chống lỗi im tiếng Chrome/Windows
export const speakJapanese = function (text, kanaAlternative = null, rate = 1.0) {
  if (typeof window === 'undefined') return;

  stopSpeaking();
  const mySessionId = speechSessionId;

  let actualKana = kanaAlternative;
  let actualRate = rate;

  if (typeof kanaAlternative === 'number') {
    actualRate = kanaAlternative;
    actualKana = null;
  }

  let raw = (actualKana || text || '').toString().trim();
  if (!raw) return;

  if (text && (text.includes('。') || text.includes('、') || text.length > 15)) {
    raw = text.toString().trim();
  }

  let clean = raw
    .replace(/[［\[］\]]/g, '')
    .replace(/\([^\)]*\)/g, '')
    .replace(/（[^）]*）/g, '')
    .replace(/[\/／]/g, '。 ')
    .replace(/[*_~`#]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (clean === 'は') clean = 'わ';
  else if (clean === 'へ') clean = 'え';
  else if (clean === 'を') clean = 'お';

  if (!clean) return;

  const chunks = splitTextChunks(clean, 140);
  let idx = 0;
  function playNextChunk() {
    if (mySessionId !== speechSessionId || idx >= chunks.length) return;
    const chunk = chunks[idx];
    idx += 1;
    playTtsChunk(chunk, 'ja', actualRate || 1.0, mySessionId, playNextChunk);
  }

  playNextChunk();
};

// Robust Web Speech API fallback (tránh lỗi Chrome/Edge Windows nuốt tiếng sau cancel() bằng delay 55ms + resume())
function fallbackSpeechSynthesis(text, rate, bcp47Lang, mySessionId, onDone) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    if (onDone && mySessionId === speechSessionId) onDone();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    pendingSpeechTimer = setTimeout(function () {
      pendingSpeechTimer = null;
      if (mySessionId !== speechSessionId) return;

      const utterance = new SpeechSynthesisUtterance(text);
      currentUtterance = utterance;

      const targetLang = bcp47Lang || 'ja-JP';
      utterance.lang = targetLang;
      utterance.rate = rate || 0.92;
      utterance.pitch = 1.0;

      const voices = cachedVoices.length > 0 ? cachedVoices : window.speechSynthesis.getVoices();
      const prefix = targetLang.slice(0, 2);
      const matchingVoices = voices.filter(function (v) {
        return v.lang === targetLang || v.lang.startsWith(prefix);
      });
      const preferredVoice =
        matchingVoices.find(function (v) {
          return (
            v.name.includes('Natural') ||
            v.name.includes('Google') ||
            v.name.includes('Nanami') ||
            v.name.includes('Kyoko') ||
            v.name.includes('Ayumi') ||
            v.name.includes('Haruka') ||
            v.name.includes('HoaiMy') ||
            v.name.includes('An')
          );
        }) || matchingVoices[0];

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onend = function () {
        currentUtterance = null;
        if (onDone && mySessionId === speechSessionId) onDone();
      };
      utterance.onerror = function () {
        currentUtterance = null;
        if (onDone && mySessionId === speechSessionId) onDone();
      };

      try {
        window.speechSynthesis.resume();
      } catch (e) {}
      window.speechSynthesis.speak(utterance);
    }, 55);
  } catch (e) {
    console.warn('SpeechSynthesis fallback error:', e);
    if (onDone && mySessionId === speechSessionId) onDone();
  }
}

export const authService = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  socialLogin: (data) => api.post('/auth/social-login', data),
  sendOtp: (data) => api.post('/auth/send-otp', data),
  resetPasswordOtp: (data) => api.post('/auth/reset-password-otp', data),
  forgotPassword: (data) => api.post('/auth/send-otp', data),
  getMe: () => api.get('/auth/me'),
};

export const lessonService = {
  getLessons: (params) => api.get('/lessons', { params }),
  getLesson: (id, params) => api.get(`/lessons/${id}`, { params }),
};

export const vocabService = {
  getVocabularies: (params) => api.get('/vocabularies', { params }),
};

export const kanjiService = {
  getKanji: (params) => api.get('/kanji', { params }),
  getExamples: (character, level, signal) =>
    api.get('/kanji/' + encodeURIComponent(character) + '/examples', { params: { level }, signal }),
};

export const grammarService = {
  getGrammar: (params) => api.get('/grammar', { params }),
};

export const particlesService = {
  getParticles: (params) => api.get('/particles', { params }),
  getExercises: (params) => api.get('/particles/exercises', { params }),
};

export const quizService = {
  generateQuiz: (params) => api.get('/quiz/generate', { params }),
};

export const progressService = {
  getProgress: function () { return api.get('/progress'); },
  recordTick: function (data) { return api.post('/progress/tick', data); },
  syncProgress: function (data) { return api.post('/progress/sync', data); },
  setDailyTarget: function (target) { return api.post('/progress/target', { target: target }); },
};

export const aiService = {
  query: async function (data) {
    const payload = data || {};
    const quotaKind = payload.quotaType || (payload.action === 'chat' ? 'chat' : 'analysis');
    const res = await api.post('/ai/query', Object.assign({}, payload, { quotaType: quotaKind }), { timeout: 30000 });
    if (res && res.data && res.data.quota) {
      applyServerQuotaUpdate(res.data.quota);
    }
    return res;
  },
};



export const dictionaryService = {
  search: (params) => api.get('/dictionary/search', { params }),
};

export const supportService = {
  sendFeedback: (data) => api.post('/support/feedback', data),
};

export const billingService = {
  getStatus: async function () {
    const res = await api.get('/billing/status');
    if (res && res.data && res.data.success) {
      applyServerBillingStatus(res.data);
    }
    return res;
  },
  validateCoupon: function (code, planId) { return api.post('/billing/validate-coupon', { code, planId }); },
  createOrder: function (data) { return api.post('/billing/create-order', data); },
  checkOrder: function (orderCode) { return api.get('/billing/order/' + encodeURIComponent(orderCode)); }
};

export { api };
export default api;
