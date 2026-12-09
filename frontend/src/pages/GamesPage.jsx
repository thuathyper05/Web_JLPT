import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { vocabService, kanjiService } from '../services/api';
import { sounds } from '../services/sounds';
import GameArt from '../components/games/GameArt.jsx';
import GameLevelMap from '../components/games/GameLevelMap.jsx';
import GameScenes from '../components/games/GameScenes.jsx';
import FullscreenGameShell from '../components/games/FullscreenGameShell.jsx';
import WordMatchPage from './WordMatchPage.jsx';
import { Gamepad2, Star, Trophy } from 'lucide-react';

// Trung tâm Trò chơi tiếng Nhật đồ họa đẹp (15 trò chơi chia 2 nhóm GIẢI TRÍ & SUY LUẬN, có Bản đồ chọn màn 3 sao & Toàn màn hình sáng)
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const STORAGE_KEY = 'jlpt_game_stars_v2';

const ENTERTAINMENT_GAMES = [
  { id: 'frog', title: 'ẾCH QUA SÔNG', desc: 'Nhảy qua các hàng lá sen đang trôi, né thủy lôi đưa Kanji về đền Hán Việt' },
  { id: 'space', title: 'PHÒNG THỦ VŨ TRỤ', desc: 'Thiên thạch mang chữ Nhật rơi xuống, gõ nghĩa tiếng Việt để bắn tia năng lượng phá hủy' },
  { id: 'surf', title: 'LƯỚT SÓNG', desc: 'Lái ván 3 làn né đá ngầm, ăn từng đồng xu Kana ghép thành từ vựng' },
  { id: 'balloon', title: 'BÓNG BAY', desc: 'Ngắm bắn phi tiêu nổ bóng bay đúng nghĩa và né bóng bom gai đen' },
  { id: 'mole', title: 'ĐẬP CHUỘT KANJI', desc: 'Đập nhanh chuột Kanji bật lên liên tục, né bom đen giữ chuỗi combo' },
  { id: 'ninja', title: 'NINJA CHÉM CHỮ', desc: 'Vuốt kiếm Katana chém tách đôi tấm gỗ Kanji đang tung lên, né bom' },
  { id: 'kana_rain', title: 'MƯA HOA KANA', desc: 'Di chuyển giỏ tre hứng bông hoa anh đào mang đúng chữ Hiragana & Katakana' },
  { id: 'listen_bell', title: 'CHUÔNG GIÓ NGHE HIỂU', desc: 'Lắng nghe giọng đọc tiếng Nhật chuẩn và chọn chiếc chuông gió đúng nghĩa' }
];

const LOGIC_GAMES = [
  { id: 'particle_bridge', title: 'CÂY CẦU TRỢ TỪ', desc: 'Chọn đúng trợ từ は, が, を, に, で nối nhịp cầu gỗ qua suối' },
  { id: 'verb_dojo', title: 'VÕ ĐƯỜNG ĐỘNG TỪ', desc: 'Luyện chia động từ thể ます, て, ない, た, khả năng chuẩn JLPT' },
  { id: 'grammar_lantern', title: 'ĐÈN LỒNG NGỮ PHÁP', desc: 'Hoàn thiện cấu trúc ngữ pháp để thắp sáng dãy đèn lồng phố Nhật' },
  { id: 'detective', title: 'THÁM TỬ KANJI', desc: 'Truy tìm đúng chữ Kanji theo âm Hán Việt với tốc độ phản xạ' },
  { id: 'memory', title: 'LẬT THẺ TRÍ NHỚ', desc: 'Lật thẻ ghép cặp Kanji và Hán Việt rèn trí nhớ mặt chữ' },
  { id: 'scramble', title: 'GHÉP CHỮ KANA', desc: 'Sắp xếp các mảnh Kana thành từ vựng tiếng Nhật có nghĩa' },
  { id: 'wordmatch', title: 'NỐI TỪ THẦN TỐC', desc: 'Ghép nhanh cặp từ vựng tính giờ kỷ lục', direct: true }
];

export default function GamesPage() {
  const { currentLevel, recordWordProgress } = useApp();
  const activeLevel = currentLevel || 'N5';

  const [view, setView] = useState('lobby'); // 'lobby' | 'map' | 'play' | 'wordmatch'
  const [selectedGame, setSelectedGame] = useState(null);
  const [selectedStage, setSelectedStage] = useState(1);
  const [vocabList, setVocabList] = useState([]);
  const [kanjiList, setKanjiList] = useState([]);
  const [starsMap, setStarsMap] = useState(function () {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(function () {
    let mounted = true;
    async function loadData() {
      try {
        const [vRes, kRes] = await Promise.all([
          vocabService.getVocabularies({ level: activeLevel }),
          kanjiService.getKanji({ level: activeLevel })
        ]);
        if (!mounted) return;
        const vArr = (vRes && vRes.data && Array.isArray(vRes.data.data)) ? vRes.data.data : [];
        const kArr = (kRes && Array.isArray(kRes.data)) ? kRes.data : (Array.isArray(kRes) ? kRes : []);
        setVocabList(vArr);
        setKanjiList(kArr);
      } catch (err) {
        console.error('GamesPage loadData error:', err);
      }
    }
    loadData();
    return function () { mounted = false; };
  }, [activeLevel]);

  function getGameProgress(gameId) {
    const key = activeLevel + '_' + gameId;
    return starsMap[key] || {};
  }

  function getGameTotalStars(gameId) {
    const prog = getGameProgress(gameId);
    return Object.values(prog).reduce(function (sum, v) { return sum + (Number(v) || 0); }, 0);
  }

  function handleStageComplete(stageNum, livesLeft) {
    if (!selectedGame) return;
    const earned = livesLeft >= 3 ? 3 : livesLeft === 2 ? 2 : livesLeft === 1 ? 1 : 0;
    if (earned === 0) return;

    const key = activeLevel + '_' + selectedGame.id;
    setStarsMap(function (prev) {
      const next = Object.assign({}, prev);
      const curGame = Object.assign({}, next[key] || {});
      curGame[stageNum] = Math.max(curGame[stageNum] || 0, earned);
      next[key] = curGame;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (e) {}
      return next;
    });

    if (typeof recordWordProgress === 'function') {
      recordWordProgress('game_' + selectedGame.id + '_' + activeLevel + '_s' + stageNum, 'mastered');
    }
  }

  function handleOpenGame(g) {
    sounds.playFlip();
    setSelectedGame(g);
    if (g.direct) {
      setView('wordmatch');
    } else {
      setView('map');
    }
  }

  const allGames = ENTERTAINMENT_GAMES.concat(LOGIC_GAMES);
  const grandTotalStars = allGames.reduce(function (acc, g) {
    return acc + (g.direct ? 0 : getGameTotalStars(g.id));
  }, 0);

  function renderGameCard(g) {
    const earned = g.direct ? null : getGameTotalStars(g.id);
    return (
      <button
        key={g.id}
        type="button"
        onClick={function () { handleOpenGame(g); }}
        className="ui-card-interactive p-4 text-center flex flex-col items-center gap-3 cursor-pointer group"
      >
        <div className="w-full max-w-[180px] aspect-[18/11] overflow-hidden transition-transform duration-200 group-hover:scale-105">
          <GameArt id={g.id} />
        </div>

        <div className="space-y-1 w-full">
          <div className="flex items-center justify-center gap-1.5">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight mb-0">
              {g.title}
            </h3>
            {earned !== null && earned > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-black">
                <Star size={10} className="text-amber-400 fill-amber-400" />
                {earned}
              </span>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 leading-snug line-clamp-2 mb-0">
            {g.desc}
          </p>
        </div>
      </button>
    );
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-20 page-reveal">
      {/* Header gọn gàng, sạch sẽ */}
      {view === 'lobby' && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
              Trò chơi tiếng Nhật {activeLevel}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 mb-0">
              {allGames.length} trò chơi học tập | 10 màn mỗi trò
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-2xs shrink-0">
            <Trophy size={16} className="text-amber-500" />
            <span className="text-xs font-extrabold text-slate-900">{grandTotalStars} sao</span>
          </div>
        </div>
      )}

      {/* LOBBY CHIA 2 NHÓM GIẢI TRÍ & SUY LUẬN — RESPONSIVE 2 CỘT TRÊN MOBILE KHÔNG BỊ DÀI */}
      {view === 'lobby' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-0">
                Giải trí & Phản xạ
              </h2>
              <div className="h-px flex-1 bg-slate-200/80" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {ENTERTAINMENT_GAMES.map(renderGameCard)}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-0">
                Suy luận & Ngữ pháp
              </h2>
              <div className="h-px flex-1 bg-slate-200/80" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {LOGIC_GAMES.map(renderGameCard)}
            </div>
          </section>
        </div>
      )}

      {/* BẢN ĐỒ CHỌN MÀN UỐN LƯỢN (NHƯ ẢNH 2 & 3) */}
      {view === 'map' && selectedGame && (
        <GameLevelMap
          game={selectedGame}
          level={activeLevel}
          progress={getGameProgress(selectedGame.id)}
          onSelectStage={function (stageNum) {
            setSelectedStage(stageNum);
            setView('play');
          }}
          onBack={function () {
            setView('lobby');
          }}
        />
      )}

      {/* CẢNH CHƠI GAME TOÀN MÀN HÌNH SÁNG CAO CẤP */}
      {view === 'play' && selectedGame && (
        <GameScenes
          game={selectedGame}
          gameId={selectedGame.id}
          level={activeLevel}
          stage={selectedStage}
          kanjiList={kanjiList}
          vocabList={vocabList}
          onStageComplete={handleStageComplete}
          onNextStage={function () {
            setSelectedStage(function (s) { return Math.min(10, s + 1); });
          }}
          onBack={function () {
            setView('map');
          }}
        />
      )}

      {/* NỐI TỪ THẦN TỐC (TOÀN MÀN HÌNH SÁNG) */}
      {view === 'wordmatch' && (
        <FullscreenGameShell
          game={selectedGame}
          level={activeLevel}
          isPlaying={false}
          onExit={function () {
            sounds.playFlip();
            setView('lobby');
          }}
          guideText="Ghép nhanh các cặp từ vựng tiếng Nhật và nghĩa tiếng Việt tương ứng để lập kỷ lục thời gian."
        >
          <WordMatchPage />
        </FullscreenGameShell>
      )}
    </div>
  );
}
