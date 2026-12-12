import React, { useState, useEffect, useRef } from 'react';
import { speakJapanese } from '../../services/api';
import { sounds } from '../../services/sounds';
import GameArt from './GameArt.jsx';
import { Heart, Volume2, Play, Flame, Sparkles, Clock, Send, Lightbulb } from 'lucide-react';

// ENGINE GAME 2D HTML5 CANVAS 60FPS — ĐỒ HỌA SÁNG NHẬT BẢN CAO CẤP, NHỊP ĐỘ VỪA TAY DỄ HỌC
// Nổi bật: Game Phòng Thủ Vũ Trụ (space) chuẩn Active Recall — thiên thạch mang chữ Nhật rơi chậm, người chơi gõ nghĩa tiếng Việt (có dấu hoặc không dấu) để khóa mục tiêu & bắn tia năng lượng phá hủy!
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const W = 800;
const H = 480;

const KANA_PAIRS = [
  { kana: 'あ', romaji: 'a' }, { kana: 'い', romaji: 'i' }, { kana: 'う', romaji: 'u' }, { kana: 'え', romaji: 'e' }, { kana: 'お', romaji: 'o' },
  { kana: 'か', romaji: 'ka' }, { kana: 'き', romaji: 'ki' }, { kana: 'く', romaji: 'ku' }, { kana: 'け', romaji: 'ke' }, { kana: 'こ', romaji: 'ko' },
  { kana: 'さ', romaji: 'sa' }, { kana: 'し', romaji: 'shi' }, { kana: 'す', romaji: 'su' }, { kana: 'せ', romaji: 'se' }, { kana: 'そ', romaji: 'so' },
  { kana: 'た', romaji: 'ta' }, { kana: 'ち', romaji: 'chi' }, { kana: 'つ', romaji: 'tsu' }, { kana: 'て', romaji: 'te' }, { kana: 'と', romaji: 'to' },
  { kana: 'な', romaji: 'na' }, { kana: 'に', romaji: 'ni' }, { kana: 'ぬ', romaji: 'nu' }, { kana: 'ね', romaji: 'ne' }, { kana: 'の', romaji: 'no' },
  { kana: 'は', romaji: 'ha' }, { kana: 'ひ', romaji: 'hi' }, { kana: 'ふ', romaji: 'fu' }, { kana: 'へ', romaji: 'he' }, { kana: 'ほ', romaji: 'ho' },
  { kana: 'ま', romaji: 'ma' }, { kana: 'み', romaji: 'mi' }, { kana: 'む', romaji: 'mu' }, { kana: 'め', romaji: 'me' }, { kana: 'も', romaji: 'mo' },
  { kana: 'ア', romaji: 'a (Kata)' }, { kana: 'カ', romaji: 'ka (Kata)' }, { kana: 'サ', romaji: 'sa (Kata)' }, { kana: 'タ', romaji: 'ta (Kata)' }, { kana: 'ナ', romaji: 'na (Kata)' }
];

function normalizeVi(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9ぁ-んァ-ン一-龯\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isMeaningMatch(typed, meaning, kana) {
  const cleanTyped = normalizeVi(typed);
  if (cleanTyped.length < 2) return false;
  if (kana && normalizeVi(kana) === cleanTyped) return true;
  const parts = String(meaning || '').split(/[,;/]/).map(normalizeVi).filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    if (parts[i] === cleanTyped) return true;
  }
  return normalizeVi(meaning) === cleanTyped;
}

function shuffle(arr) {
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = c[i];
    c[i] = c[j];
    c[j] = t;
  }
  return c;
}

function getCanvasPoint(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * W,
    y: ((clientY - rect.top) / rect.height) * H
  };
}

function spawnParticles(list, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
    const spd = 1.6 + Math.random() * 3.8;
    list.push({
      x: x,
      y: y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 3 + Math.random() * 4,
      life: 1,
      color: color
    });
  }
}

function spawnFloatingText(list, x, y, text, color) {
  list.push({
    x: x,
    y: y,
    vy: -1.1,
    text: text,
    color: color || '#be185d',
    life: 1
  });
}

function spawnShockwave(list, x, y, color) {
  list.push({ x: x, y: y, r: 12, maxR: 78, life: 1, color: color || '#ec4899' });
}

function updateAndDrawShockwaves(ctx, list) {
  for (let i = list.length - 1; i >= 0; i--) {
    const sw = list[i];
    sw.r += (sw.maxR - sw.r) * 0.16;
    sw.life -= 0.045;
    if (sw.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, sw.life * 0.75);
    ctx.strokeStyle = sw.color;
    ctx.lineWidth = 4 * sw.life;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function updateAndDrawParticles(ctx, list) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life -= 0.025;
    if (p.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function updateAndDrawTexts(ctx, list) {
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    t.y += t.vy;
    t.life -= 0.02;
    if (t.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.life);
    ctx.font = '800 17px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 4.5;
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
    ctx.restore();
  }
}

function drawRoundedBox(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawMtFuji(ctx, cx, baseY, width, height, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha || 0.48;
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.moveTo(cx - width / 2, baseY);
  ctx.lineTo(cx - width * 0.12, baseY - height);
  ctx.lineTo(cx + width * 0.12, baseY - height);
  ctx.lineTo(cx + width / 2, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(cx - width * 0.12, baseY - height);
  ctx.lineTo(cx + width * 0.12, baseY - height);
  ctx.lineTo(cx + width * 0.22, baseY - height * 0.64);
  ctx.lineTo(cx + width * 0.08, baseY - height * 0.72);
  ctx.lineTo(cx, baseY - height * 0.62);
  ctx.lineTo(cx - width * 0.09, baseY - height * 0.72);
  ctx.lineTo(cx - width * 0.22, baseY - height * 0.64);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSakuraPetals(ctx, petals, running) {
  petals.forEach(function (p) {
    if (running) {
      p.x += p.vx + Math.sin(p.phase) * 0.3;
      p.y += p.vy;
      p.phase += 0.024;
      if (p.y > H + 15) { p.y = -12; p.x = Math.random() * W; }
      if (p.x > W + 15) p.x = -12;
    }
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.phase);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawBomb(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -r + 2);
  ctx.quadraticCurveTo(8, -r - 11, 13, -r - 7);
  ctx.stroke();
  const sparkR = 3.8 + Math.sin(time * 0.4) * 1.6;
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(13, -r - 7, sparkR, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 3, 0, 0, r);
  g.addColorStop(0, '#64748b');
  g.addColorStop(0.55, '#334155');
  g.addColorStop(1, '#1e293b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = '#fda4af';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, -r * 0.34);
  ctx.lineTo(r * 0.34, r * 0.34);
  ctx.moveTo(r * 0.34, -r * 0.34);
  ctx.lineTo(-r * 0.34, r * 0.34);
  ctx.stroke();
  ctx.restore();
}

function getCleanKanaChars(word) {
  const raw = (word.clean_kana || word.kana || '').replace(/[^ぁ-んァ-ンー]/g, '');
  if (raw.length >= 2) return raw.slice(0, 5).split('');
  return ['あ', 'い', 'う'];
}

export default function CanvasArcadeGames({
  gameId,
  stage,
  kanjiPool,
  vocabPool,
  paused,
  speedMode,
  playMode,
  restartKey,
  onPlayingChange,
  onWin,
  onLose
}) {
  const canvasRef = useRef(null);
  const inputRef = useRef(null);
  const [started, setStarted] = useState(false);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [feedbackToast, setFeedbackToast] = useState(null);
  const [learnedBanner, setLearnedBanner] = useState(null);
  const [promptInfo, setPromptInfo] = useState({ main: '', sub: '', speak: '', slots: null, slotIdx: 0 });
  // State cho game Phòng Thủ Vũ Trụ gõ nghĩa tiếng Việt
  const [typedAnswer, setTypedAnswer] = useState('');
  const [spaceHints, setSpaceHints] = useState([]);

  const totalRounds = gameId === 'frog' ? 4 : gameId === 'surf' ? 3 : 6;
  const speedMul = speedMode === 'slow' ? 0.6 : speedMode === 'fast' ? 1.25 : 0.85;

  // Xem trước 4 từ / chữ Hán trọng tâm của màn chơi để người học ghi nhớ nhanh trước khi bấm Bắt đầu
  const stagePreviewWords = (function () {
    if (gameId === 'kana_rain') {
      return [0, 1, 2, 3].map(function (i) {
        const t = KANA_PAIRS[(stage * 4 + i * 3) % KANA_PAIRS.length];
        return { jp: t.kana, sub: t.romaji.toUpperCase() };
      });
    }
    if (gameId === 'frog' || gameId === 'ninja' || gameId === 'mole') {
      const safeK = kanjiPool && kanjiPool.length >= 4 ? kanjiPool : [
        { kanji: '日', han_viet: 'NHẬT' }, { kanji: '月', han_viet: 'NGUYỆT' },
        { kanji: '火', han_viet: 'HỎA' }, { kanji: '水', han_viet: 'THỦY' }
      ];
      return [0, 1, 2, 3].map(function (i) {
        const t = safeK[(stage * 3 + i * 2) % safeK.length];
        return { jp: t.kanji, sub: t.han_viet || t.meaning || '' };
      });
    }
    const safeV = vocabPool && vocabPool.length >= 4 ? vocabPool : [
      { kanji: '学校', clean_kana: 'がっこう', clean_vietnamese: 'Trường học' },
      { kanji: '先生', clean_kana: 'せんせい', clean_vietnamese: 'Giáo viên' },
      { kanji: '日本', clean_kana: 'にほん', clean_vietnamese: 'Nhật Bản' },
      { kanji: '学生', clean_kana: 'がくせい', clean_vietnamese: 'Học sinh' }
    ];
    return [0, 1, 2, 3].map(function (i) {
      const t = safeV[(stage * 4 + i * 3) % safeV.length];
      return { jp: t.kanji || t.clean_kana || t.kana, sub: t.clean_vietnamese || t.vietnamese || '' };
    });
  })();

  const stateRef = useRef({
    running: false,
    paused: false,
    speedMul: 0.85,
    lives: 3,
    score: 0,
    combo: 0,
    round: 0,
    time: 0,
    shake: 0,
    invuln: 0,
    mistakes: [],
    particles: [],
    shockwaves: [],
    texts: [],
    ripples: [],
    sakura: [],
    koiFish: [],
    keys: {},
    pointerX: W / 2,
    pointerY: H / 2,
    isPointerDown: false,
    // 1. FROG
    frogX: W / 2,
    frogY: 438,
    frogStartX: W / 2,
    frogStartY: 438,
    frogTargetX: W / 2,
    frogTargetY: 438,
    frogJumpT: 1,
    frogLane: 0,
    frogCarrying: '',
    frogLanes: [],
    frogShrines: [],
    // 2. SURF
    catLane: 1,
    catX: W / 2,
    catTargetX: W / 2,
    surfItems: [],
    surfSpawnT: 0,
    surfChars: [],
    surfCharIdx: 0,
    // 3. SPACE (Gõ nghĩa tiếng Việt phá thiên thạch!)
    shipAngle: -Math.PI / 2,
    stars: [],
    lasers: [],
    meteors: [],
    spaceQueue: [],
    spaceSpawnT: 0,
    spaceDestroyed: 0,
    // 4. NINJA
    ninjaItems: [],
    ninjaHalves: [],
    ninjaSpawnT: 0,
    slashTrail: [],
    // 5. BALLOON
    balloons: [],
    darts: [],
    // 6. MOLE
    moles: [],
    hammer: null,
    // 7. KANA RAIN
    basketX: W / 2,
    basketTargetX: W / 2,
    rainPetals: [],
    rainSpawnT: 0,
    // Mục tiêu hiện tại
    currentPromptLabel: '',
    currentCorrect: '',
    currentDetail: '',
    currentDistractors: []
  });

  useEffect(function () {
    const game = stateRef.current;
    game.paused = Boolean(paused);
    if (paused) {
      game.keys = {};
      game.isPointerDown = false;
    }
  }, [paused]);

  useEffect(function () {
    stateRef.current.speedMul = speedMul;
  }, [speedMul]);

  useEffect(function () {
    if (typeof onPlayingChange === 'function') onPlayingChange(started);
  }, [started]);

  useEffect(function () {
    if (restartKey > 0) startArcade();
  }, [restartKey]);

  useEffect(function () {
    if (!started || paused || playMode !== 'challenge') return;
    const timer = setInterval(() => setTimeLeft(time => Math.max(0, time - 1)), 1000);
    return () => clearInterval(timer);
  }, [started, paused, playMode, stage]);

  useEffect(function () {
    const gameState = stateRef.current;
    if (!started || paused || playMode !== 'challenge' || timeLeft !== 0 || !gameState.running) return;
    gameState.running = false;
    onLose(stage, 0, gameState.score, gameState.mistakes);
  }, [started, paused, playMode, stage, timeLeft, onLose]);

  function refreshSpaceHints() {
    const s = stateRef.current;
    const activeMeanings = s.meteors.map(function (m) { return m.meaning; });
    setSpaceHints(shuffle(activeMeanings).slice(0, 3));
  }

  function hurtPlayer(x, y, msg, recordMistake, customMistake) {
    const s = stateRef.current;
    if (s.invuln > 0 || !s.running) return;
    sounds.playWrong();
    s.shake = 9;
    s.invuln = 50;
    s.combo = 0;
    s.lives -= 1;
    setCombo(0);
    setLives(s.lives);
    spawnParticles(s.particles, x, y, '#f43f5e', 20);
    if (msg) spawnFloatingText(s.texts, x, y - 16, msg, '#e11d48');

    const mObj = customMistake || (s.currentPromptLabel && s.currentCorrect ? {
      prompt: s.currentPromptLabel,
      correct: s.currentCorrect,
      detail: s.currentDetail || ''
    } : null);

    if (recordMistake !== false && mObj) {
      const exists = s.mistakes.some(function (m) { return m.prompt === mObj.prompt; });
      if (!exists) s.mistakes.push(mObj);
      setFeedbackToast('Ghi nhớ: ' + mObj.prompt + ' = ' + mObj.correct);
      setTimeout(function () { setFeedbackToast(null); }, 3000);
    }

    if (s.lives <= 0) {
      s.running = false;
      setTimeout(function () {
        onLose(stage, 0, s.score, s.mistakes);
      }, 520);
    }
  }

  function rewardScore(x, y, pts, label, learnedText) {
    const s = stateRef.current;
    s.combo += 1;
    const modeBonus = playMode === 'challenge' ? 10 : 0;
    const totalPts = pts + modeBonus + Math.min(s.combo - 1, 5) * 5;
    s.score += totalPts;
    setCombo(s.combo);
    setScore(s.score);
    spawnShockwave(s.shockwaves, x, y, '#f59e0b');
    spawnFloatingText(s.texts, x, y - 18, (label || ('+' + totalPts)) + (s.combo >= 3 ? (' x' + s.combo) : ''), '#d97706');
    const note = learnedText || (s.currentPromptLabel && s.currentCorrect ? (s.currentPromptLabel + ' = ' + s.currentCorrect) : '');
    if (note) {
      setLearnedBanner(note);
      setTimeout(function () { setLearnedBanner(null); }, 2800);
    }
  }

  function completeRound(x, y) {
    const s = stateRef.current;
    sounds.playCorrect();
    rewardScore(x, y, 30, 'CHUẨN!');
    if (s.round + 1 >= totalRounds) {
      s.running = false;
      sounds.playLevelUp();
      setTimeout(function () {
        onWin(stage, s.lives, s.score, s.mistakes);
      }, 620);
    } else {
      s.round += 1;
      setRoundIdx(s.round);
      setupRound(s.round);
    }
  }

  function spawnNextSpaceMeteor(s) {
    if (!s.spaceQueue.length) return;
    const word = s.spaceQueue.shift();
    const lanes = [145, 310, 490, 655];
    const usedXs = s.meteors.map(function (m) { return m.x; });
    let pickX = lanes[Math.floor(Math.random() * lanes.length)];
    for (let i = 0; i < lanes.length; i++) {
      const candidate = lanes[(i + s.spaceDestroyed) % lanes.length];
      if (!usedXs.some(function (ux) { return Math.abs(ux - candidate) < 120; })) {
        pickX = candidate;
        break;
      }
    }
    const jp = word.kanji || word.clean_kana || word.kana || '学校';
    const kana = word.clean_kana || word.kana || '';
    const meaning = word.clean_vietnamese || word.vietnamese || 'Trường học';
    s.meteors.push({
      id: Date.now() + '_' + Math.random(),
      x: pickX,
      y: -36,
      vy: 0.22 + (stage - 1) * 0.015,
      r: 48,
      jp: jp,
      kana: kana,
      meaning: meaning,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.008
    });
    speakJapanese(jp);
    refreshSpaceHints();
  }

  function shootMeteorByAnswer(answerText) {
    const s = stateRef.current;
    if (!s.running || s.paused || gameId !== 'space') return false;
    for (let i = 0; i < s.meteors.length; i++) {
      const m = s.meteors[i];
      if (isMeaningMatch(answerText, m.meaning, m.kana)) {
        s.shipAngle = Math.atan2(m.y - 425, m.x - W / 2);
        s.lasers.push({ x: m.x, y: m.y, life: 1 });
        spawnParticles(s.particles, m.x, m.y, '#0ea5e9', 24);
        spawnParticles(s.particles, m.x, m.y, '#fbbf24', 16);
        sounds.playCorrect();
        speakJapanese(m.jp);
        s.meteors.splice(i, 1);
        s.spaceDestroyed += 1;
        setRoundIdx(s.spaceDestroyed);
        rewardScore(m.x, m.y, 35, m.jp + ' = ' + m.meaning, m.jp + (m.kana && m.kana !== m.jp ? ' (' + m.kana + ')' : '') + ' = ' + m.meaning);
        setTypedAnswer('');

        if (s.spaceDestroyed >= totalRounds) {
          s.running = false;
          sounds.playLevelUp();
          setTimeout(function () {
            onWin(stage, s.lives, s.score, s.mistakes);
          }, 650);
        } else {
          if (s.meteors.length === 0 && s.spaceQueue.length > 0) {
            spawnNextSpaceMeteor(s);
          } else {
            refreshSpaceHints();
          }
        }
        return true;
      }
    }
    return false;
  }

  function pickQuestionData(rIdx) {
    const s = stateRef.current;

    if (gameId === 'kana_rain') {
      const t = KANA_PAIRS[(stage * 4 + rIdx * 3) % KANA_PAIRS.length];
      const dist = shuffle(KANA_PAIRS.filter(function (x) { return x.kana !== t.kana; }))
        .slice(0, 4)
        .map(function (x) { return x.kana; });
      s.currentPromptLabel = t.romaji.toUpperCase();
      s.currentCorrect = t.kana;
      s.currentDetail = 'Cách đọc: ' + t.romaji;
      s.currentDistractors = dist;
      setPromptInfo({ main: t.romaji.toUpperCase(), sub: 'Hứng cánh hoa mang chữ Kana này', speak: t.kana, slots: null, slotIdx: 0 });
      speakJapanese(t.kana);
      return shuffle([t.kana].concat(dist));
    }

    if (gameId === 'frog' || gameId === 'ninja' || gameId === 'mole') {
      const safeKanji = kanjiPool && kanjiPool.length >= 4 ? kanjiPool : [
        { kanji: '日', han_viet: 'NHẬT', meaning: 'Mặt trời' },
        { kanji: '月', han_viet: 'NGUYỆT', meaning: 'Mặt trăng' },
        { kanji: '火', han_viet: 'HỎA', meaning: 'Lửa' },
        { kanji: '水', han_viet: 'THỦY', meaning: 'Nước' }
      ];
      const t = safeKanji[(stage * 3 + rIdx * 2) % safeKanji.length];
      const isKanjiTarget = gameId === 'ninja' || gameId === 'mole';
      const correct = isKanjiTarget ? t.kanji : (t.han_viet || t.meaning);
      const dist = shuffle(safeKanji.filter(function (x) { return x.kanji !== t.kanji; }))
        .slice(0, 3)
        .map(function (x) { return isKanjiTarget ? x.kanji : (x.han_viet || x.meaning); });
      s.currentPromptLabel = isKanjiTarget ? (t.han_viet || t.meaning) : t.kanji;
      s.currentCorrect = correct;
      s.currentDetail = t.kanji + ' (' + (t.han_viet || '') + ') - ' + (t.meaning || '');
      s.currentDistractors = dist;
      s.frogCarrying = t.kanji;
      setPromptInfo({
        main: s.currentPromptLabel,
        sub: isKanjiTarget ? t.meaning : (t.meaning || t.onyomi || ''),
        speak: t.kanji,
        slots: null,
        slotIdx: 0
      });
      speakJapanese(t.kanji);
      return shuffle([correct].concat(dist));
    }

    const safeVocab = vocabPool && vocabPool.length >= 4 ? vocabPool : [
      { kanji: '学校', clean_kana: 'がっこう', clean_vietnamese: 'Trường học' },
      { kanji: '先生', clean_kana: 'せんせい', clean_vietnamese: 'Giáo viên' },
      { kanji: '日本', clean_kana: 'にほん', clean_vietnamese: 'Nhật Bản' },
      { kanji: '学生', clean_kana: 'がくせい', clean_vietnamese: 'Học sinh' },
      { kanji: '友達', clean_kana: 'ともだち', clean_vietnamese: 'Bạn bè' },
      { kanji: '電車', clean_kana: 'でんしゃ', clean_vietnamese: 'Tàu điện' }
    ];
    const t = safeVocab[(stage * 4 + rIdx * 3) % safeVocab.length];

    if (gameId === 'surf') {
      const chars = getCleanKanaChars(t);
      s.surfChars = chars;
      s.surfCharIdx = 0;
      s.currentPromptLabel = t.kanji || t.clean_kana;
      s.currentCorrect = chars[0];
      s.currentDetail = (t.kanji || '') + ' (' + chars.join('') + ') - ' + (t.clean_vietnamese || t.vietnamese || '');
      setPromptInfo({ main: t.kanji || t.clean_kana, sub: t.clean_vietnamese || t.vietnamese || '', speak: t.kanji || t.clean_kana, slots: chars, slotIdx: 0 });
      speakJapanese(t.kanji || t.clean_kana);
      return chars;
    }

    const correct = t.clean_vietnamese || t.vietnamese || t.clean_kana;
    const dist = shuffle(safeVocab.filter(function (x) { return (x.kanji || x.clean_kana) !== (t.kanji || t.clean_kana); }))
      .slice(0, 3)
      .map(function (x) { return x.clean_vietnamese || x.vietnamese || x.clean_kana; });
    s.currentPromptLabel = t.kanji || t.clean_kana || t.kana;
    s.currentCorrect = correct;
    s.currentDetail = (t.clean_kana || t.kana || '') + ' - ' + correct;
    s.currentDistractors = dist;
    setPromptInfo({ main: s.currentPromptLabel, sub: t.clean_kana || t.kana || '', speak: s.currentPromptLabel, slots: null, slotIdx: 0 });
    speakJapanese(s.currentPromptLabel);
    return shuffle([correct].concat(dist));
  }

  function setupRound(rIdx) {
    const s = stateRef.current;

    if (gameId === 'space') {
      const safeVocab = vocabPool && vocabPool.length >= 6 ? vocabPool : [
        { kanji: '学校', clean_kana: 'がっこう', clean_vietnamese: 'Trường học' },
        { kanji: '先生', clean_kana: 'せんせい', clean_vietnamese: 'Giáo viên' },
        { kanji: '日本', clean_kana: 'にほん', clean_vietnamese: 'Nhật Bản' },
        { kanji: '学生', clean_kana: 'がくせい', clean_vietnamese: 'Học sinh' },
        { kanji: '友達', clean_kana: 'ともだち', clean_vietnamese: 'Bạn bè' },
        { kanji: '電車', clean_kana: 'でんしゃ', clean_vietnamese: 'Tàu điện' }
      ];
      s.meteors = [];
      s.lasers = [];
      s.spaceDestroyed = 0;
      s.spaceQueue = shuffle(safeVocab).slice(0, totalRounds);
      s.spaceSpawnT = 220;
      setPromptInfo({ main: 'Gõ nghĩa tiếng Việt', sub: 'Phá hủy từng thiên thạch đang rơi xuống', speak: '', slots: null, slotIdx: 0 });
      spawnNextSpaceMeteor(s);
      setTimeout(function () {
        if (inputRef.current) inputRef.current.focus();
      }, 120);
      return;
    }

    const opts = pickQuestionData(rIdx);
    const stageBoost = 1 + (stage - 1) * 0.03;

    if (gameId === 'frog') {
      s.frogLane = 0;
      s.frogX = W / 2; s.frogY = 438;
      s.frogStartX = W / 2; s.frogStartY = 438;
      s.frogTargetX = W / 2; s.frogTargetY = 438;
      s.frogJumpT = 1;
      const shrineXs = [130, 310, 490, 670];
      s.frogShrines = opts.map(function (txt, i) {
        return { x: shrineXs[i], y: 58, text: txt, isCorrect: txt === s.currentCorrect };
      });
      // Tốc độ êm dịu, lá sen rộng rãi dễ nhảy
      const laneDefs = [
        { y: 342, dir: 1, spd: 0.42 * stageBoost, count: 4, hasMine: false },
        { y: 248, dir: -1, spd: 0.52 * stageBoost, count: 4, hasMine: true },
        { y: 154, dir: 1, spd: 0.46 * stageBoost, count: 4, hasMine: true }
      ];
      s.frogLanes = laneDefs.map(function (ld, li) {
        const pads = [];
        const gap = (W + 170) / ld.count;
        for (let k = 0; k < ld.count; k++) {
          const isMine = ld.hasMine && k === 2;
          pads.push({ x: k * gap, y: ld.y, w: isMine ? 40 : 132, vx: ld.dir * ld.spd, isMine: isMine, phase: k * 1.2 + li });
        }
        return { y: ld.y, pads: pads };
      });
    } else if (gameId === 'surf') {
      s.surfItems = [];
      s.surfSpawnT = 40;
    } else if (gameId === 'ninja') {
      s.ninjaItems = [];
      s.ninjaHalves = [];
      s.ninjaSpawnT = 20;
    } else if (gameId === 'balloon') {
      s.balloons = [];
      s.darts = [];
      const colors = ['#f43f5e', '#f59e0b', '#0ea5e9', '#10b981'];
      opts.forEach(function (txt, i) {
        s.balloons.push({
          x: 130 + i * 180,
          baseX: 130 + i * 180,
          y: 445 + i * 34,
          vy: (0.36 + (i % 2) * 0.08) * stageBoost,
          color: colors[i % 4],
          phase: i * 1.3,
          text: txt,
          isCorrect: txt === s.currentCorrect,
          isBomb: false
        });
      });
      s.balloons.push({ x: 400, baseX: 400, y: 525, vy: 0.48 * stageBoost, color: '#334155', phase: 2.1, text: '', isCorrect: false, isBomb: true });
    } else if (gameId === 'mole') {
      const holeCoords = [
        { x: 185, y: 215 }, { x: 400, y: 215 }, { x: 615, y: 215 },
        { x: 185, y: 368 }, { x: 400, y: 368 }, { x: 615, y: 368 }
      ];
      s.moles = holeCoords.map(function (hc, i) {
        return { x: hc.x, y: hc.y, pop: 0, targetPop: 0, timer: 25 + i * 20, text: '', isCorrect: false, isBomb: false };
      });
    } else if (gameId === 'kana_rain') {
      s.rainPetals = [];
      s.rainSpawnT = 22;
    }
  }

  function startArcade() {
    sounds.playFlip();
    const s = stateRef.current;
    s.running = true;
    s.lives = 3;
    s.score = 0;
    s.combo = 0;
    s.round = 0;
    s.time = 0;
    s.shake = 0;
    s.invuln = 0;
    s.mistakes = [];
    s.particles = [];
    s.shockwaves = [];
    s.texts = [];
    s.ripples = [];
    s.slashTrail = [];
    s.catLane = 1; s.catX = W / 2; s.catTargetX = W / 2;
    s.basketX = W / 2; s.basketTargetX = W / 2;
    s.sakura = Array.from({ length: 16 }, function () {
      return { x: Math.random() * W, y: Math.random() * H, r: 4 + Math.random() * 4, vx: 0.2 + Math.random() * 0.3, vy: 0.28 + Math.random() * 0.35, phase: Math.random() * Math.PI * 2 };
    });
    s.koiFish = [
      { x: 160, y: 200, vx: 0.45, color: '#fb923c' },
      { x: 620, y: 310, vx: -0.38, color: '#f43f5e' }
    ];
    s.stars = Array.from({ length: 40 }, function () {
      return { x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2, spd: 0.15 + Math.random() * 0.45 };
    });

    setLives(3);
    setScore(0);
    setCombo(0);
    setRoundIdx(0);
    setTimeLeft(120);
    setTypedAnswer('');
    setFeedbackToast(null);
    setStarted(true);
    setupRound(0);
  }

  function moveFrog(dx, dy) {
    const s = stateRef.current;
    if (!s.running || s.paused || s.frogJumpT < 0.85) return;
    const laneYs = [438, 342, 248, 154, 58];
    const nextLane = Math.max(0, Math.min(4, s.frogLane - dy));
    let nextX = Math.max(45, Math.min(W - 45, s.frogX + dx * 95));
    const nextY = laneYs[nextLane];

    if (nextLane === 4 && dy === 1) {
      let best = s.frogShrines[0];
      let bestDist = 9999;
      s.frogShrines.forEach(function (sh) {
        const d = Math.abs(sh.x - nextX);
        if (d < bestDist) { bestDist = d; best = sh; }
      });
      if (best) nextX = best.x;
    }

    s.frogStartX = s.frogX;
    s.frogStartY = s.frogY;
    s.frogTargetX = nextX;
    s.frogTargetY = nextY;
    s.frogLane = nextLane;
    s.frogJumpT = 0;
    sounds.playFlip();
    s.ripples.push({ x: nextX, y: nextY, r: 16, alpha: 0.85 });
  }

  useEffect(function () {
    if (!started || gameId === 'space') return;
    function onKeyDown(e) {
      if (e.target?.closest?.('input, textarea, select, [contenteditable=true]')) return;
      const s = stateRef.current;
      if (!s.running || s.paused) return;
      s.keys[e.key] = true;

      if (gameId === 'surf') {
        const laneCenters = [W * 0.2, W * 0.5, W * 0.8];
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          s.catLane = Math.max(0, s.catLane - 1);
          s.catTargetX = laneCenters[s.catLane];
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          s.catLane = Math.min(2, s.catLane + 1);
          s.catTargetX = laneCenters[s.catLane];
        }
      } else if (gameId === 'frog') {
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); moveFrog(0, 1); }
        else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); moveFrog(0, -1); }
        else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); moveFrog(-1, 0); }
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); moveFrog(1, 0); }
      }
    }
    function onKeyUp(e) { stateRef.current.keys[e.key] = false; }
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return function () {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [started, gameId]);

  useEffect(function () {
    if (!started) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let rafId = 0;

    // Game movement is authored in 60 Hz steps.
    const frameDuration = 1000 / 60;
    let lastFrame;
    function loop(now) {
      rafId = requestAnimationFrame(loop);
      if (lastFrame !== undefined) {
        const elapsed = now - lastFrame;
        if (elapsed < frameDuration - 0.2) return;
        lastFrame = now - Math.max(0, elapsed - frameDuration) % frameDuration;
      } else {
        lastFrame = now;
      }
      const s = stateRef.current;
      const active = s.running && !s.paused;
      const spd = s.speedMul;

      if (active) {
        s.time += 1;
        if (s.invuln > 0) s.invuln -= 1;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.save();
      if (s.shake > 0 && active) {
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
        s.shake *= 0.85;
        if (s.shake < 0.4) s.shake = 0;
      }

      // ═══════════════ 1. ẾCH QUA SÔNG (HỒ SEN CÁ KOI SÁNG ĐẸP) ═══════════════
      if (gameId === 'frog') {
        const waterG = ctx.createLinearGradient(0, 95, 0, 405);
        waterG.addColorStop(0, '#7dd3fc');
        waterG.addColorStop(0.5, '#38bdf8');
        waterG.addColorStop(1, '#22d3ee');
        ctx.fillStyle = waterG;
        ctx.fillRect(0, 0, W, H);

        // Cá Koi bơi nhẹ dưới mặt nước trong veo
        s.koiFish.forEach(function (kf) {
          if (active) {
            kf.x += kf.vx;
            if (kf.x > W + 50) kf.x = -50;
            if (kf.x < -50) kf.x = W + 50;
          }
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.translate(kf.x, kf.y);
          if (kf.vx < 0) ctx.scale(-1, 1);
          ctx.fillStyle = kf.color;
          ctx.beginPath();
          ctx.ellipse(0, 0, 22, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-20, 0); ctx.lineTo(-32, -8); ctx.lineTo(-32, 8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        for (let wy = 120; wy < 395; wy += 48) {
          ctx.beginPath();
          for (let wx = 0; wx <= W; wx += 40) {
            const off = Math.sin((wx + s.time * 0.9) * 0.03 + wy) * 3.5;
            if (wx === 0) ctx.moveTo(wx, wy + off);
            else ctx.lineTo(wx, wy + off);
          }
          ctx.stroke();
        }

        ctx.fillStyle = '#86efac';
        ctx.fillRect(0, 0, W, 102);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(0, 96, W, 6);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(0, 396, W, 84);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(0, 394, W, 6);

        s.frogShrines.forEach(function (sh) {
          ctx.save();
          ctx.translate(sh.x, sh.y);
          drawRoundedBox(ctx, -64, -28, 128, 56, 12);
          ctx.fillStyle = '#fffbeb';
          ctx.fill();
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.moveTo(-72, -24); ctx.lineTo(0, -40); ctx.lineTo(72, -24);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.font = '800 16px "Be Vietnam Pro", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sh.text, 0, 4);
          ctx.restore();
        });

        for (let ri = s.ripples.length - 1; ri >= 0; ri--) {
          const rp = s.ripples[ri];
          if (active) { rp.r += 1.2; rp.alpha -= 0.025; }
          if (rp.alpha <= 0) { s.ripples.splice(ri, 1); continue; }
          ctx.strokeStyle = 'rgba(255,255,255,' + rp.alpha + ')';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        s.frogLanes.forEach(function (lane) {
          lane.pads.forEach(function (pad) {
            if (active) {
              pad.x += pad.vx * spd;
              if (pad.vx > 0 && pad.x > W + 95) pad.x = -95;
              if (pad.vx < 0 && pad.x < -95) pad.x = W + 95;
            }
            ctx.save();
            ctx.translate(pad.x, pad.y);
            if (pad.isMine) {
              drawBomb(ctx, 0, 0, 20, s.time);
            } else {
              ctx.fillStyle = 'rgba(14, 116, 144, 0.2)';
              ctx.beginPath();
              ctx.ellipse(0, 7, pad.w / 2, 26, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#22c55e';
              ctx.strokeStyle = '#15803d';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(0, 0, pad.w / 2, 25, 0, 0.25, Math.PI * 2 - 0.12);
              ctx.lineTo(0, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
            }
            ctx.restore();
          });
        });

        if (active && s.frogJumpT < 1) {
          s.frogJumpT = Math.min(1, s.frogJumpT + 0.085);
          s.frogX = s.frogStartX + (s.frogTargetX - s.frogStartX) * s.frogJumpT;
          s.frogY = s.frogStartY + (s.frogTargetY - s.frogStartY) * s.frogJumpT;
          if (s.frogJumpT === 1) {
            if (s.frogLane >= 1 && s.frogLane <= 3) {
              const lane = s.frogLanes[s.frogLane - 1];
              let landedPad = null;
              for (let pi = 0; pi < lane.pads.length; pi++) {
                const pd = lane.pads[pi];
                if (Math.abs(s.frogX - pd.x) <= pd.w / 2 + 18) { landedPad = pd; break; }
              }
              if (!landedPad) { hurtPlayer(s.frogX, s.frogY, 'RƠI XUỐNG NƯỚC!', false); s.frogLane = 0; s.frogX = W / 2; s.frogY = 438; }
              else if (landedPad.isMine) { hurtPlayer(s.frogX, s.frogY, 'TRÚNG THỦY LÔI!', false); s.frogLane = 0; s.frogX = W / 2; s.frogY = 438; }
            } else if (s.frogLane === 4) {
              let hitShrine = null;
              s.frogShrines.forEach(function (sh) { if (Math.abs(s.frogX - sh.x) <= 74) hitShrine = sh; });
              if (hitShrine && hitShrine.isCorrect) { spawnParticles(s.particles, hitShrine.x, hitShrine.y, '#f59e0b', 24); completeRound(hitShrine.x, hitShrine.y); }
              else { hurtPlayer(s.frogX, s.frogY, 'SAI ĐỀN SEN!', true); s.frogLane = 0; s.frogX = W / 2; s.frogY = 438; }
            }
          }
        } else if (active && s.frogLane >= 1 && s.frogLane <= 3) {
          const lane = s.frogLanes[s.frogLane - 1];
          let riding = null;
          for (let pi = 0; pi < lane.pads.length; pi++) {
            const pd = lane.pads[pi];
            if (!pd.isMine && Math.abs(s.frogX - pd.x) <= pd.w / 2 + 20) { riding = pd; break; }
          }
          if (riding) {
            s.frogX += riding.vx * spd;
            if (s.frogX < 18 || s.frogX > W - 18) { hurtPlayer(Math.max(30, Math.min(W - 30, s.frogX)), s.frogY, 'TRÔI KHỎI SÔNG!', false); s.frogLane = 0; s.frogX = W / 2; s.frogY = 438; }
          } else { hurtPlayer(s.frogX, s.frogY, 'RƠI XUỐNG NƯỚC!', false); s.frogLane = 0; s.frogX = W / 2; s.frogY = 438; }
        }

        const arcH = Math.sin(s.frogJumpT * Math.PI) * 30;
        const fScale = 1 + Math.sin(s.frogJumpT * Math.PI) * 0.25;
        ctx.save();
        ctx.translate(s.frogX, s.frogY - arcH);
        ctx.scale(fScale, fScale);
        if (s.invuln > 0 && Math.floor(s.invuln / 4) % 2 === 0) ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#84cc16';
        ctx.strokeStyle = '#365314';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 4, 24, 19, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        [-12, 12].forEach(function (ex) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex, -13, 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(ex, -13, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
        if (s.frogCarrying) {
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#d97706';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 5, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#78350f';
          ctx.font = '900 16px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(s.frogCarrying, 0, 6);
        }
        ctx.restore();
      }

      // ═══════════════ 2. LƯỚT SÓNG KANA (NHỊP ĐỘ CHẬM RÃI DỄ NHÌN) ═══════════════
      else if (gameId === 'surf') {
        const skyG = ctx.createLinearGradient(0, 0, 0, 155);
        skyG.addColorStop(0, '#bae6fd');
        skyG.addColorStop(0.65, '#ffedd5');
        skyG.addColorStop(1, '#fed7aa');
        ctx.fillStyle = skyG;
        ctx.fillRect(0, 0, W, 155);

        drawMtFuji(ctx, W * 0.25, 155, 220, 82, 0.55);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(W * 0.68, 152, 34, Math.PI, Math.PI * 2);
        ctx.fill();

        const seaG = ctx.createLinearGradient(0, 155, 0, H);
        seaG.addColorStop(0, '#5eead4');
        seaG.addColorStop(0.55, '#14b8a6');
        seaG.addColorStop(1, '#0d9488');
        ctx.fillStyle = seaG;
        ctx.fillRect(0, 155, W, H - 155);

        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 2;
        const wOff = (s.time * 1.5 * spd) % 44;
        for (let wy = 155 + wOff; wy < H; wy += 44) {
          ctx.beginPath();
          for (let wx = 0; wx <= W; wx += 45) {
            ctx.lineTo(wx, wy + Math.sin(wx * 0.04 + s.time * 0.04) * 3);
          }
          ctx.stroke();
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.setLineDash([10, 10]);
        [W * 0.35, W * 0.65].forEach(function (lx) {
          ctx.beginPath();
          ctx.moveTo(lx, 155); ctx.lineTo(lx, H);
          ctx.stroke();
        });
        ctx.setLineDash([]);

        const laneXs = [W * 0.2, W * 0.5, W * 0.8];
        if (active) {
          s.surfSpawnT -= 1;
          if (s.surfSpawnT <= 0) {
            s.surfSpawnT = Math.round(Math.max(105, 132 - stage * 2) / spd);
            const neededChar = s.surfChars[s.surfCharIdx] || 'あ';
            const fakeChars = ['あ', 'い', 'う', 'え', 'お', 'か', 'き', 'く', 'さ', 'し', 'た', 'な', 'は', 'ま', 'ら'].filter(function (c) { return c !== neededChar; });
            const lanesOrder = shuffle([0, 1, 2]);
            s.surfItems.push({ lane: lanesOrder[0], y: 155, type: 'coin', char: neededChar, isTarget: true });
            s.surfItems.push({ lane: lanesOrder[1], y: 155, type: 'rock', char: '', isTarget: false });
            if (Math.random() < 0.45) {
              s.surfItems.push({ lane: lanesOrder[2], y: 155, type: 'coin', char: fakeChars[Math.floor(Math.random() * fakeChars.length)], isTarget: false });
            }
          }
        }

        const itemSpd = (1.35 + stage * 0.07) * spd;
        for (let i = s.surfItems.length - 1; i >= 0; i--) {
          const it = s.surfItems[i];
          if (active) it.y += itemSpd;
          const sc = Math.max(0.45, (it.y - 135) / 260);
          const ix = laneXs[it.lane];

          ctx.save();
          ctx.translate(ix, it.y);
          ctx.scale(sc, sc);
          if (it.type === 'rock') {
            ctx.fillStyle = 'rgba(255,255,255,0.55)';
            ctx.beginPath();
            ctx.ellipse(0, 18, 42, 12, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#475569';
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-34, 16); ctx.lineTo(-16, -24); ctx.lineTo(4, -10); ctx.lineTo(18, -30); ctx.lineTo(34, 16);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillStyle = it.isTarget ? '#fef08a' : '#f1f5f9';
            ctx.strokeStyle = it.isTarget ? '#d97706' : '#64748b';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 0, 32, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.font = '900 28px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(it.char, 0, 2);
          }
          ctx.restore();

          if (active && it.y >= 375 && it.y <= 432 && Math.abs(ix - s.catX) < 55) {
            s.surfItems.splice(i, 1);
            if (it.type === 'rock') hurtPlayer(s.catX, 405, 'ĐÂM ĐÁ NGẦM!', false);
            else if (it.isTarget) {
              sounds.playCorrect();
              spawnParticles(s.particles, s.catX, 400, '#facc15', 18);
              s.surfCharIdx += 1;
              setPromptInfo(function (prev) { return Object.assign({}, prev, { slotIdx: s.surfCharIdx }); });
              if (s.surfCharIdx >= s.surfChars.length) completeRound(s.catX, 395);
              else { rewardScore(s.catX, 395, 15, '+' + it.char); s.currentCorrect = s.surfChars[s.surfCharIdx]; }
            } else hurtPlayer(s.catX, 405, 'SAI CHỮ KANA!', true);
            continue;
          }
          if (it.y > H + 50) s.surfItems.splice(i, 1);
        }

        if (active) s.catX += (s.catTargetX - s.catX) * 0.18;
        const catTilt = (s.catTargetX - s.catX) * 0.004;
        ctx.save();
        ctx.translate(s.catX, 410 + Math.sin(s.time * 0.12) * 3);
        ctx.rotate(catTilt);
        if (s.invuln > 0 && Math.floor(s.invuln / 4) % 2 === 0) ctx.globalAlpha = 0.4;
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.ellipse(0, 26, 28, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb923c';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 16, 36, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -8, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-14, -18); ctx.lineTo(-9, -31); ctx.lineTo(-2, -21);
        ctx.moveTo(14, -18); ctx.lineTo(9, -31); ctx.lineTo(2, -21);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-6, -9, 2.5, 0, Math.PI * 2);
        ctx.arc(6, -9, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ═══════════════ 3. PHÒNG THỦ VŨ TRỤ — GÕ NGHĨA TIẾNG VIỆT PHÁ THIÊN THẠCH ═══════════════
      else if (gameId === 'space') {
        const spG = ctx.createLinearGradient(0, 0, 0, H);
        spG.addColorStop(0, '#dbeafe');
        spG.addColorStop(0.5, '#ede9fe');
        spG.addColorStop(1, '#fce7f3');
        ctx.fillStyle = spG;
        ctx.fillRect(0, 0, W, H);

        // Hành tinh & quỹ đạo sáng pastel
        ctx.save();
        ctx.fillStyle = 'rgba(165, 180, 252, 0.35)';
        ctx.beginPath();
        ctx.arc(110, 95, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.25)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(110, 95, 68, 15, -0.3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(249, 168, 212, 0.38)';
        ctx.beginPath();
        ctx.arc(695, 115, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Sao lấp lánh
        ctx.fillStyle = '#6366f1';
        s.stars.forEach(function (st) {
          if (active) {
            st.y += st.spd * spd;
            if (st.y > H) { st.y = 0; st.x = Math.random() * W; }
          }
          ctx.globalAlpha = 0.22 + (st.r / 3) * 0.38;
          ctx.beginPath();
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;

        // Vòm lá chắn Trái Đất xanh ngọc ở đáy
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.beginPath();
        ctx.arc(W / 2, H + 215, 270, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(14, 165, 233, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(W / 2, H + 215, 272, Math.PI, Math.PI * 2);
        ctx.stroke();

        // Sinh thêm thiên thạch từ từ (tối đa 2 thiên thạch cùng lúc để người chơi kịp đọc và gõ)
        if (active && s.spaceQueue.length > 0 && s.meteors.length < 2) {
          s.spaceSpawnT -= 1;
          if (s.spaceSpawnT <= 0) {
            s.spaceSpawnT = Math.round(240 / spd);
            spawnNextSpaceMeteor(s);
          }
        }

        // Tia laser năng lượng bắn trúng thiên thạch
        for (let li = s.lasers.length - 1; li >= 0; li--) {
          const lz = s.lasers[li];
          if (active) lz.life -= 0.06;
          if (lz.life <= 0) { s.lasers.splice(li, 1); continue; }
          ctx.strokeStyle = 'rgba(14, 165, 233,' + lz.life + ')';
          ctx.lineWidth = 10 * lz.life;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(W / 2, 422);
          ctx.lineTo(lz.x, lz.y);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,' + lz.life + ')';
          ctx.lineWidth = 4 * lz.life;
          ctx.stroke();
        }

        // Cập nhật & vẽ các thiên thạch mang CHỮ NHẬT rơi chậm rãi
        for (let mi = s.meteors.length - 1; mi >= 0; mi--) {
          const m = s.meteors[mi];
          if (active) {
            m.y += m.vy * spd;
            m.rot += m.vRot;
          }
          if (active && m.y >= 402) {
            s.meteors.splice(mi, 1);
            hurtPlayer(m.x, 405, m.jp + ' = ' + m.meaning, true, {
              prompt: m.jp + (m.kana ? ' (' + m.kana + ')' : ''),
              correct: m.meaning,
              detail: 'Thiên thạch đã chạm lá chắn!'
            });
            if (s.lives > 0) {
              s.spaceQueue.push({ kanji: m.jp, clean_kana: m.kana, clean_vietnamese: m.meaning });
              if (s.meteors.length === 0) spawnNextSpaceMeteor(s);
              else refreshSpaceHints();
            }
            continue;
          }

          ctx.save();
          ctx.translate(m.x, m.y);
          // Đuôi sao chổi màu cam đào rực rỡ
          const tailG = ctx.createLinearGradient(0, -10, 0, -95);
          tailG.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
          tailG.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = tailG;
          ctx.beginPath();
          ctx.moveTo(-34, -10);
          ctx.lineTo(0, -95);
          ctx.lineTo(34, -10);
          ctx.closePath();
          ctx.fill();

          // Vòng ngắm khóa mục tiêu xoay nhẹ quanh thiên thạch gần lá chắn nhất
          if (mi === 0) {
            ctx.save();
            ctx.rotate(s.time * 0.03);
            ctx.strokeStyle = 'rgba(219, 39, 119, 0.55)';
            ctx.lineWidth = 2;
            ctx.setLineDash([10, 8]);
            ctx.beginPath();
            ctx.arc(0, 0, m.r + 12, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          // Khối đá thiên thạch đa giác tự nhiên có hố va chạm & bóng sáng
          ctx.save();
          ctx.rotate(m.rot);
          const rockG = ctx.createRadialGradient(-14, -14, 6, 0, 0, m.r);
          rockG.addColorStop(0, '#fed7aa');
          rockG.addColorStop(0.55, '#f97316');
          rockG.addColorStop(1, '#c2410c');
          ctx.fillStyle = rockG;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Hố thiên thạch
          ctx.fillStyle = 'rgba(154, 52, 18, 0.25)';
          ctx.beginPath(); ctx.arc(-18, -16, 9, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(20, 14, 7, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          // Thẻ chữ Nhật nổi bật sắc nét gắn trên thiên thạch (Kanji + Furigana)
          drawRoundedBox(ctx, -64, -24, 128, 48, 12);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
          ctx.fill();
          ctx.strokeStyle = '#6366f1';
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.fillStyle = '#0f172a';
          ctx.font = '900 21px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(m.jp, 0, m.kana && m.kana !== m.jp ? -6 : 1);

          if (m.kana && m.kana !== m.jp) {
            ctx.fillStyle = '#db2777';
            ctx.font = '700 12px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
            ctx.fillText(m.kana, 0, 13);
          }
          ctx.restore();
        }

        // Phi thuyền phòng thủ ở đáy xoay nòng pháo hướng tới mục tiêu
        ctx.save();
        ctx.translate(W / 2, 428);
        ctx.rotate(s.shipAngle + Math.PI / 2);
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -30);
        ctx.lineTo(24, 18);
        ctx.lineTo(0, 8);
        ctx.lineTo(-24, 18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(0, -4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ═══════════════ 4. NINJA CHÉM CHỮ (BÌNH MINH PHÚ SĨ CHẬM RÃI) ═══════════════
      else if (gameId === 'ninja') {
        const ng = ctx.createLinearGradient(0, 0, 0, H);
        ng.addColorStop(0, '#fdf2f8');
        ng.addColorStop(0.55, '#ffe4e6');
        ng.addColorStop(1, '#fef3c7');
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, W, H);

        ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
        ctx.beginPath();
        ctx.arc(640, 115, 58, 0, Math.PI * 2);
        ctx.fill();
        drawMtFuji(ctx, 400, H, 520, 210, 0.42);
        drawSakuraPetals(ctx, s.sakura, active);

        if (active) {
          s.ninjaSpawnT -= 1;
          if (s.ninjaSpawnT <= 0 && s.ninjaItems.length === 0) {
            s.ninjaSpawnT = 30;
            const opts = shuffle([s.currentCorrect].concat(s.currentDistractors.slice(0, 2)));
            opts.forEach(function (txt, i) {
              s.ninjaItems.push({
                x: 170 + i * 215 + (Math.random() - 0.5) * 30,
                y: 495 + i * 24,
                vx: (i === 0 ? 0.7 : i === 2 ? -0.7 : (Math.random() - 0.5) * 0.8) * spd,
                vy: -(7.1 + Math.random() * 0.7) * Math.sqrt(spd),
                rot: 0,
                vRot: (Math.random() - 0.5) * 0.04,
                text: txt,
                isCorrect: txt === s.currentCorrect,
                isBomb: false
              });
            });
            s.ninjaItems.push({
              x: 240 + Math.random() * 320,
              y: 525,
              vx: (Math.random() - 0.5) * 1.1 * spd,
              vy: -(7.2 + Math.random() * 0.6) * Math.sqrt(spd),
              rot: 0,
              vRot: 0.03,
              text: '',
              isCorrect: false,
              isBomb: true
            });
          }
        }

        for (let i = s.ninjaItems.length - 1; i >= 0; i--) {
          const f = s.ninjaItems[i];
          if (active) { f.x += f.vx; f.y += f.vy; f.vy += 0.072 * spd; f.rot += f.vRot; }
          if (f.isBomb) drawBomb(ctx, f.x, f.y, 26, s.time);
          else {
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rot);
            drawRoundedBox(ctx, -38, -38, 76, 76, 12);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.strokeStyle = '#db2777';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = '#0f172a';
            ctx.font = '900 36px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(f.text, 0, 2);
            ctx.restore();
          }
          if (f.y > H + 90) s.ninjaItems.splice(i, 1);
        }

        for (let hi = s.ninjaHalves.length - 1; hi >= 0; hi--) {
          const h = s.ninjaHalves[hi];
          if (active) { h.x += h.vx; h.y += h.vy; h.vy += 0.14; h.rot += h.vRot; h.life -= 0.025; }
          if (h.life <= 0) { s.ninjaHalves.splice(hi, 1); continue; }
          ctx.save();
          ctx.globalAlpha = h.life;
          ctx.translate(h.x, h.y);
          ctx.rotate(h.rot);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#db2777';
          ctx.lineWidth = 2.5;
          ctx.fillRect(-36, h.side < 0 ? -36 : 0, 72, 34);
          ctx.strokeRect(-36, h.side < 0 ? -36 : 0, 72, 34);
          ctx.restore();
        }

        if (s.slashTrail.length > 1) {
          ctx.strokeStyle = '#db2777';
          ctx.lineWidth = 7;
          ctx.lineCap = 'round';
          ctx.beginPath();
          s.slashTrail.forEach(function (pt, idx) {
            if (idx === 0) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          });
          ctx.stroke();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          if (active) s.slashTrail.shift();
        }
      }

      // ═══════════════ 5. BÓNG BAY LỄ HỘI ═══════════════
      else if (gameId === 'balloon') {
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#bae6fd');
        bg.addColorStop(1, '#f8fafc');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        drawSakuraPetals(ctx, s.sakura, active);

        for (let di = s.darts.length - 1; di >= 0; di--) {
          const d = s.darts[di];
          if (active) { d.x += d.vx; d.y += d.vy; }
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(Math.atan2(d.vy, d.vx));
          ctx.fillStyle = '#e11d48';
          ctx.beginPath();
          ctx.moveTo(14, 0); ctx.lineTo(-10, -6); ctx.lineTo(-10, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          let popped = false;
          for (let bi = s.balloons.length - 1; bi >= 0; bi--) {
            const b = s.balloons[bi];
            if (Math.hypot(d.x - b.x, d.y - b.y) <= (b.isBomb ? 34 : 48)) {
              popped = true;
              s.balloons.splice(bi, 1);
              if (b.isBomb) hurtPlayer(b.x, b.y, 'BÓNG BOM!', false);
              else if (b.isCorrect) { spawnParticles(s.particles, b.x, b.y, b.color, 24); completeRound(b.x, b.y); }
              else hurtPlayer(b.x, b.y, 'SAI NGHĨA!', true);
              break;
            }
          }
          if (popped || d.x < -20 || d.x > W + 20 || d.y < -20) s.darts.splice(di, 1);
        }

        let escapedTarget = false;
        for (let bi = s.balloons.length - 1; bi >= 0; bi--) {
          const b = s.balloons[bi];
          if (active) { b.y -= b.vy * spd; b.x = b.baseX + Math.sin(s.time * 0.025 + b.phase) * 16; }
          if (b.y < -55) { if (b.isCorrect && active) escapedTarget = true; s.balloons.splice(bi, 1); continue; }
          if (b.isBomb) drawBomb(ctx, b.x, b.y, 26, s.time);
          else {
            ctx.strokeStyle = 'rgba(71,85,105,0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(b.x, b.y + 48);
            ctx.quadraticCurveTo(b.x + Math.sin(s.time * 0.07 + b.phase) * 12, b.y + 74, b.x, b.y + 96);
            ctx.stroke();
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.ellipse(b.x, b.y, 46, 52, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,0.34)';
            ctx.beginPath();
            ctx.ellipse(b.x - 15, b.y - 17, 10, 16, -0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = '800 13px "Be Vietnam Pro", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const safeTxt = String(b.text || '');
            const txt = safeTxt.length > 13 ? safeTxt.slice(0, 12) + '..' : safeTxt;
            ctx.fillText(txt, b.x, b.y);
          }
        }
        if (escapedTarget) { hurtPlayer(W / 2, 80, 'BÓNG BAY THOÁT!', true); if (s.lives > 0) setupRound(s.round); }

        ctx.save();
        ctx.strokeStyle = 'rgba(225, 29, 72, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.pointerX, s.pointerY, 16, 0, Math.PI * 2);
        ctx.moveTo(s.pointerX - 22, s.pointerY); ctx.lineTo(s.pointerX + 22, s.pointerY);
        ctx.moveTo(s.pointerX, s.pointerY - 22); ctx.lineTo(s.pointerX, s.pointerY + 22);
        ctx.stroke();
        ctx.restore();
      }

      // ═══════════════ 6. ĐẬP CHUỘT KANJI ═══════════════
      else if (gameId === 'mole') {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(0, 0, W, 115);
        drawMtFuji(ctx, 640, 115, 240, 82, 0.5);
        const cg = ctx.createLinearGradient(0, 105, 0, H);
        cg.addColorStop(0, '#bbf7d0');
        cg.addColorStop(1, '#4ade80');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 105, W, H - 105);

        if (active) {
          let hasCorrectUp = s.moles.some(function (m) { return m.targetPop === 1 && m.isCorrect; });
          s.moles.forEach(function (m) {
            m.timer -= spd;
            if (m.timer <= 0) {
              if (m.targetPop === 1) { m.targetPop = 0; m.timer = 50 + Math.floor(Math.random() * 45); }
              else {
                m.targetPop = 1;
                m.timer = Math.max(135, 200 - stage * 5) + Math.floor(Math.random() * 45);
                const r = Math.random();
                if (!hasCorrectUp && r < 0.52) { m.text = s.currentCorrect; m.isCorrect = true; m.isBomb = false; hasCorrectUp = true; }
                else if (r < 0.72) { m.text = ''; m.isCorrect = false; m.isBomb = true; }
                else {
                  const dList = s.currentDistractors.length ? s.currentDistractors : ['日', '月', '火'];
                  m.text = dList[Math.floor(Math.random() * dList.length)];
                  m.isCorrect = false; m.isBomb = false;
                }
              }
            }
          });
        }

        s.moles.forEach(function (m) {
          if (active) m.pop += (m.targetPop - m.pop) * 0.14;
          ctx.fillStyle = '#78350f';
          ctx.beginPath();
          ctx.ellipse(m.x, m.y, 64, 22, 0, 0, Math.PI * 2);
          ctx.fill();

          if (m.pop > 0.05 && (m.text || m.isBomb)) {
            const lift = m.pop * 74;
            ctx.save();
            ctx.beginPath();
            ctx.rect(m.x - 66, m.y - 115, 132, 117);
            ctx.clip();
            if (m.isBomb) drawBomb(ctx, m.x, m.y - lift + 36, 27, s.time);
            else {
              ctx.fillStyle = '#b45309';
              ctx.strokeStyle = '#78350f';
              ctx.lineWidth = 3;
              drawRoundedBox(ctx, m.x - 42, m.y - lift, 84, 88, 36);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#0f172a';
              ctx.beginPath();
              ctx.arc(m.x - 14, m.y - lift + 22, 3.5, 0, Math.PI * 2);
              ctx.arc(m.x + 14, m.y - lift + 22, 3.5, 0, Math.PI * 2);
              ctx.fill();
              drawRoundedBox(ctx, m.x - 26, m.y - lift + 32, 52, 36, 6);
              ctx.fillStyle = '#ffffff';
              ctx.fill();
              ctx.fillStyle = '#0f172a';
              ctx.font = '900 26px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(m.text, m.x, m.y - lift + 51);
            }
            ctx.restore();
          }

          ctx.strokeStyle = '#15803d';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(m.x, m.y + 4, 66, 20, 0, 0.1, Math.PI - 0.1);
          ctx.stroke();
        });

        if (s.hammer && s.hammer.life > 0) {
          if (active) s.hammer.life -= 0.08;
          ctx.save();
          ctx.translate(s.hammer.x + 24, s.hammer.y - 26);
          ctx.rotate(-0.9 + (1 - s.hammer.life) * 1.1);
          ctx.fillStyle = '#d97706';
          ctx.fillRect(-5, 0, 10, 48);
          ctx.fillStyle = '#ef4444';
          drawRoundedBox(ctx, -28, -22, 56, 26, 6);
          ctx.fill();
          ctx.restore();
        }
      }

      // ═══════════════ 7. MƯA HOA ANH ĐÀO KANA ═══════════════
      else if (gameId === 'kana_rain') {
        const rg = ctx.createLinearGradient(0, 0, 0, H);
        rg.addColorStop(0, '#fdf2f8');
        rg.addColorStop(0.6, '#fce7f3');
        rg.addColorStop(1, '#dcfce7');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, W, H);
        drawMtFuji(ctx, 220, 390, 360, 165, 0.38);
        ctx.fillStyle = '#86efac';
        ctx.fillRect(0, 390, W, 90);

        if (active) {
          if (s.keys.ArrowLeft || s.keys.a || s.keys.A) s.basketTargetX = Math.max(55, s.basketTargetX - 7);
          if (s.keys.ArrowRight || s.keys.d || s.keys.D) s.basketTargetX = Math.min(W - 55, s.basketTargetX + 7);
          s.basketX += (s.basketTargetX - s.basketX) * 0.22;

          s.rainSpawnT -= 1;
          if (s.rainSpawnT <= 0) {
            s.rainSpawnT = Math.round(68 / spd);
            const r = Math.random();
            if (r < 0.45) {
              s.rainPetals.push({ x: 65 + Math.random() * (W - 130), y: -25, vy: (0.85 + Math.random() * 0.25) * spd, phase: Math.random() * 6, char: s.currentCorrect, isCorrect: true, isBomb: false });
            } else if (r < 0.62) {
              s.rainPetals.push({ x: 65 + Math.random() * (W - 130), y: -25, vy: (1.05 + Math.random() * 0.25) * spd, phase: Math.random() * 6, char: '', isCorrect: false, isBomb: true });
            } else {
              const dList = s.currentDistractors.length ? s.currentDistractors : ['あ', 'い', 'う'];
              s.rainPetals.push({ x: 65 + Math.random() * (W - 130), y: -25, vy: (0.85 + Math.random() * 0.25) * spd, phase: Math.random() * 6, char: dList[Math.floor(Math.random() * dList.length)], isCorrect: false, isBomb: false });
            }
          }
        }

        for (let i = s.rainPetals.length - 1; i >= 0; i--) {
          const p = s.rainPetals[i];
          if (active) { p.y += p.vy; p.phase += 0.025; p.x += Math.sin(p.phase) * 0.5; }
          if (p.isBomb) drawBomb(ctx, p.x, p.y, 21, s.time);
          else {
            ctx.save();
            ctx.translate(p.x, p.y);
            // Bông hoa anh đào 5 cánh vẽ tay tinh tế
            for (let k = 0; k < 5; k++) {
              ctx.save();
              ctx.rotate((Math.PI * 2 * k) / 5);
              ctx.fillStyle = '#fbcfe8';
              ctx.strokeStyle = '#ec4899';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.ellipse(0, -16, 11, 15, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.restore();
            }
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#9d174d';
            ctx.font = '900 22px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(p.char, 0, 1);
            ctx.restore();
          }

          if (active && p.y >= 378 && p.y <= 430 && Math.abs(p.x - s.basketX) < 62) {
            s.rainPetals.splice(i, 1);
            if (p.isBomb) hurtPlayer(s.basketX, 395, 'HỨNG TRÚNG BOM!', false);
            else if (p.isCorrect) { spawnParticles(s.particles, s.basketX, 395, '#ec4899', 24); completeRound(s.basketX, 395); }
            else hurtPlayer(s.basketX, 395, 'SAI CHỮ KANA!', true);
            continue;
          }
          if (p.y > H + 40) s.rainPetals.splice(i, 1);
        }

        ctx.save();
        ctx.translate(s.basketX, 412);
        if (s.invuln > 0 && Math.floor(s.invuln / 4) % 2 === 0) ctx.globalAlpha = 0.45;
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-54, -18); ctx.lineTo(54, -18); ctx.lineTo(40, 22); ctx.lineTo(-40, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-48, -4); ctx.lineTo(48, -4);
        ctx.moveTo(-43, 9); ctx.lineTo(43, 9);
        ctx.stroke();
        ctx.restore();
      }

      updateAndDrawShockwaves(ctx, s.shockwaves);
      updateAndDrawParticles(ctx, s.particles);
      updateAndDrawTexts(ctx, s.texts);
      ctx.restore();
    }

    rafId = requestAnimationFrame(loop);
    return function () { cancelAnimationFrame(rafId); };
  }, [started, gameId, stage]);

  function handleCanvasInteract(clientX, clientY, isMove) {
    const canvas = canvasRef.current;
    const s = stateRef.current;
    if (!canvas) return;
    const pt = getCanvasPoint(canvas, clientX, clientY);
    s.pointerX = pt.x;
    s.pointerY = pt.y;
    if (!s.running || s.paused) return;

    if (gameId === 'kana_rain') {
      s.basketTargetX = Math.max(55, Math.min(W - 55, pt.x));
      return;
    }

    if (gameId === 'ninja') {
      if (isMove && !s.isPointerDown) return;
      s.slashTrail.push({ x: pt.x, y: pt.y });
      if (s.slashTrail.length > 10) s.slashTrail.shift();
      for (let i = s.ninjaItems.length - 1; i >= 0; i--) {
        const f = s.ninjaItems[i];
        if (Math.hypot(pt.x - f.x, pt.y - f.y) < (f.isBomb ? 32 : 48)) {
          s.ninjaItems.splice(i, 1);
          if (f.isBomb) hurtPlayer(f.x, f.y, 'CHÉM TRÚNG BOM!', false);
          else {
            s.ninjaHalves.push(
              { x: f.x, y: f.y, vx: f.vx - 2.2, vy: f.vy - 1.1, rot: f.rot, vRot: -0.11, side: -1, life: 1 },
              { x: f.x, y: f.y, vx: f.vx + 2.2, vy: f.vy - 1.1, rot: f.rot, vRot: 0.11, side: 1, life: 1 }
            );
            if (f.isCorrect) { spawnParticles(s.particles, f.x, f.y, '#db2777', 22); completeRound(f.x, f.y); }
            else hurtPlayer(f.x, f.y, 'SAI CHỮ!', true);
          }
          break;
        }
      }
      return;
    }

    if (gameId === 'space' || (isMove && !(gameId === 'surf' && s.isPointerDown))) return;

    if (gameId === 'frog') {
      const dy = pt.y < s.frogY - 35 ? 1 : pt.y > s.frogY + 35 ? -1 : 0;
      const dx = dy === 0 ? (pt.x > s.frogX ? 1 : -1) : 0;
      if (dy !== 0) {
        const laneYs = [438, 342, 248, 154, 58];
        const nextLane = Math.max(0, Math.min(4, s.frogLane + dy));
        s.frogStartX = s.frogX; s.frogStartY = s.frogY;
        s.frogTargetX = Math.max(45, Math.min(W - 45, pt.x));
        s.frogTargetY = laneYs[nextLane];
        s.frogLane = nextLane; s.frogJumpT = 0;
        sounds.playFlip();
        s.ripples.push({ x: s.frogTargetX, y: s.frogTargetY, r: 16, alpha: 0.85 });
      } else moveFrog(dx, 0);
    } else if (gameId === 'surf') {
      const laneCenters = [W * 0.2, W * 0.5, W * 0.8];
      const targetLane = pt.x < W / 3 ? 0 : pt.x < (W * 2) / 3 ? 1 : 2;
      s.catLane = targetLane; s.catTargetX = laneCenters[targetLane];
    } else if (gameId === 'balloon') {
      const ang = Math.atan2(pt.y - H, pt.x - W / 2);
      const spd = 13.5;
      s.darts.push({ x: W / 2, y: H - 10, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd });
      sounds.playFlip();
    } else if (gameId === 'mole') {
      s.hammer = { x: pt.x, y: pt.y, life: 1 };
      for (let i = 0; i < s.moles.length; i++) {
        const m = s.moles[i];
        if (m.pop > 0.35 && (m.text || m.isBomb) && Math.abs(pt.x - m.x) < 52 && pt.y > m.y - 98 && pt.y < m.y + 16) {
          m.targetPop = 0;
          if (m.isBomb) hurtPlayer(m.x, m.y - 40, 'ĐẬP TRÚNG BOM!', false);
          else if (m.isCorrect) { spawnParticles(s.particles, m.x, m.y - 40, '#f59e0b', 22); completeRound(m.x, m.y - 40); }
          else hurtPlayer(m.x, m.y - 40, 'SAI KANJI!', true);
          break;
        }
      }
    }
  }

  function handleSpaceInputChange(val) {
    setTypedAnswer(val);
    shootMeteorByAnswer(val);
  }

  function handleSpaceSubmit(e) {
    e.preventDefault();
    if (!typedAnswer.trim()) return;
    const hit = shootMeteorByAnswer(typedAnswer);
    if (!hit) {
      sounds.playWrong();
      setTypedAnswer('');
    }
  }

  return (
    <div className="space-y-3">
      {/* Thanh HUD gọn tinh tế */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs px-4 py-3 flex items-center justify-between gap-2.5 flex-wrap">
        {started ? (
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-jp text-lg sm:text-2xl font-black text-slate-900">{promptInfo.main}</span>
            {promptInfo.sub && <span className="text-xs font-semibold text-slate-500">({promptInfo.sub})</span>}
            {promptInfo.slots && (
              <div className="flex items-center gap-1 ml-1">
                {promptInfo.slots.map(function (ch, idx) {
                  const done = idx < promptInfo.slotIdx;
                  const current = idx === promptInfo.slotIdx;
                  return (
                    <span
                      key={idx}
                      className={
                        'w-7 h-7 inline-flex items-center justify-center text-sm font-black font-jp border rounded ' +
                        (done ? 'bg-emerald-500 text-white border-emerald-600' : current ? 'bg-amber-200 text-slate-900 border-amber-400' : 'bg-slate-50 text-slate-400 border-slate-200')
                      }
                    >
                      {done || current ? ch : '?'}
                    </span>
                  );
                })}
              </div>
            )}
            {promptInfo.speak && (
              <button
                type="button"
                onClick={function () { speakJapanese(promptInfo.speak); }}
                className="p-1.5 bg-slate-50 hover:bg-pink-50 text-pink-600 border border-slate-200 cursor-pointer"
                aria-label="Nghe phát âm"
              >
                <Volume2 size={14} />
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-100 font-bold">Màn {stage}</span>
            <span>Nhịp độ vừa tay, dễ nhớ từ</span>
          </div>
        )}

        <div className="flex items-center gap-3 text-xs font-bold flex-wrap">
          <span className="inline-flex items-center gap-0.5">
            {[0, 1, 2].map(function (i) {
              return <Heart key={i} size={16} className={i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-200'} />;
            })}
          </span>
          {playMode === 'challenge' && started && (
            <span className="inline-flex items-center gap-1 text-sky-700 bg-sky-50 px-2 py-0.5 rounded">
              <Clock size={12} /> {timeLeft}s
            </span>
          )}
          {combo >= 2 && (
            <span className="inline-flex items-center gap-0.5 text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
              <Flame size={12} /> x{combo}
            </span>
          )}
          <span className="text-slate-600">{Math.min(roundIdx, totalRounds)}/{totalRounds}</span>
          <span className="text-pink-700 font-black">{score}đ</span>
        </div>
      </div>

      {feedbackToast && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold px-4 py-2 rounded-xl text-center">
          {feedbackToast}
        </div>
      )}

      {!feedbackToast && learnedBanner && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-extrabold px-4 py-2 rounded-xl text-center animate-in fade-in duration-200">
          Vừa ghi nhớ: <span className="font-jp">{learnedBanner}</span>
        </div>
      )}

      {/* Khung Game 2D Canvas 60fps HiDPI — Phát sáng nhẹ khi đạt chuỗi Combo Fever */}
      <div
        className={
          'relative w-full max-w-4xl mx-auto rounded-2xl overflow-hidden border-2 transition-all duration-300 shadow-lg bg-sky-50 ' +
          (started ? 'aspect-[800/480] ' : 'sm:aspect-[800/480] ') +
          (combo >= 3 ? 'border-amber-400 ring-4 ring-amber-200/60' : 'border-slate-200')
        }
      >
        <canvas
          ref={canvasRef}
          onPointerDown={function (e) {
            if (!e.isPrimary) return;
            stateRef.current.isPointerDown = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            handleCanvasInteract(e.clientX, e.clientY, false);
          }}
          onPointerMove={function (e) { if (e.isPrimary) handleCanvasInteract(e.clientX, e.clientY, true); }}
          onLostPointerCapture={function () { stateRef.current.isPointerDown = false; }}
          className={'w-full h-full touch-none cursor-crosshair select-none ' + (started ? 'block' : 'hidden sm:block')}
        />

        {!started && (
          <div
            className="flex flex-col items-center justify-center gap-3 p-4 text-center sm:absolute sm:inset-0 sm:overflow-y-auto sm:p-6"
            style={{ background: 'linear-gradient(145deg, #fff5f8 0%, #ffffff 48%, #f0f9ff 100%)' }}
          >
            <div className="w-36 sm:w-44 aspect-[18/11] rounded-2xl overflow-hidden border border-pink-200/80 shadow-sm bg-white shrink-0">
              <GameArt id={gameId} />
            </div>

            {/* Xem trước 4 từ trọng tâm của màn (chạm để nghe phát âm trước khi chơi) */}
            <div className="w-full max-w-lg space-y-1.5">
              <span className="text-[11px] font-bold text-slate-400 block">
                Ôn nhanh từ sẽ gặp ở Màn {stage} (bấm để nghe)
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {stagePreviewWords.map(function (w, idx) {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={function () { speakJapanese(w.jp); }}
                      className="px-2.5 py-2 rounded-xl bg-white/95 hover:bg-pink-50 border border-slate-200 hover:border-pink-300 text-center transition-all cursor-pointer shadow-2xs"
                    >
                      <span className="font-jp text-base sm:text-lg font-bold text-slate-900 block leading-tight truncate">{w.jp}</span>
                      <span className="text-[10px] font-semibold text-pink-700 block truncate mt-0.5">{w.sub}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={startArcade}
              className="game-btn-pulse min-h-[46px] px-8 bg-gradient-to-r from-pink-600 to-rose-500 hover:brightness-105 border-b-4 border-rose-800 text-white font-extrabold text-sm sm:text-base shadow-md inline-flex items-center gap-2 cursor-pointer transition-transform active:translate-y-0.5 shrink-0"
            >
              <Play size={17} fill="white" />
              <span>Bắt đầu Màn {stage}</span>
            </button>
            <p className="max-w-md text-[11px] sm:text-xs font-medium text-slate-600 leading-relaxed mb-0">
              {gameId === 'space'
                ? 'Thiên thạch mang từ vựng tiếng Nhật đang rơi chậm xuống. Gõ nghĩa tiếng Việt (có dấu hoặc không dấu) để phi thuyền khóa mục tiêu và bắn phá hủy!'
                : gameId === 'frog'
                ? 'Dùng phím mũi tên / WASD hoặc chạm lên từng hàng lá sen để đưa chú ếch mang Kanji lên đúng đền Hán Việt. Né thủy lôi đỏ!'
                : gameId === 'surf'
                ? 'Dùng phím Trái/Phải hoặc chạm vào 3 làn biển để né đá ngầm và ăn lần lượt từng đồng xu Kana ghép thành từ!'
                : gameId === 'balloon'
                ? 'Di chuyển tâm ngắm và bấm bắn phi tiêu nổ quả bóng mang đúng nghĩa tiếng Việt, tránh bóng bom!'
                : gameId === 'ninja'
                ? 'Kéo chuột hoặc vuốt ngón tay chém tách đôi tấm gỗ Kanji đúng đang tung lên. Tránh bom đen!'
                : gameId === 'kana_rain'
                ? 'Di chuyển giỏ tre bằng chuột, ngón tay hoặc phím Trái/Phải để hứng bông hoa anh đào mang đúng chữ Kana!'
                : 'Đập nhanh vào chú chuột mang đúng chữ Kanji khi thò đầu lên hang. Cẩn thận né bom!'}
            </p>
          </div>
        )}
      </div>

      {/* Thanh gõ nghĩa tiếng Việt cho Game Phòng Thủ Vũ Trụ (Active Recall thật!) */}
      {started && gameId === 'space' && (
        <div className="max-w-4xl mx-auto bg-white rounded-2xl border border-indigo-200 p-3.5 sm:p-4 shadow-sm space-y-2.5">
          <form onSubmit={handleSpaceSubmit} className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={typedAnswer}
              onChange={function (e) { handleSpaceInputChange(e.target.value); }}
              placeholder="Gõ nghĩa tiếng Việt (ví dụ: truong hoc, giao vien) để bắn phá thiên thạch..."
              autoComplete="off"
              className="min-w-0 flex-1 min-h-[46px] px-3 rounded-xl bg-slate-50 border-2 border-indigo-200 focus:border-indigo-500 focus:bg-white text-base font-bold text-slate-900 outline-none transition-all sm:px-4 sm:text-sm"
            />
            <button
              type="submit"
              className="min-h-[46px] px-5 bg-indigo-600 hover:bg-indigo-700 border-b-4 border-indigo-800 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0 active:translate-y-0.5"
            >
              <Send size={14} />
              <span>Bắn</span>
            </button>
          </form>

          {spaceHints.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-400 inline-flex items-center gap-1">
                <Lightbulb size={12} className="text-amber-500" />
                Gợi ý nghĩa:
              </span>
              {spaceHints.map(function (hint, idx) {
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={function () { shootMeteorByAnswer(hint); }}
                    className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold cursor-pointer"
                  >
                    {hint}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Điều khiển nhanh trên Mobile */}
      {started && (gameId === 'frog' || gameId === 'surf') && (
        <div className="grid grid-cols-2 gap-2 sm:hidden [&>button]:min-h-12 [&>button]:rounded-lg [&>button]:touch-manipulation">
          {gameId === 'frog' ? (
            <>
              <button type="button" onClick={function () { moveFrog(-1, 0); }} className="min-h-[42px] px-4 bg-white border border-slate-200 font-bold text-xs text-slate-700">Trái</button>
              <button type="button" onClick={function () { moveFrog(0, 1); }} className="min-h-[42px] px-5 bg-emerald-600 text-white font-bold text-xs">Nhảy lên</button>
              <button type="button" onClick={function () { moveFrog(0, -1); }} className="min-h-[42px] px-4 bg-white border border-slate-200 font-bold text-xs text-slate-700">Lùi</button>
              <button type="button" onClick={function () { moveFrog(1, 0); }} className="min-h-[42px] px-4 bg-white border border-slate-200 font-bold text-xs text-slate-700">Phải</button>
            </>
          ) : (
            <>
              <button type="button" onClick={function () { const s = stateRef.current; const lc = [W * 0.2, W * 0.5, W * 0.8]; s.catLane = Math.max(0, s.catLane - 1); s.catTargetX = lc[s.catLane]; }} className="min-h-[44px] flex-1 bg-white border border-slate-200 font-bold text-xs text-slate-800">Làn Trái</button>
              <button type="button" onClick={function () { const s = stateRef.current; const lc = [W * 0.2, W * 0.5, W * 0.8]; s.catLane = Math.min(2, s.catLane + 1); s.catTargetX = lc[s.catLane]; }} className="min-h-[44px] flex-1 bg-white border border-slate-200 font-bold text-xs text-slate-800">Làn Phải</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
