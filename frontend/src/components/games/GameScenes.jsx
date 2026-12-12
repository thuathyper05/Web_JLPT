import useRoundTimers from './useRoundTimers';
import VocabularyChallenge from './VocabularyChallenge';
import DistinctArcadeGames from './DistinctArcadeGames';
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

const CANVAS_IDS = ['frog', 'surf', 'balloon', 'ninja', 'mole', 'kana_rain'];
const MOVING_IDS = ['space', 'scramble', 'kana_keyboard', 'sound_sequence', 'grammar_lantern', 'detective'];
const SKILL_IDS = ['listen_bell', 'particle_bridge', 'verb_dojo'];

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
          <button type="button" onClick={onNextStage} className="game-btn-pulse flex-1 min-h-[44px] bg-pink-600 text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer">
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
  const scheduleRoundAction = useRoundTimers(stage, restartKey, paused);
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
        scheduleRoundAction(function () { setFlipped([]); }, 650);
      }
    }
  }

  return (
    <div className="rounded-2xl border border-stone-300 bg-gradient-to-b from-[#fdf9ee] to-[#f4ead4] p-5 sm:p-7 space-y-5 shadow-md">
      <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-stone-200">
        <div className="flex items-center gap-2">
          <span className="font-jp text-xs font-black text-[#b51f37] px-2 py-0.5 rounded bg-white border border-stone-300">
            神経衰弱
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-[#14274e]">
            Lật Thẻ Trí Nhớ ({matched.length}/6 cặp)
          </span>
        </div>
        <span className="text-xs font-bold text-stone-600 bg-white px-3 py-1 border border-stone-300 rounded-lg">
          Lật sai: {mistakes}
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
              style={{ perspective: '800px' }}
              className="h-24 sm:h-28 w-full cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
            >
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  transform: isOpen ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  transition: 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1)'
                }}
                className="relative w-full h-full"
              >
                {/* Mặt úp: họa tiết thẻ bài Nhật xanh navy viền vàng kim */}
                <div
                  style={{ backfaceVisibility: 'hidden' }}
                  className="absolute inset-0 rounded-xl bg-[#14274e] border-2 border-[#c8a253] shadow-sm flex items-center justify-center p-2 hover:brightness-110"
                >
                  <div className="w-full h-full rounded-lg border border-[#e3c67f]/55 flex items-center justify-center">
                    <span className="font-jp text-xl font-black text-[#e8cf8e]">漢</span>
                  </div>
                </div>

                {/* Mặt ngửa: nền giấy kem sắc nét */}
                <div
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                  className={
                    'absolute inset-0 rounded-xl border-2 flex items-center justify-center p-2 shadow-sm ' +
                    (isMatched
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                      : 'bg-[#fffdf7] border-[#14274e] text-[#14274e]')
                  }
                >
                  <span className={card.isJp ? 'font-jp text-3xl sm:text-4xl font-black' : 'text-xs sm:text-sm font-extrabold uppercase text-center leading-snug'}>
                    {card.text}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ── GHÉP CHỮ KANA ──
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
  const isVocabularyChallenge = MOVING_IDS.includes(gameId);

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
      showSpeedControl={isCanvas || gameId === 'kana_keyboard'}
      speedMode={speedMode}
      onChangeSpeed={setSpeedMode}
      playMode={playMode}
      onChangePlayMode={isVocabularyChallenge ? undefined : setPlayMode}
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
      ) : isVocabularyChallenge ? (
        gameId === 'kana_keyboard' ? (
          <VocabularyChallenge key={gameId + '_' + stage + '_' + restartKey} gameId={gameId}
            vocabPool={vPool} kanjiPool={kPool} level={activeLevel} stage={stage} paused={paused} speedMode={speedMode}
            onPlayingChange={setIsPlaying} onFinish={handleFinish} />
        ) : (
          <DistinctArcadeGames key={gameId + '_' + stage + '_' + restartKey} gameId={gameId}
            vocabPool={vPool} kanjiPool={kPool} level={activeLevel} stage={stage} paused={paused}
            onPlayingChange={setIsPlaying} onFinish={handleFinish} />
        )
      ) : isSkill ? (
        <JapaneseSkillGames
          gameId={gameId}
          level={activeLevel}
          stage={stage}
          vocabPool={vPool}
          kanjiPool={kPool}
          paused={paused}
          playMode={playMode}
          restartKey={restartKey}
          onPlayingChange={setIsPlaying}
          onWin={handleFinish}
          onLose={handleFinish}
        />
      ) : (
        <CanvasArcadeGames
          key={gameId + '_' + stage + '_' + restartKey}
          gameId={gameId}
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
