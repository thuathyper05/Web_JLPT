import React, { useState, useEffect } from 'react';
import { speakJapanese } from '../../services/api';
import { sounds } from '../../services/sounds';
import CanvasArcadeGames from './CanvasArcadeGames.jsx';
import JapaneseSkillGames from './JapaneseSkillGames.jsx';
import FullscreenGameShell, { getGameHighScore, saveGameHighScore } from './FullscreenGameShell.jsx';
import {
  Heart,
  Star,
  RotateCcw,
  Sparkles,
  ChevronRight,
  BookOpen,
  Trophy
} from 'lucide-react';

// Điều phối toàn bộ 14 trò chơi trong chế độ Toàn màn hình (Light Japanese Gaming UI)
// Gồm: 7 game 2D Canvas HiDPI + 4 game Kỹ năng JLPT mới + Lật Thẻ + Ghép Kana + Thám Tử
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const FALLBACK_KANJI = [
  { kanji: '日', han_viet: 'NHẬT', meaning: 'Mặt trời, ngày', onyomi: 'ニチ', kunyomi: 'ひ' },
  { kanji: '月', han_viet: 'NGUYỆT', meaning: 'Mặt trăng, tháng', onyomi: 'ゲツ', kunyomi: 'つき' },
  { kanji: '火', han_viet: 'HỎA', meaning: 'Lửa', onyomi: 'カ', kunyomi: 'ひ' },
  { kanji: '水', han_viet: 'THỦY', meaning: 'Nước', onyomi: 'スイ', kunyomi: 'みず' },
  { kanji: '木', han_viet: 'MỘC', meaning: 'Cây, gỗ', onyomi: 'モク', kunyomi: 'き' },
  { kanji: '金', han_viet: 'KIM', meaning: 'Vàng, tiền', onyomi: 'キン', kunyomi: 'かね' },
  { kanji: '土', han_viet: 'THỔ', meaning: 'Đất', onyomi: 'ド', kunyomi: 'つち' },
  { kanji: '山', han_viet: 'SƠN', meaning: 'Núi', onyomi: 'サン', kunyomi: 'やま' },
  { kanji: '川', han_viet: 'XUYÊN', meaning: 'Sông', onyomi: 'セン', kunyomi: 'かわ' },
  { kanji: '人', han_viet: 'NHÂN', meaning: 'Con người', onyomi: 'ジン', kunyomi: 'ひと' },
  { kanji: '学', han_viet: 'HỌC', meaning: 'Học tập', onyomi: 'ガク', kunyomi: 'まなぶ' },
  { kanji: '生', han_viet: 'SINH', meaning: 'Sinh sống', onyomi: 'セイ', kunyomi: 'いきる' }
];

const FALLBACK_VOCAB = [
  { kanji: '先生', clean_kana: 'せんせい', vietnamese: 'Giáo viên' },
  { kanji: '学生', clean_kana: 'がくせい', vietnamese: 'Học sinh' },
  { kanji: '学校', clean_kana: 'がっこう', vietnamese: 'Trường học' },
  { kanji: '友達', clean_kana: 'ともだち', vietnamese: 'Bạn bè' },
  { kanji: '食べる', clean_kana: 'たべる', vietnamese: 'Ăn' },
  { kanji: '飲む', clean_kana: 'のむ', vietnamese: 'Uống' },
  { kanji: '時間', clean_kana: 'じかん', vietnamese: 'Thời gian' },
  { kanji: '電車', clean_kana: 'でんしゃ', vietnamese: 'Tàu điện' }
];

const CANVAS_IDS = ['frog', 'surf', 'space', 'balloon', 'ninja', 'mole', 'kana_rain', 'detective'];
const SKILL_IDS = ['listen_bell', 'particle_bridge', 'verb_dojo', 'grammar_lantern'];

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

function StageResultCard({ stage, lives, score, highScore, mistakes, onRetry, onNextStage, onMap }) {
  const stars = lives >= 3 ? 3 : lives === 2 ? 2 : lives === 1 ? 1 : 0;
  const passed = stars > 0;
  const isNewRecord = score > 0 && score >= highScore;
  const safeMistakes = Array.isArray(mistakes) ? mistakes : [];

  return (
    <div className="bg-white/95 backdrop-blur-md border-2 border-pink-200 rounded-3xl shadow-xl p-6 sm:p-8 max-w-lg mx-auto text-center space-y-5 animate-in zoom-in-95 duration-300">
      <div className="flex items-center justify-center gap-2">
        {[1, 2, 3].map(function (i) {
          return <Star key={i} size={42} className={i <= stars ? 'text-amber-400 fill-amber-400 drop-shadow-xs' : 'text-slate-200'} />;
        })}
      </div>

      <div>
        {isNewRecord && (
          <span className="inline-flex items-center gap-1 px-3 py-1 mb-2 bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-black uppercase rounded-lg">
            <Trophy size={12} /> Kỷ lục điểm mới!
          </span>
        )}
        <h2 className="text-2xl font-black text-slate-900">
          {passed ? 'Hoàn Thành Màn ' + stage + '!' : 'Hết Mạng Rồi!'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 mb-0">
          {passed ? 'Bạn đạt ' + score + ' điểm và mở khóa thử thách tiếp theo.' : 'Đừng nản nhé, ôn lại các từ sai bên dưới rồi thử lại màn ' + stage + '!'}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="p-3 bg-pink-50 border border-pink-100 rounded-2xl">
          <span className="block text-[10px] font-bold uppercase text-slate-500">Điểm số</span>
          <span className="text-xl font-black text-pink-700">{score}</span>
        </div>
        <div className="p-3 bg-amber-50 border border-amber-100 rounded-2xl">
          <span className="block text-[10px] font-bold uppercase text-slate-500">Số sao</span>
          <span className="text-xl font-black text-amber-700">{stars} / 3</span>
        </div>
        <div className="p-3 bg-sky-50 border border-sky-100 rounded-2xl">
          <span className="block text-[10px] font-bold uppercase text-slate-500">Kỷ lục</span>
          <span className="text-xl font-black text-sky-700">{Math.max(score, highScore || 0)}</span>
        </div>
      </div>

      {/* Bảng ôn tập các từ/câu làm sai */}
      {safeMistakes.length > 0 && (
        <div className="text-left bg-amber-50/70 border border-amber-200 rounded-2xl p-4 space-y-2 max-h-48 overflow-y-auto">
          <div className="flex items-center gap-1.5 text-xs font-black text-amber-900 uppercase">
            <BookOpen size={14} className="text-amber-600" />
            <span>Ôn tập nhanh ({safeMistakes.length} câu cần nhớ)</span>
          </div>
          <div className="space-y-1.5">
            {safeMistakes.map(function (m, idx) {
              return (
                <div key={idx} className="bg-white/90 border border-amber-100 rounded-xl p-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-jp font-black text-slate-900">{m.prompt}</span>
                    <span className="font-jp font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                      {m.correct}
                    </span>
                  </div>
                  {m.detail && <p className="text-[11px] text-slate-600 mt-1 mb-0">{m.detail}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
        <button type="button" onClick={onRetry} className="flex-1 min-h-[44px] bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer">
          <RotateCcw size={14} />
          <span>Chơi lại</span>
        </button>
        {passed && stage < 10 ? (
          <button type="button" onClick={onNextStage} className="game-btn-pulse flex-1 min-h-[44px] bg-gradient-to-r from-pink-600 to-rose-500 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <span>Màn {stage + 1}</span>
            <ChevronRight size={14} />
          </button>
        ) : (
          <button type="button" onClick={onMap} className="flex-1 min-h-[44px] bg-pink-600 hover:bg-pink-700 text-white text-xs font-black cursor-pointer">
            Về bản đồ
          </button>
        )}
      </div>
    </div>
  );
}

// ── LẬT THẺ TRÍ NHỚ ──
function MemoryMatchScene({ kanjiPool, stage, paused, restartKey, onPlayingChange, onWin }) {
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [mistakes, setMistakes] = useState(0);

  function initBoard() {
    const chosen = shuffle(kanjiPool).slice(0, 6);
    const deck = [];
    chosen.forEach(function (k, idx) {
      deck.push({ uid: 'k_' + idx, pairId: idx, text: k.kanji, isJp: true });
      deck.push({ uid: 'm_' + idx, pairId: idx, text: (k.han_viet || k.meaning), isJp: false });
    });
    setCards(shuffle(deck));
    setFlipped([]);
    setMatched([]);
    setMistakes(0);
    if (typeof onPlayingChange === 'function') onPlayingChange(true);
  }

  useEffect(function () { initBoard(); }, [stage, restartKey]);

  function handleFlip(card) {
    if (paused || flipped.length === 2 || flipped.indexOf(card.uid) !== -1 || matched.indexOf(card.pairId) !== -1) return;
    sounds.playFlip();
    if (card.isJp) speakJapanese(card.text);
    const next = flipped.concat([card.uid]);
    setFlipped(next);
    if (next.length === 2) {
      const c1 = cards.find(function (c) { return c.uid === next[0]; });
      const c2 = cards.find(function (c) { return c.uid === next[1]; });
      if (c1 && c2 && c1.pairId === c2.pairId) {
        sounds.playCorrect();
        const nm = matched.concat([c1.pairId]);
        setMatched(nm);
        setFlipped([]);
        if (nm.length === 6) {
          sounds.playLevelUp();
          const lv = mistakes <= 2 ? 3 : mistakes <= 5 ? 2 : 1;
          onWin(stage, lv, Math.max(60, 160 - mistakes * 10), []);
        }
      } else {
        sounds.playWrong();
        setMistakes(function (m) { return m + 1; });
        setTimeout(function () { setFlipped([]); }, 650);
      }
    }
  }

  return (
    <div className="rounded-3xl border-2 border-pink-200 bg-gradient-to-br from-pink-50 via-rose-50 to-white p-5 sm:p-8 space-y-5 shadow-lg">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-black text-pink-800 uppercase bg-white border border-pink-200 px-3 py-1 rounded-xl">
          Lật Thẻ Trí Nhớ ({matched.length}/6 cặp)
        </span>
        <span className="text-xs font-bold text-slate-600 bg-white px-3 py-1 border border-pink-100 rounded-xl">
          Số lần lật sai: {mistakes}
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4 max-w-2xl mx-auto">
        {cards.map(function (card) {
          const isOpen = flipped.indexOf(card.uid) !== -1 || matched.indexOf(card.pairId) !== -1;
          const isMatched = matched.indexOf(card.pairId) !== -1;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={function () { handleFlip(card); }}
              className={
                'h-24 sm:h-28 border-2 flex items-center justify-center p-2 transition-all duration-200 cursor-pointer font-black ' +
                (isMatched
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                  : isOpen
                  ? 'bg-white border-pink-500 text-slate-900 shadow-md scale-[1.02]'
                  : 'bg-gradient-to-br from-pink-500 to-rose-500 border-pink-600 text-white hover:brightness-105 shadow-sm')
              }
            >
              {isOpen ? (
                <span className={card.isJp ? 'font-jp text-3xl sm:text-4xl' : 'text-xs sm:text-sm uppercase text-pink-700'}>
                  {card.text}
                </span>
              ) : (
                <Sparkles size={22} className="text-pink-100" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── GHÉP CHỮ KANA ──
function ScrambleScene({ vocabPool, stage, paused, restartKey, onPlayingChange, onWin, onLose }) {
  const valid = vocabPool.filter(function (w) {
    const k = (w.clean_kana || w.kana || '').replace(/[^ぁ-んァ-ンー]/g, '');
    return k.length >= 2 && k.length <= 6;
  });
  const pool = valid.length >= 5 ? valid : FALLBACK_VOCAB;
  const totalQ = 5;
  const [qIdx, setQIdx] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [word, setWord] = useState(null);
  const [kana, setKana] = useState('');
  const [tiles, setTiles] = useState([]);
  const [pickedIds, setPickedIds] = useState([]);
  const [state, setState] = useState('playing');
  const [mistakes, setMistakes] = useState([]);

  function loadRound(idx) {
    const picked = pool[(stage * 3 + idx * 5) % pool.length];
    const clean = (picked.clean_kana || picked.kana || 'せんせい').replace(/[^ぁ-んァ-ンー]/g, '');
    const arr = clean.split('').map(function (c, i) { return { id: idx + '_' + i, char: c }; });
    const mixed = shuffle(arr);
    if (mixed.map(function (x) { return x.char; }).join('') === clean && mixed.length > 1) mixed.push(mixed.shift());
    setWord(picked);
    setKana(clean);
    setTiles(mixed);
    setPickedIds([]);
    setState('playing');
  }

  useEffect(function () {
    setQIdx(0); setLives(3); setScore(0); setMistakes([]);
    loadRound(0);
    if (typeof onPlayingChange === 'function') onPlayingChange(true);
  }, [stage, restartKey]);

  function pickTile(id) {
    if (paused || state !== 'playing' || pickedIds.indexOf(id) !== -1) return;
    sounds.playFlip();
    const next = pickedIds.concat([id]);
    setPickedIds(next);
    if (next.length === tiles.length) {
      const built = next.map(function (sid) {
        const f = tiles.find(function (t) { return t.id === sid; });
        return f ? f.char : '';
      }).join('');
      if (built === kana) {
        sounds.playCorrect();
        speakJapanese(kana);
        const ns = score + 25;
        setScore(ns);
        setState('right');
        setTimeout(function () {
          if (qIdx + 1 >= totalQ) { sounds.playLevelUp(); onWin(stage, lives, ns, mistakes); }
          else { setQIdx(qIdx + 1); loadRound(qIdx + 1); }
        }, 700);
      } else {
        sounds.playWrong();
        const nl = lives - 1;
        setLives(nl);
        const nm = mistakes.concat([{ prompt: (word.clean_vietnamese || word.vietnamese), correct: kana, detail: (word.kanji || '') + ' (' + kana + ')' }]);
        setMistakes(nm);
        setState('wrong');
        setTimeout(function () {
          if (nl <= 0) onLose(stage, 0, score, nm);
          else { setPickedIds([]); setState('playing'); }
        }, 700);
      }
    }
  }

  return (
    <div className="rounded-3xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 via-indigo-50/70 to-pink-50 p-5 sm:p-8 space-y-6 shadow-lg">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          {[0, 1, 2].map(function (i) { return <Heart key={i} size={17} className={i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-300'} />; })}
        </div>
        <span className="text-xs font-black text-indigo-800 bg-white px-3 py-1 border border-indigo-200 rounded-xl">
          Câu {qIdx + 1}/{totalQ} • {score}đ
        </span>
      </div>
      {word && (
        <div className="max-w-lg mx-auto bg-white border border-indigo-100 rounded-2xl p-6 text-center space-y-5 shadow-sm">
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase block">Ghép các chữ Kana đúng cho nghĩa sau</span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">{word.clean_vietnamese || word.vietnamese}</h3>
            {word.kanji && <div className="text-lg font-jp font-bold text-pink-600 mt-0.5">{word.kanji}</div>}
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {tiles.map(function (_, si) {
              const sid = pickedIds[si];
              const obj = sid ? tiles.find(function (t) { return t.id === sid; }) : null;
              return (
                <button
                  key={si}
                  type="button"
                  disabled={!obj}
                  onClick={function () { setPickedIds(function (p) { return p.filter(function (__, k) { return k !== si; }); }); }}
                  className={'w-12 h-12 sm:w-14 sm:h-14 border-2 font-jp text-2xl font-black flex items-center justify-center ' + (state === 'right' ? 'bg-emerald-500 border-emerald-600 text-white' : state === 'wrong' ? 'bg-rose-500 border-rose-600 text-white' : obj ? 'bg-indigo-50 border-indigo-500 text-indigo-900 cursor-pointer' : 'bg-slate-50 border-dashed border-slate-300')}
                >
                  {obj ? obj.char : ''}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap pt-3 border-t border-slate-100">
            {tiles.map(function (t) {
              const used = pickedIds.indexOf(t.id) !== -1;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={used || state !== 'playing'}
                  onClick={function () { pickTile(t.id); }}
                  className={'w-12 h-12 sm:w-14 sm:h-14 border-2 font-jp text-2xl font-black flex items-center justify-center ' + (used ? 'bg-slate-100 border-slate-200 text-slate-300' : 'bg-white border-pink-300 text-slate-900 hover:bg-pink-50 cursor-pointer')}
                >
                  {t.char}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function GameScenes({ game, gameId, level, stage, kanjiList, vocabList, onStageComplete, onNextStage, onBack }) {
  const kPool = kanjiList && kanjiList.length >= 6 ? kanjiList : FALLBACK_KANJI;
  const vPool = vocabList && vocabList.length >= 6 ? vocabList : FALLBACK_VOCAB;
  const activeLevel = level || 'N5';

  const [result, setResult] = useState(null);
  const [paused, setPaused] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMode, setSpeedMode] = useState('normal');
  const [playMode, setPlayMode] = useState('practice');
  const [restartKey, setRestartKey] = useState(0);
  const [highScore, setHighScore] = useState(function () { return getGameHighScore(gameId, activeLevel); });

  useEffect(function () {
    setResult(null);
    setPaused(false);
    setHighScore(getGameHighScore(gameId, activeLevel));
  }, [gameId, stage, activeLevel]);

  function handleFinish(st, lv, sc, mistakes) {
    saveGameHighScore(gameId, activeLevel, sc);
    setHighScore(getGameHighScore(gameId, activeLevel));
    onStageComplete(st, lv);
    setIsPlaying(false);
    setResult({ lives: lv, score: sc, mistakes: mistakes || [] });
  }

  function handleRestart() {
    setResult(null);
    setPaused(false);
    setRestartKey(function (k) { return k + 1; });
  }

  const isCanvas = CANVAS_IDS.indexOf(gameId) !== -1;
  const isSkill = SKILL_IDS.indexOf(gameId) !== -1;
  const canvasGameId = gameId === 'detective' ? 'mole' : gameId;

  return (
    <FullscreenGameShell
      game={game}
      level={activeLevel}
      stage={stage}
      isPlaying={isPlaying && !result}
      paused={paused}
      onTogglePause={function (v) { setPaused(v); }}
      onRestart={handleRestart}
      onExit={onBack}
      guideText={game ? game.desc : ''}
      showSpeedControl={isCanvas}
      speedMode={speedMode}
      onChangeSpeed={setSpeedMode}
      playMode={playMode}
      onChangePlayMode={setPlayMode}
      highScore={highScore}
    >
      {result ? (
        <StageResultCard
          stage={stage}
          lives={result.lives}
          score={result.score}
          highScore={highScore}
          mistakes={result.mistakes}
          onRetry={handleRestart}
          onNextStage={function () {
            setResult(null);
            onNextStage();
          }}
          onMap={onBack}
        />
      ) : gameId === 'memory' ? (
        <MemoryMatchScene
          kanjiPool={kPool}
          stage={stage}
          paused={paused}
          restartKey={restartKey}
          onPlayingChange={setIsPlaying}
          onWin={handleFinish}
        />
      ) : gameId === 'scramble' ? (
        <ScrambleScene
          vocabPool={vPool}
          stage={stage}
          paused={paused}
          restartKey={restartKey}
          onPlayingChange={setIsPlaying}
          onWin={handleFinish}
          onLose={handleFinish}
        />
      ) : isSkill ? (
        <JapaneseSkillGames
          gameId={gameId}
          level={activeLevel}
          stage={stage}
          vocabPool={vPool}
          paused={paused}
          playMode={playMode}
          restartKey={restartKey}
          onPlayingChange={setIsPlaying}
          onWin={handleFinish}
          onLose={handleFinish}
        />
      ) : (
        <CanvasArcadeGames
          key={canvasGameId + '_' + stage + '_' + restartKey}
          gameId={canvasGameId}
          stage={stage}
          kanjiPool={kPool}
          vocabPool={vPool}
          paused={paused}
          speedMode={speedMode}
          playMode={playMode}
          restartKey={restartKey}
          onPlayingChange={setIsPlaying}
          onWin={handleFinish}
          onLose={handleFinish}
        />
      )}
    </FullscreenGameShell>
  );
}
