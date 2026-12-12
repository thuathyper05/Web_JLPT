import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Heart, Volume2 } from 'lucide-react';
import { speakBilingualText, stopSpeaking } from '../../services/api';
import { sounds } from '../../services/sounds';
import { getLanternSentences } from './JapaneseSkillGames';

const WIDTH = 720;
const HEIGHT = 400;
const GOAL = 329;
const SPEED = { slow: 0.78, normal: 1, fast: 1.25 };
const THEMES = {
  space: ['#11182c', '#392c55', '#f5b7ce', 'orbit'],
  kana_keyboard: ['#243d56', '#68536e', '#fad0a0', 'skyline'],
  sound_sequence: ['#183e54', '#35717a', '#e7d6a5', 'harbor'],
  scramble: ['#372b4d', '#8b586a', '#ffd0a1', 'garden'],
  grammar_lantern: ['#382638', '#77434b', '#ffce94', 'street'],
  detective: ['#232d3f', '#546173', '#c7ddee', 'skyline'],
};

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function optionsFor(correct, candidates) {
  const alternatives = shuffled([...new Set(candidates)].filter(value => value && value !== correct)).slice(0, 3);
  return shuffled([correct, ...alternatives]);
}

export function buildMovingRounds(gameId, vocabPool, kanjiPool, level, stage) {
  if (gameId === 'grammar_lantern') {
    const bank = getLanternSentences(level);
    return Array.from({ length: Math.min(4, bank.length) }, (_, i) => {
      const entry = bank[(stage + i) % bank.length];
      return { prompt: entry.trans, sequence: entry.chunks, candidates: entry.chunks, detail: entry.ex };
    });
  }
  if (gameId === 'detective') {
    const kanji = kanjiPool.filter(item => item.kanji && item.han_viet);
    return shuffled(kanji).slice(0, 6).map(item => ({
      prompt: item.han_viet, sequence: [item.kanji],
      candidates: kanji.filter(other => other.han_viet !== item.han_viet).map(other => other.kanji), detail: item.meaning
    }));
  }
  const words = vocabPool.flatMap(item => {
    const kana = (item.clean_kana || item.kana || '').trim();
    const meaning = (item.clean_vietnamese || item.vietnamese || '').trim();
    return /^[ぁ-ゖァ-ヺー]+$/u.test(kana) && meaning ? [{ kana, meaning, kanji: item.kanji || kana }] : [];
  });
  const distinct = [...new Map(words.map(word => [word.kana, word])).values()];
  const pool = gameId === 'scramble' ? distinct.filter(word => word.kana.length >= 2 && word.kana.length <= 6) : distinct;
  if (pool.length < 2) return [];
  const shuffledPool = shuffled(pool);
  if (gameId === 'sound_sequence') {
    const uniqueMeanings = [...new Map(shuffledPool.map(word => [word.meaning, word])).values()];
    if (uniqueMeanings.length < 3) return [];
    return Array.from({ length: Math.min(4, uniqueMeanings.length) }, (_, i) => {
      const size = Math.min(uniqueMeanings.length, stage >= 7 ? 4 : 3);
      const group = Array.from({ length: size }, (_, j) => uniqueMeanings[(i * size + j) % uniqueMeanings.length]);
      return { prompt: 'Nghe và thu tín hiệu theo thứ tự', sequence: group.map(word => word.meaning),
        candidates: group.map(word => word.meaning), audio: group.map(word => word.kana).join('。'),
        detail: group.map(word => word.kana + ' · ' + word.meaning).join(' / ') };
    });
  }
  return shuffledPool.slice(0, gameId === 'scramble' ? 4 : 6).map(word => {
    if (gameId === 'space') return { prompt: word.kanji, sequence: [word.meaning],
      candidates: pool.filter(item => item.kanji !== word.kanji && item.kana !== word.kana).map(item => item.meaning), detail: word.kana };
    if (gameId === 'scramble') return { prompt: word.meaning, sequence: [...word.kana],
      candidates: [...word.kana, 'か', 'し', 'と', 'な'], detail: word.kanji + ' · ' + word.kana };
    return { prompt: word.kanji + ' · ' + word.meaning, sequence: [word.kana],
      candidates: pool.filter(item => item.kanji !== word.kanji && item.meaning !== word.meaning).map(item => item.kana), detail: word.kanji + ' · ' + word.kana };
  });
}

function laneX(index, lanes) { return WIDTH * (index + 0.5) / lanes; }

function drawBackground(ctx, theme, time, lanes, lane) {
  const [top, bottom, light, scene] = theme;
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, top);
  gradient.addColorStop(1, bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  if (scene === 'orbit') {
    for (let i = 0; i < 80; i++) {
      const x = (i * 137.5) % WIDTH;
      const y = (i * 53 + time * (7 + i % 11)) % HEIGHT;
      ctx.globalAlpha = 0.25 + (i % 5) / 8;
      ctx.fillStyle = i % 6 === 0 ? light : '#ffffff';
      ctx.fillRect(x, y, i % 7 === 0 ? 2 : 1, 2);
    }
    ctx.globalAlpha = 1;
    const planet = ctx.createRadialGradient(518, 72, 0, 570, 92, 88);
    planet.addColorStop(0, '#e0b9df');
    planet.addColorStop(1, '#463655');
    ctx.fillStyle = planet;
    ctx.beginPath(); ctx.arc(560, 89, 66, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f5d6e7a0';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(560, 92, 105, 16, -0.3, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = light;
    ctx.globalAlpha = 0.77;
    ctx.beginPath(); ctx.arc(550, 77, 38, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    for (let layer = 0; layer < 3; layer++) {
      const shift = (time * (7 + layer * 9)) % 145;
      ctx.fillStyle = ['#7191a16b', '#273952b0', '#182538'][layer];
      for (let i = -1; i < 7; i++) {
        const x = i * 145 - shift;
        const y = 128 + layer * 34 + 12 * Math.sin(i * 4);
        ctx.beginPath();
        ctx.moveTo(x - 35, 300); ctx.lineTo(x + 40, y); ctx.lineTo(x + 150, 300); ctx.fill();
      }
    }
    if (scene === 'harbor') {
      ctx.fillStyle = '#1b4a62'; ctx.fillRect(0, 216, WIDTH, 84);
      for (let row = 0; row < 5; row++) {
        ctx.strokeStyle = row % 2 ? '#a6ddd859' : '#a6ddd829';
        for (let i = 0; i < 11; i++) {
          const x = (i * 91 + time * (12 + row * 2)) % WIDTH;
          const y = 220 + row * 13;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y - 4, x + 31, y); ctx.stroke();
        }
      }
    } else if (scene === 'garden') {
      for (let i = 0; i < 25; i++) {
        const x = WIDTH - (i * 151 + time * (14 + i % 9)) % WIDTH;
        const y = (i * 67 + time * (6 + i % 7)) % 240;
        ctx.fillStyle = i % 3 ? '#f4b7c877' : '#ffe5bda0';
        ctx.beginPath(); ctx.ellipse(x, y, 3.5, 1.8, i, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (scene === 'street' || scene === 'skyline') {
      for (let i = 0; i < 15; i++) {
        const x = (i * 65 - time * 22 % 65 + 65) % WIDTH;
        const h = 28 + (i * 29) % 55;
        ctx.fillStyle = '#192537';
        ctx.fillRect(x, 246 - h, 40, h);
        ctx.fillStyle = '#dfbd875f';
        ctx.fillRect(x + 6, 254 - h, 5, 5);
        ctx.fillRect(x + 19, 268 - h, 5, 5);
      }
    }
  }

  const asphalt = ctx.createLinearGradient(0, 228, 0, HEIGHT);
  asphalt.addColorStop(0, '#10192ce0');
  asphalt.addColorStop(1, '#293447');
  ctx.fillStyle = asphalt;
  ctx.fillRect(0, 228, WIDTH, HEIGHT - 228);
  const laneWidth = WIDTH / lanes;
  const activeLane = ctx.createLinearGradient(0, 228, 0, HEIGHT);
  activeLane.addColorStop(0, '#ee396419');
  activeLane.addColorStop(1, '#ee396442');
  ctx.fillStyle = activeLane;
  ctx.fillRect(lane * laneWidth, 228, laneWidth, HEIGHT - 228);
  for (let i = 0; i < 9; i++) {
    const offset = (i * 24 + time * 99) % 176;
    const y = 228 + offset;
    const depth = offset / 176;
    ctx.fillStyle = '#ffffff' + Math.round(4 + depth * 12).toString(16).padStart(2, '0');
    ctx.fillRect(0, y, WIDTH, 1 + depth * 2);
    ctx.fillStyle = i % 2 ? '#f4c5ce' : '#874861';
    ctx.fillRect(0, y, 5 + 12 * depth, 4 + depth * 8);
    ctx.fillRect(WIDTH - 5 - 12 * depth, y, 5 + 12 * depth, 4 + depth * 8);
  }
  ctx.lineWidth = 1;
  for (let i = 1; i < lanes; i++) {
    ctx.strokeStyle = '#f6e1ca72';
    ctx.setLineDash([12, 15]);
    ctx.lineDashOffset = -time * 90;
    ctx.beginPath(); ctx.moveTo(i * laneWidth, 228); ctx.lineTo(i * laneWidth, HEIGHT); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = '#f3b6c7a0';
  ctx.beginPath(); ctx.moveTo(0, GOAL); ctx.lineTo(WIDTH, GOAL); ctx.stroke();
}

function drawPlayer(ctx, x, gameId, time, jump) {
  const shooting = gameId === 'space';
  ctx.save();
  ctx.translate(x, GOAL + (shooting ? 13 : 24));
  const bob = Math.sin(time * 14) * 2.4;
  ctx.fillStyle = '#090f1a70';
  ctx.beginPath(); ctx.ellipse(0, 16, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, bob - Math.sin(jump * Math.PI) * 53);
  if (shooting) {
    ctx.fillStyle = '#fac6d4';
    ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(0, 25 + Math.sin(time * 24) * 5); ctx.lineTo(6, 14); ctx.fill();
    ctx.fillStyle = '#ee3964';
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(22, 15); ctx.lineTo(0, 10); ctx.lineTo(-22, 15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e7faff';
    ctx.beginPath(); ctx.ellipse(0, -6, 4, 8, 0, 0, Math.PI * 2); ctx.fill();
  } else if (gameId === 'kana_keyboard') {
    ctx.fillStyle = '#ffd9a22b';
    ctx.beginPath(); ctx.moveTo(-12, -23); ctx.lineTo(-27, -65); ctx.lineTo(27, -65); ctx.lineTo(12, -23); ctx.fill();
    ctx.fillStyle = '#111824';
    ctx.fillRect(-19, -17, 6, 13); ctx.fillRect(13, -17, 6, 13);
    ctx.fillRect(-19, 8, 6, 12); ctx.fillRect(13, 8, 6, 12);
    const paint = ctx.createLinearGradient(-15, 0, 15, 0);
    paint.addColorStop(0, '#a6294e'); paint.addColorStop(.45, '#ff7295'); paint.addColorStop(1, '#bb3258');
    ctx.fillStyle = paint;
    ctx.beginPath(); ctx.roundRect(-16, -23, 32, 43, 7); ctx.fill();
    ctx.fillStyle = '#24344d';
    ctx.beginPath(); ctx.roundRect(-11, -12, 22, 14, 4); ctx.fill();
    ctx.fillStyle = '#fff1b7';
    ctx.fillRect(-12, -21, 5, 4); ctx.fillRect(7, -21, 5, 4);
    ctx.fillStyle = '#fff4f550'; ctx.fillRect(-1, -23, 2, 11);
    ctx.fillStyle = '#fcb5ca';
    ctx.fillRect(-13, 16, 6, 3); ctx.fillRect(7, 16, 6, 3);
  } else {
    ctx.strokeStyle = '#f3c3cf';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const direction of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(direction * 4, 6);
      ctx.lineTo(direction * (6 + Math.cos(time * 14) * 5), 16); ctx.stroke();
    }
    ctx.fillStyle = '#ee3964';
    ctx.beginPath(); ctx.roundRect(-12, -9, 24, 17, 5); ctx.fill();
    ctx.fillStyle = '#f7d5be';
    ctx.beginPath(); ctx.arc(0, -15, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1f2635';
    ctx.beginPath(); ctx.ellipse(0, -19, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawTargets(ctx, choices, y, light, gameId) {
  const shooting = gameId === 'space';
  const lantern = gameId === 'grammar_lantern';
  const width = Math.min(154, WIDTH / choices.length - 14);
  choices.forEach((choice, index) => {
    const x = laneX(index, choices.length);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#10182777';
    ctx.beginPath(); ctx.ellipse(0, 29, width * .43, 5, 0, 0, Math.PI * 2); ctx.fill();
    if (shooting) {
      ctx.fillStyle = '#b876a7a0';
      ctx.beginPath();
      for (let edge = 0; edge < 9; edge++) {
        const angle = edge * Math.PI * 2 / 9;
        const radius = edge % 2 ? 33 : 41;
        const px = Math.cos(angle) * (width / 2 + radius * .28), py = Math.sin(angle) * radius;
        if (edge === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    } else if (lantern) {
      ctx.strokeStyle = light;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, -23);
      ctx.moveTo(-8, 25); ctx.lineTo(-8, 33); ctx.stroke();
    }
    ctx.fillStyle = shooting ? '#383b56' : lantern ? '#9c3856' : '#23334a';
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-width / 2, -23, width, 48, shooting ? 15 : 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = light;
    ctx.fillRect(-width / 2 + 9, 18, width - 18, 2);
    ctx.font = '600 18px "Be Vietnam Pro", "Noto Sans JP", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fffdf6';
    ctx.fillText(choice, 0, -2, width - 13);
    ctx.restore();
  });
}

function initialMotion() {
  return { time: 0, travel: 0, shot: null, x: WIDTH / 2, burst: [], ready: false, resolved: false, jumpTime: 0, hazard: null };
}

export default function VocabularyChallenge({ gameId, vocabPool, kanjiPool, level, stage, paused, speedMode, onPlayingChange, onFinish }) {
  const shooting = gameId === 'space';
  const hasHazards = gameId === 'scramble' || gameId === 'detective' || (gameId === 'kana_keyboard' && stage >= 3);
  const listening = gameId === 'sound_sequence';
  const theme = THEMES[gameId];
  const rounds = useMemo(() => buildMovingRounds(gameId, vocabPool, kanjiPool, level, stage), [gameId, vocabPool, kanjiPool, level, stage]);
  const [running, setRunning] = useState(false);
  const [roundIndex, setRoundIndex] = useState(0);
  const [part, setPart] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [mistakes, setMistakes] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [heard, setHeard] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [lane, setLane] = useState(0);
  const canvas = useRef(null);

  const motion = useRef(initialMotion());
  const latest = useRef(null);
  const audioRound = useRef(0);
  const round = rounds[roundIndex];
  const target = round?.sequence[part];
  const choices = useMemo(() => target ? optionsFor(target, round.candidates) : [], [round, target, part]);

  function moveTo(index) {
    if (paused || !running || feedback || !motion.current.ready || !choices.length) return;
    setLane(Math.min(choices.length - 1, Math.max(0, index)));
  }
  function fire() {
    if (!shooting || paused || !running || feedback || !motion.current.ready || motion.current.shot || motion.current.resolved) return;
    const actualLane = Math.min(choices.length - 1, Math.floor(motion.current.x / WIDTH * choices.length));
    motion.current.shot = { lane: actualLane, y: GOAL - 15 };
    sounds.playFlip();
  }

  function jump() {
    if (paused || feedback || !hasHazards || !running || !motion.current.ready || motion.current.jumpTime > 0) return;
    motion.current.jumpTime = .62;
    sounds.playFlip();
  }

  function judge(index, obstacle = false) {
    if (motion.current.resolved) return;
    motion.current.resolved = true;
    const chosen = choices[index];
    const correct = chosen === target;
    const x = laneX(index >= 0 ? index : lane, choices.length);
    for (let i = 0; i < 18; i++) {
      const angle = i * Math.PI * 2 / 18;
      motion.current.burst.push({ x, y: GOAL - 20, dx: Math.cos(angle) * (45 + i * 7), dy: Math.sin(angle) * (45 + i * 7), life: .45,
        color: correct ? '#b6f5dc' : '#ff9eb2' });
    }
    const nextLives = correct ? lives : lives - 1;
    const nextScore = correct ? score + 100 + Math.min(combo, 6) * 15 : score;
    const nextMistakes = correct ? mistakes : [...mistakes, { prompt: round.prompt, correct: target, detail: round.detail || chosen || 'Mục tiêu đã đi qua' }];
    setLives(nextLives);
    setScore(nextScore);
    setCombo(correct ? combo + 1 : 0);
    setMistakes(nextMistakes);
    setFeedback({ correct, missed: !chosen, obstacle });
    if (correct) sounds.playCorrect(); else sounds.playWrong();
  }

  function startWave() {
    motion.current.travel = 0;
    motion.current.shot = null;
    motion.current.resolved = false;
    motion.current.ready = true;
    motion.current.jumpTime = 0;
    motion.current.hazard = hasHazards ? { fraction: .45 + (stage % 3) * .08, seed: roundIndex + part + stage, checked: false } : null;
    setLane(0);
  }

  function begin() {
    setRunning(true);
    onPlayingChange(true);
    if (!listening) startWave();
  }

  function advance() {
    if (!feedback || paused) return;
    if (lives === 0 || (feedback.correct && part + 1 === round.sequence.length && roundIndex + 1 === rounds.length)) {
      onPlayingChange(false);
      onFinish(stage, lives, score, mistakes);
      return;
    }
    setFeedback(null);
    if (feedback.correct && part + 1 === round.sequence.length) {
      setRoundIndex(index => index + 1);
      setPart(0);
      setHeard(false);
      if (listening) {
        motion.current.ready = false;
        motion.current.resolved = false;
      } else startWave();
    } else {
      if (feedback.correct) setPart(value => value + 1);
      startWave();
    }
    canvas.current?.focus({ preventScroll: true });
  }

  function playAudio() {
    if (!running || paused || playing || feedback || !round.audio) return;
    const version = ++audioRound.current;
    setPlaying(true);
    speakBilingualText(round.audio, () => {
      if (audioRound.current !== version) return;
      setPlaying(false);
      setHeard(true);
    });
  }

  useEffect(() => {
    if (!paused) return;
    audioRound.current += 1;
    stopSpeaking();
    setPlaying(false);
  }, [paused]);
  useEffect(() => () => {
    audioRound.current += 1;
    stopSpeaking();
  }, []);

  useEffect(() => {
    if (running && !paused) canvas.current?.focus({ preventScroll: true });
  }, [running, paused]);

  latest.current = { gameId, shooting, theme, choices, lane, paused, running, feedback, playing, judge,
    duration: Math.max(2.25, 4.6 - stage * .14) / (SPEED[speedMode] || 1) };

  useEffect(() => {
    const element = canvas.current;
    const ctx = element.getContext('2d');
    if (!ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    element.width = WIDTH * dpr;
    element.height = HEIGHT * dpr;
    ctx.scale(dpr, dpr);
    let raf;
    let last;
    function frame(now) {
      const elapsed = last === undefined ? 0 : Math.min((now - last) / 1000, 1);
      const dt = Math.min(elapsed, .065);
      last = now;
      const state = latest.current;
      const scene = motion.current;
      const moving = state.running && !state.paused;
      if (moving) {
        scene.time += dt;
        scene.jumpTime = Math.max(0, scene.jumpTime - elapsed);
      }
      const lanes = state.choices.length || 4;
      if (!state.paused) scene.x += (laneX(state.lane, lanes) - scene.x) * (1 - Math.exp(-22 * elapsed));
      if (moving && scene.ready && !scene.resolved && !state.feedback && !state.playing) {
        scene.travel += elapsed / state.duration;
        const y = 55 + scene.travel * (GOAL - 55);
        if (scene.shot) {
          scene.shot.y -= 520 * elapsed;
          if (scene.shot.y <= y + 23) state.judge(scene.shot.lane);
        }
        const actualLane = Math.min(lanes - 1, Math.floor(scene.x / WIDTH * lanes));
        if (scene.hazard && !scene.hazard.checked && scene.travel >= scene.hazard.fraction) {
          scene.hazard.checked = true;
          const obstacleLane = scene.hazard.seed % lanes;
          if (actualLane === obstacleLane && scene.jumpTime < .12) state.judge(-1, true);
        }
        if (scene.travel >= 1 && !scene.resolved) state.judge(state.shooting ? -1 : actualLane);
      }
      drawBackground(ctx, state.theme, scene.time, lanes, state.lane);
      if (state.running && scene.ready && !scene.resolved) drawTargets(ctx, state.choices, 55 + scene.travel * (GOAL - 55), state.theme[2], state.gameId);
      if (scene.shot && !scene.resolved) {
        ctx.fillStyle = '#fcdd9a';
        ctx.fillRect(laneX(scene.shot.lane, lanes) - 2, scene.shot.y, 4, 21);
      }
      if (scene.hazard && !scene.hazard.checked && scene.ready && !scene.resolved) {
        const x = laneX(scene.hazard.seed % lanes, lanes);
        const y = GOAL - (scene.hazard.fraction - scene.travel) * 330;
        ctx.fillStyle = '#f9a0b1';
        ctx.beginPath(); ctx.roundRect(x - 23, y - 9, 46, 18, 4); ctx.fill();
        ctx.fillStyle = '#352335';
        for (let i = -15; i <= 15; i += 10) ctx.fillRect(x + i, y - 6, 4, 12);
      }
      drawPlayer(ctx, scene.x, state.gameId, scene.time, scene.jumpTime / .62);
      scene.burst = scene.burst.filter(particle => {
        if (moving) {
          particle.x += particle.dx * dt;
          particle.y += particle.dy * dt;
          particle.life -= dt;
        }
        ctx.globalAlpha = Math.max(0, particle.life / .45);
        ctx.fillStyle = particle.color;
        ctx.fillRect(particle.x, particle.y, 4, 4);
        ctx.globalAlpha = 1;
        return particle.life > 0;
      });
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  function handleKey(event) {
    if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D', ' ', '1', '2', '3', '4'].includes(event.key)) {
      event.preventDefault();
      if (event.key === ' ') { if (!event.repeat) shooting ? fire() : jump(); }
      else if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') moveTo(lane - 1);
      else if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') moveTo(lane + 1);
      else moveTo(Number(event.key) - 1);
    }
  }

  return <section className="moving-arcade mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3 text-xs font-bold sm:text-sm">
      <span>Vòng {roundIndex + 1}/{rounds.length} {round?.sequence.length > 1 && '· Mảnh ' + (part + 1) + '/' + round.sequence.length}</span>
      <span className="inline-flex items-center gap-1.5"><Heart size={16} className="text-rose-600" /> {lives} mạng</span>
      <span className="tabular-nums">{score} điểm {combo > 1 && '· Combo ' + combo}</span>
    </div>
    <div className="min-h-16 px-4 py-3 text-center">
      <p className="break-words text-sm font-extrabold sm:text-base">{round?.prompt || 'Chưa đủ học liệu để mở màn.'}</p>
      {part > 0 && <p className="text-sm text-slate-600">{round.sequence.slice(0, part).join(gameId === 'scramble' ? '' : ' · ')}</p>}
    </div>
    <div className="relative bg-slate-900">
      <canvas ref={canvas} tabIndex={0}
        aria-label={shooting ? 'Sân chơi. Chọn làn bằng phím 1 đến 4 rồi bấm Space để bắn.' : 'Sân chơi. Dùng phím 1 đến 4 hoặc mũi tên để đổi làn.'}
        className="block aspect-[720/400] w-full touch-none"
        onKeyDown={handleKey}
        onPointerDown={event => {
          const rect = event.currentTarget.getBoundingClientRect();
          if (!rect.width) return;
          moveTo(Math.floor((event.clientX - rect.left) / rect.width * choices.length));
          canvas.current?.focus({ preventScroll: true });
        }} />
      {!running && round && <button type="button" className="study-action study-action-primary absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap" onClick={begin}>Bắt đầu màn {stage}</button>}
    </div>
    <div className="space-y-3 px-2.5 py-3 text-center sm:p-4">
      {running && !feedback && listening && !motion.current.ready && <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className="study-action" disabled={paused || playing} onClick={playAudio}><Volume2 size={16} /> {playing ? 'Đang phát…' : heard ? 'Nghe lại' : 'Nghe tín hiệu'}</button>
        <button type="button" className="study-action study-action-primary" disabled={paused || !heard || playing} onClick={() => { startWave(); canvas.current?.focus({ preventScroll: true }); }}>Xuất phát</button>
      </div>}
      {running && !feedback && motion.current.ready && <>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-center" onKeyDown={handleKey}>
          {choices.map((choice, index) => <button type="button" className={'study-action min-h-12 min-w-0 touch-manipulation whitespace-normal ' + (lane === index ? 'ring-1 ring-primary' : '')}
            aria-label={'Làn ' + (index + 1) + ': ' + choice} aria-pressed={lane === index}
            disabled={paused} key={choice} onClick={() => moveTo(index)}><span className="font-mono text-rose-700">{index + 1}</span><span className="max-w-36 break-words">{choice}</span></button>)}
          {shooting && <button type="button" className="study-action study-action-primary col-span-2 min-h-12 touch-manipulation" onClick={fire} disabled={paused}>Bắn</button>}
          {hasHazards && <button type="button" className="study-action study-action-primary col-span-2 min-h-12 touch-manipulation" onClick={jump} disabled={paused}>Nhảy</button>}
        </div>
        <p className="text-xs text-slate-600">{shooting ? 'Đổi làn bằng phím 1–4 hoặc chạm vào sân. Bấm Space để bắn trước khi thiên thạch qua vạch.' : hasHazards ? 'Đổi làn để né rào hoặc bấm Space để nhảy. Đón mục tiêu đúng tại vạch.' : 'Đổi làn bằng phím 1–4, phím mũi tên hoặc chạm. Đón mục tiêu đúng tại vạch.'}</p>
      </>}
      {feedback && <div className={'arcade-feedback ' + (feedback.correct ? 'is-correct' : 'is-incorrect')} role="status">
        <strong>{feedback.correct ? 'Trúng mục tiêu!' : feedback.obstacle ? 'Va vào rào chắn' : feedback.missed ? 'Mục tiêu đã đi qua' : 'Nhầm mục tiêu'}</strong>
        <p className="text-sm">{feedback.correct ? target : 'Đích đúng: ' + target}</p>
        {!feedback.correct && round.detail && <p className="text-xs">{round.detail}</p>}
        <button type="button" className="mt-2 study-action" disabled={paused} onClick={advance}>
          {lives === 0 || (feedback.correct && roundIndex + 1 === rounds.length && part + 1 === round.sequence.length) ? 'Xem kết quả' : 'Tiếp tục'}
        </button>
      </div>}
    </div>
  </section>;
}
