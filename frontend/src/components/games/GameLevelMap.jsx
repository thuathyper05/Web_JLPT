import React, { useState } from 'react';
import { ChevronLeft, Star, Lock, Play, Award } from 'lucide-react';
import { sounds } from '../../services/sounds';

// Bản đồ chọn màn chơi thiết kế RIÊNG BIỆT cho từng trò chơi (14 thế giới đồ họa sáng Nhật Bản)
// Mỗi game có phong cảnh nền vẽ tay SVG, kiểu đường đi, hình dáng nút màn và bảng màu riêng
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const WORLD_THEMES = {
  frog: {
    scene: 'pond',
    subtitle: 'Hồ Sen Nhật Bản • Nhảy lá sen qua sông',
    bgStyle: 'linear-gradient(180deg, #dcfce7 0%, #ecfeff 50%, #d1fae5 100%)',
    border: 'border-emerald-200',
    titleBg: 'bg-emerald-600 text-white border-b-4 border-emerald-800',
    pathColor: '#38bdf8',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-full',
    nodeActive: 'bg-lime-400 border-emerald-700 text-emerald-950 border-b-[5px]',
    nodeDone: 'bg-emerald-500 border-emerald-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/80 border-emerald-200 text-emerald-700/50 border-b-4',
    accentText: 'text-emerald-800',
    cta: 'bg-emerald-600 hover:bg-emerald-700 border-b-4 border-emerald-800 text-white'
  },
  space: {
    scene: 'cosmos',
    subtitle: 'Trạm Không Gian Ban Mai • Gõ nghĩa phá thiên thạch',
    bgStyle: 'linear-gradient(180deg, #e0e7ff 0%, #f3e8ff 52%, #e0f2fe 100%)',
    border: 'border-indigo-200',
    titleBg: 'bg-indigo-600 text-white border-b-4 border-indigo-800',
    pathColor: '#a5b4fc',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-full',
    nodeActive: 'bg-amber-300 border-indigo-700 text-indigo-950 border-b-[5px]',
    nodeDone: 'bg-indigo-500 border-indigo-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-indigo-200 text-indigo-400 border-b-4',
    accentText: 'text-indigo-800',
    cta: 'bg-indigo-600 hover:bg-indigo-700 border-b-4 border-indigo-800 text-white'
  },
  surf: {
    scene: 'ocean',
    subtitle: 'Bờ Biển Hoàng Hôn Shonan • Lướt sóng gom Kana',
    bgStyle: 'linear-gradient(180deg, #ffedd5 0%, #e0f2fe 45%, #ccfbf1 100%)',
    border: 'border-teal-200',
    titleBg: 'bg-teal-600 text-white border-b-4 border-teal-800',
    pathColor: '#2dd4bf',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-2xl',
    nodeActive: 'bg-orange-400 border-teal-800 text-white border-b-[5px]',
    nodeDone: 'bg-teal-500 border-teal-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/80 border-teal-200 text-teal-600/50 border-b-4',
    accentText: 'text-teal-800',
    cta: 'bg-teal-600 hover:bg-teal-700 border-b-4 border-teal-800 text-white'
  },
  balloon: {
    scene: 'sky',
    subtitle: 'Lễ Hội Bầu Trời Sakura • Bắn phi tiêu bóng bay',
    bgStyle: 'linear-gradient(180deg, #bae6fd 0%, #f0f9ff 55%, #fce7f3 100%)',
    border: 'border-sky-200',
    titleBg: 'bg-rose-500 text-white border-b-4 border-rose-700',
    pathColor: '#fda4af',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-full',
    nodeActive: 'bg-amber-300 border-rose-600 text-rose-950 border-b-[5px]',
    nodeDone: 'bg-rose-500 border-rose-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-sky-200 text-sky-500/60 border-b-4',
    accentText: 'text-rose-700',
    cta: 'bg-rose-500 hover:bg-rose-600 border-b-4 border-rose-700 text-white'
  },
  mole: {
    scene: 'meadow',
    subtitle: 'Khu Vườn Cỏ Xanh • Phản xạ đập chuột Kanji',
    bgStyle: 'linear-gradient(180deg, #ecfccb 0%, #dcfce7 55%, #fef3c7 100%)',
    border: 'border-lime-300',
    titleBg: 'bg-amber-600 text-white border-b-4 border-amber-800',
    pathColor: '#bef264',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-2xl',
    nodeActive: 'bg-amber-400 border-amber-800 text-amber-950 border-b-[5px]',
    nodeDone: 'bg-lime-600 border-lime-800 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-lime-300 text-lime-700/50 border-b-4',
    accentText: 'text-amber-800',
    cta: 'bg-amber-600 hover:bg-amber-700 border-b-4 border-amber-800 text-white'
  },
  ninja: {
    scene: 'fuji',
    subtitle: 'Võ Đường Bình Minh Phú Sĩ • Kiếm đạo Hán Tự',
    bgStyle: 'linear-gradient(180deg, #ffe4e6 0%, #fff1f2 48%, #fef3c7 100%)',
    border: 'border-rose-200',
    titleBg: 'bg-rose-600 text-white border-b-4 border-rose-800',
    pathColor: '#fb7185',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-xl',
    nodeActive: 'bg-amber-300 border-rose-700 text-rose-950 border-b-[5px]',
    nodeDone: 'bg-rose-500 border-rose-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-rose-200 text-rose-400 border-b-4',
    accentText: 'text-rose-800',
    cta: 'bg-rose-600 hover:bg-rose-700 border-b-4 border-rose-800 text-white'
  },
  kana_rain: {
    scene: 'sakura',
    subtitle: 'Công Viên Hoa Anh Đào • Hứng cánh hoa Kana',
    bgStyle: 'linear-gradient(180deg, #fdf2f8 0%, #fce7f3 55%, #dcfce7 100%)',
    border: 'border-pink-200',
    titleBg: 'bg-pink-600 text-white border-b-4 border-pink-800',
    pathColor: '#f9a8d4',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-full',
    nodeActive: 'bg-pink-500 border-pink-800 text-white border-b-[5px]',
    nodeDone: 'bg-rose-400 border-rose-600 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-pink-200 text-pink-400 border-b-4',
    accentText: 'text-pink-800',
    cta: 'bg-pink-600 hover:bg-pink-700 border-b-4 border-pink-800 text-white'
  },
  listen_bell: {
    scene: 'veranda',
    subtitle: 'Hiên Nhà Chuông Gió Kyoto • Luyện nghe tinh tế',
    bgStyle: 'linear-gradient(180deg, #e0f2fe 0%, #ecfeff 55%, #f0fdfa 100%)',
    border: 'border-cyan-200',
    titleBg: 'bg-sky-600 text-white border-b-4 border-sky-800',
    pathColor: '#7dd3fc',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-full',
    nodeActive: 'bg-cyan-400 border-sky-800 text-sky-950 border-b-[5px]',
    nodeDone: 'bg-sky-500 border-sky-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-cyan-200 text-sky-400 border-b-4',
    accentText: 'text-sky-800',
    cta: 'bg-sky-600 hover:bg-sky-700 border-b-4 border-sky-800 text-white'
  },
  particle_bridge: {
    scene: 'bridge',
    subtitle: 'Cây Cầu Đỏ Đền Thần • Nối nhịp trợ từ chuẩn xác',
    bgStyle: 'linear-gradient(180deg, #d1fae5 0%, #ecfdf5 50%, #e0f2fe 100%)',
    border: 'border-teal-200',
    titleBg: 'bg-red-600 text-white border-b-4 border-red-800',
    pathColor: '#f87171',
    pathEdge: '#fef2f2',
    nodeShape: 'rounded-xl',
    nodeActive: 'bg-amber-300 border-red-700 text-red-950 border-b-[5px]',
    nodeDone: 'bg-red-500 border-red-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-teal-200 text-teal-500/60 border-b-4',
    accentText: 'text-red-700',
    cta: 'bg-red-600 hover:bg-red-700 border-b-4 border-red-800 text-white'
  },
  verb_dojo: {
    scene: 'dojo',
    subtitle: 'Sân Võ Đường Gỗ Hinoki • Chinh phục các thể động từ',
    bgStyle: 'linear-gradient(180deg, #fef3c7 0%, #fffbeb 55%, #ffedd5 100%)',
    border: 'border-amber-200',
    titleBg: 'bg-orange-600 text-white border-b-4 border-orange-800',
    pathColor: '#fbbf24',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-xl',
    nodeActive: 'bg-orange-500 border-orange-800 text-white border-b-[5px]',
    nodeDone: 'bg-amber-500 border-amber-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-amber-200 text-amber-500/60 border-b-4',
    accentText: 'text-orange-800',
    cta: 'bg-orange-600 hover:bg-orange-700 border-b-4 border-orange-800 text-white'
  },
  grammar_lantern: {
    scene: 'lantern',
    subtitle: 'Phố Cổ Đèn Lồng Asakusa • Thắp sáng ngữ pháp JLPT',
    bgStyle: 'linear-gradient(180deg, #fff1f2 0%, #ffe4e6 50%, #fef9c3 100%)',
    border: 'border-rose-200',
    titleBg: 'bg-pink-600 text-white border-b-4 border-pink-800',
    pathColor: '#fb7185',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-2xl',
    nodeActive: 'bg-yellow-300 border-pink-700 text-pink-950 border-b-[5px]',
    nodeDone: 'bg-pink-500 border-pink-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-rose-200 text-rose-400 border-b-4',
    accentText: 'text-pink-800',
    cta: 'bg-pink-600 hover:bg-pink-700 border-b-4 border-pink-800 text-white'
  },
  detective: {
    scene: 'study',
    subtitle: 'Văn Phòng Thám Tử Tokyo • Truy vết mặt chữ Kanji',
    bgStyle: 'linear-gradient(180deg, #f1f5f9 0%, #e0e7ff 55%, #fef3c7 100%)',
    border: 'border-slate-200',
    titleBg: 'bg-slate-700 text-white border-b-4 border-slate-900',
    pathColor: '#94a3b8',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-xl',
    nodeActive: 'bg-amber-300 border-slate-800 text-slate-900 border-b-[5px]',
    nodeDone: 'bg-slate-700 border-slate-900 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-slate-200 text-slate-400 border-b-4',
    accentText: 'text-slate-700',
    cta: 'bg-slate-700 hover:bg-slate-800 border-b-4 border-slate-900 text-white'
  },
  memory: {
    scene: 'sakura',
    subtitle: 'Vườn Giấy Gấp Origami • Ghép cặp Kanji & Hán Việt',
    bgStyle: 'linear-gradient(180deg, #fdf4ff 0%, #fce7f3 55%, #fff1f2 100%)',
    border: 'border-fuchsia-200',
    titleBg: 'bg-fuchsia-600 text-white border-b-4 border-fuchsia-800',
    pathColor: '#e879f9',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-2xl',
    nodeActive: 'bg-fuchsia-500 border-fuchsia-800 text-white border-b-[5px]',
    nodeDone: 'bg-pink-500 border-pink-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-fuchsia-200 text-fuchsia-400 border-b-4',
    accentText: 'text-fuchsia-800',
    cta: 'bg-fuchsia-600 hover:bg-fuchsia-700 border-b-4 border-fuchsia-800 text-white'
  },
  scramble: {
    scene: 'sky',
    subtitle: 'Xưởng Chữ Kana Bay Cao • Sắp xếp từ vựng chuẩn xác',
    bgStyle: 'linear-gradient(180deg, #dbeafe 0%, #eef2ff 55%, #fce7f3 100%)',
    border: 'border-blue-200',
    titleBg: 'bg-blue-600 text-white border-b-4 border-blue-800',
    pathColor: '#60a5fa',
    pathEdge: '#ffffff',
    nodeShape: 'rounded-2xl',
    nodeActive: 'bg-blue-500 border-blue-800 text-white border-b-[5px]',
    nodeDone: 'bg-indigo-500 border-indigo-700 text-white border-b-[5px]',
    nodeLock: 'bg-white/85 border-blue-200 text-blue-400 border-b-4',
    accentText: 'text-blue-800',
    cta: 'bg-blue-600 hover:bg-blue-700 border-b-4 border-blue-800 text-white'
  }
};

function WorldBackdrop({ scene }) {
  if (scene === 'pond') {
    return (
      <svg viewBox="0 0 900 320" className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-65" aria-hidden="true">
        <ellipse cx="95" cy="255" rx="68" ry="26" fill="#86efac" />
        <ellipse cx="810" cy="85" rx="75" ry="28" fill="#86efac" />
        <circle cx="78" cy="242" r="14" fill="#f472b6" />
        <circle cx="78" cy="242" r="5" fill="#fef08a" />
        <circle cx="825" cy="76" r="12" fill="#f9a8d4" />
        <path d="M40 70 Q70 50 100 70 T160 70" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.7" />
        <path d="M700 265 Q730 245 760 265 T820 265" fill="none" stroke="#ffffff" strokeWidth="3" opacity="0.7" />
      </svg>
    );
  }
  if (scene === 'cosmos') {
    return (
      <svg viewBox="0 0 900 320" className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-75" aria-hidden="true">
        <circle cx="110" cy="85" r="34" fill="#c7d2fe" />
        <ellipse cx="110" cy="85" rx="56" ry="12" fill="none" stroke="#818cf8" strokeWidth="3" transform="rotate(-18 110 85)" />
        <circle cx="795" cy="235" r="42" fill="#fbcfe8" />
        <circle cx="760" cy="65" r="5" fill="#fbbf24" />
        <circle cx="240" cy="260" r="4" fill="#6366f1" />
        <circle cx="630" cy="40" r="4.5" fill="#f472b6" />
      </svg>
    );
  }
  if (scene === 'fuji' || scene === 'dojo' || scene === 'lantern') {
    return (
      <svg viewBox="0 0 900 320" className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-65" aria-hidden="true">
        <circle cx="760" cy="82" r="42" fill="#fda4af" opacity="0.55" />
        <path d="M100 320 L340 130 L580 320 Z" fill="#cbd5e1" opacity="0.45" />
        <path d="M292 168 L340 130 L388 168 L362 178 L340 162 L318 178 Z" fill="#ffffff" />
        {/* Cổng Torii góc phải */}
        <g transform="translate(740, 200)" opacity="0.55">
          <rect x="0" y="18" width="90" height="8" rx="3" fill="#e11d48" />
          <rect x="8" y="34" width="74" height="6" fill="#e11d48" />
          <rect x="18" y="24" width="8" height="72" fill="#e11d48" />
          <rect x="64" y="24" width="8" height="72" fill="#e11d48" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 900 320" className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-65" aria-hidden="true">
      <ellipse cx="120" cy="70" rx="58" ry="22" fill="#ffffff" />
      <ellipse cx="775" cy="90" rx="64" ry="24" fill="#ffffff" />
      <circle cx="85" cy="255" r="24" fill="#fbcfe8" opacity="0.55" />
      <circle cx="815" cy="250" r="30" fill="#bae6fd" opacity="0.55" />
    </svg>
  );
}

export default function GameLevelMap({ game, level, progress, onSelectStage, onBack }) {
  const [filter, setFilter] = useState('all');
  const sharedTheme = game.id === 'kana_keyboard' ? WORLD_THEMES.scramble
    : game.id === 'sound_sequence' ? WORLD_THEMES.listen_bell : null;
  const theme = sharedTheme ? { ...sharedTheme, subtitle: game.desc } : WORLD_THEMES[game.id] || WORLD_THEMES.frog;
  const totalStages = 10;
  const stageStars = progress || {};

  let totalEarned = 0;
  let playedCount = 0;
  for (let i = 1; i <= totalStages; i++) {
    const st = stageStars[i] || 0;
    if (st > 0) {
      playedCount++;
      totalEarned += st;
    }
  }

  let highestUnlocked = 1;
  for (let s = 1; s <= totalStages; s++) {
    if ((stageStars[s] || 0) > 0 && s < totalStages) {
      highestUnlocked = s + 1;
    }
  }

  const row1 = [1, 2, 3, 4, 5];
  const row2 = [10, 9, 8, 7, 6];

  function renderStageNode(stageNum) {
    const stars = stageStars[stageNum] || 0;
    const isUnlocked = stageNum <= highestUnlocked;
    const isCurrent = stageNum === highestUnlocked;

    const dimmed = (filter === 'played' && stars === 0) || (filter === 'unplayed' && stars > 0);

    return (
      <div
        key={stageNum}
        className={'flex flex-col items-center gap-1.5 relative z-10 transition-opacity ' + (dimmed ? 'opacity-20 pointer-events-none' : '')}
      >
        <div className="flex items-center gap-0.5 bg-white/85 px-1.5 py-0.5 rounded-full shadow-2xs">
          {[1, 2, 3].map(function (stIdx) {
            return (
              <Star
                key={stIdx}
                size={12}
                className={stIdx <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-300'}
              />
            );
          })}
        </div>

        <button
          type="button"
          disabled={!isUnlocked}
          onClick={function () {
            if (!isUnlocked) return;
            sounds.playFlip();
            onSelectStage(stageNum);
          }}
          className={
            'game-round-node relative w-14 h-14 sm:w-16 sm:h-16 border-2 font-black text-lg flex items-center justify-center transition-all duration-200 ' +
            theme.nodeShape + ' ' +
            (isCurrent
              ? theme.nodeActive + ' shadow-lg scale-110 ring-4 ring-white cursor-pointer hover:scale-115 active:translate-y-0.5'
              : stars > 0
              ? theme.nodeDone + ' shadow-md hover:scale-105 cursor-pointer active:translate-y-0.5'
              : isUnlocked
              ? theme.nodeActive + ' cursor-pointer hover:scale-105'
              : theme.nodeLock + ' cursor-not-allowed')
          }
        >
          <span>{stageNum}</span>
          {!isUnlocked && (
            <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-white border border-slate-200 text-slate-400 flex items-center justify-center shadow-xs">
              <Lock size={11} />
            </span>
          )}
          {isCurrent && (
            <span className="absolute -top-3.5 px-2 py-0.5 bg-white text-slate-900 border border-slate-200 rounded-full text-[9px] font-black shadow-xs uppercase tracking-wider">
              Tiếp
            </span>
          )}
        </button>
      </div>
    );
  }

  return (
    <div
      className={'relative overflow-hidden rounded-3xl border-2 ' + theme.border + ' p-5 sm:p-8 shadow-lg space-y-6 animate-in fade-in duration-300'}
      style={{ background: theme.bgStyle }}
    >
      <WorldBackdrop scene={theme.scene} />

      {/* Thanh trên cùng gọn gàng */}
      <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={function () { sounds.playFlip(); onBack(); }}
          className="min-h-[40px] px-4 bg-white/95 hover:bg-white text-slate-800 border border-slate-200 border-b-2 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <ChevronLeft size={15} />
          <span>Thư viện trò chơi</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="px-3.5 py-1.5 bg-white/95 border border-slate-200 text-slate-700 text-xs font-extrabold rounded-full shadow-2xs">
            Đã vượt {playedCount}/{totalStages} màn
          </span>
          <span className="px-3.5 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black rounded-full inline-flex items-center gap-1 shadow-2xs">
            <Award size={14} className="text-amber-500" />
            {totalEarned}/{totalStages * 3} sao
          </span>
        </div>
      </div>

      {/* Bảng tên thế giới trò chơi riêng biệt */}
      <div className="relative z-10 text-center space-y-2.5">
        <div className={'inline-flex items-center gap-2.5 px-7 py-2.5 rounded-2xl shadow-md ' + theme.titleBg}>
          <span className="text-base sm:text-xl font-black tracking-wide uppercase">
            {game.title} — {level}
          </span>
        </div>
        <p className={'text-xs sm:text-sm font-bold mb-0 ' + theme.accentText}>
          {theme.subtitle}
        </p>

        {/* Bộ lọc màn gọn đẹp */}
        <div className="inline-flex items-center gap-1 bg-white/85 backdrop-blur-xs p-1 rounded-xl border border-white shadow-xs">
          {[
            { id: 'all', label: 'Tất cả (' + totalStages + ')' },
            { id: 'unplayed', label: 'Chưa chơi (' + (totalStages - playedCount) + ')' },
            { id: 'played', label: 'Đã xong (' + playedCount + ')' }
          ].map(function (f) {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={function () { sounds.playFlip(); setFilter(f.id); }}
                className={
                  'px-3 py-1.5 text-[11px] font-extrabold transition-all cursor-pointer ' +
                  (active ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-white')
                }
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bản đồ đường cong uốn lượn 2 hàng 10 màn */}
      <div className="relative z-10 max-w-3xl mx-auto py-4">
        <svg
          viewBox="0 0 760 230"
          className="hidden sm:block absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M 75 68 L 675 68 C 728 68, 728 178, 675 178 L 75 178"
            fill="none"
            stroke={theme.pathEdge}
            strokeWidth="26"
            strokeLinecap="round"
            opacity="0.92"
          />
          <path
            d="M 75 68 L 675 68 C 728 68, 728 178, 675 178 L 75 178"
            fill="none"
            stroke={theme.pathColor}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray="1 0"
            opacity="0.72"
          />
        </svg>

        <div className="space-y-9 sm:space-y-11 relative z-10">
          <div className="grid grid-cols-5 gap-2 sm:gap-4 justify-items-center">
            {row1.map(renderStageNode)}
          </div>
          <div className="grid grid-cols-5 gap-2 sm:gap-4 justify-items-center">
            {row2.map(renderStageNode)}
          </div>
        </div>
      </div>

      {/* Nút Chơi ngay màn hiện tại (3D tactile button) */}
      <div className="relative z-10 text-center pt-1">
        <button
          type="button"
          onClick={function () {
            sounds.playFlip();
            onSelectStage(highestUnlocked);
          }}
          className={'min-h-[48px] px-8 font-black text-sm shadow-md inline-flex items-center gap-2 transition-transform active:translate-y-0.5 cursor-pointer ' + theme.cta}
        >
          <Play size={16} fill="currentColor" />
          <span>Vào Màn {highestUnlocked} Ngay</span>
        </button>
      </div>
    </div>
  );
}
