import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { sounds } from '../../services/sounds';
import {
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  HelpCircle,
  Maximize2,
  Minimize2,
  Trophy,
  Gauge,
  Clock,
  Sparkles,
  X
} from 'lucide-react';

// Giao diện khung chơi Toàn màn hình (Light Japanese Gaming UI — tuyệt đối không dùng màu tối)
// Che hoàn toàn Sidebar/Header/Footer khi vào game, có thanh công cụ cao cấp, tạm dừng, xác nhận thoát, chỉnh tốc độ & chế độ chơi
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const HIGHSCORE_KEY = 'jlpt_game_highscores_v1';

export function getGameHighScore(gameId, level) {
  try {
    const raw = localStorage.getItem(HIGHSCORE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return Number(map[level + '_' + gameId]) || 0;
  } catch (e) {
    return 0;
  }
}

export function saveGameHighScore(gameId, level, score) {
  try {
    const raw = localStorage.getItem(HIGHSCORE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    const key = level + '_' + gameId;
    if (score > (Number(map[key]) || 0)) {
      map[key] = score;
      localStorage.setItem(HIGHSCORE_KEY, JSON.stringify(map));
    }
  } catch (e) {}
}

export default function FullscreenGameShell({
  game,
  level,
  stage,
  isPlaying,
  paused,
  onTogglePause,
  onRestart,
  onExit,
  guideText,
  showSpeedControl,
  speedMode,
  onChangeSpeed,
  playMode,
  onChangePlayMode,
  highScore,
  children
}) {
  const [muted, setMuted] = useState(function () { return sounds.isMuted(); });
  const [isBrowserFs, setIsBrowserFs] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  // Khóa cuộn trang web bên dưới & lắng nghe trạng thái Fullscreen trình duyệt
  useEffect(function () {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onFsChange() {
      setIsBrowserFs(Boolean(document.fullscreenElement));
    }
    function onKeyDown(e) {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        if (showGuide) {
          setShowGuide(false);
        } else if (isPlaying && !paused) {
          if (typeof onTogglePause === 'function') onTogglePause(true);
        }
      }
    }
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);

    return function () {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function handleToggleSound() {
    const next = !muted;
    sounds.setMuted(next);
    setMuted(next);
    if (!next) sounds.playFlip();
  }

  function handleToggleBrowserFullscreen() {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(function () {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
    } catch (e) {}
  }

  function handleRequestExit() {
    sounds.playFlip();
    if (isPlaying) {
      if (typeof onTogglePause === 'function') onTogglePause(true);
      setShowExitConfirm(true);
    } else {
      doCleanExit();
    }
  }

  function doCleanExit() {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
    setShowExitConfirm(false);
    onExit();
  }

  const shell = (
    <div
      className="fixed inset-0 z-[200] flex flex-col overflow-hidden animate-in fade-in duration-200"
      style={{
        background: 'linear-gradient(165deg, #fbfaf8 0%, #f4f8fb 55%, #fdf6f8 100%)'
      }}
    >
      {/* Trang trí nền giấy Washi & Núi Phú Sĩ tinh tế, thoáng mắt */}
      <div className="pointer-events-none select-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute -top-28 -right-20 w-96 h-96 rounded-full bg-rose-100/45 blur-3xl" />
        <div className="absolute -bottom-28 -left-20 w-96 h-96 rounded-full bg-sky-100/45 blur-3xl" />
      </div>

      {/* Thanh công cụ tối giản, gọn gàng, chuẩn UI/UX sản phẩm thật */}
      <header className="relative z-20 shrink-0 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 sm:px-6 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={handleRequestExit}
              className="min-h-[38px] px-3.5 bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 border-b-2 text-xs font-bold inline-flex items-center gap-1.5 transition-all active:translate-y-0.5 cursor-pointer shrink-0"
              title="Thoát trò chơi"
            >
              <LogOut size={14} />
              <span>Thoát</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight truncate mb-0">
                  {game ? game.title : 'TRÒ CHƠI JLPT'}
                </h2>
                <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[11px] font-bold rounded">
                  {level}{stage ? ' | Màn ' + stage : ''}
                </span>
                {highScore > 0 && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                    <Trophy size={11} className="text-amber-500" />
                    {highScore}đ
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Phải: Chế độ, Tốc độ, Tạm dừng, Chơi lại, Âm thanh, Hướng dẫn, Fullscreen */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {showSpeedControl && onChangeSpeed && (
              <div className="hidden md:flex items-center bg-slate-50 border border-slate-200 p-0.5 text-[11px] font-extrabold">
                <span className="px-1.5 text-slate-500 inline-flex items-center gap-1">
                  <Gauge size={12} />
                </span>
                {[
                  { id: 'slow', label: 'Chậm' },
                  { id: 'normal', label: 'Vừa' },
                  { id: 'fast', label: 'Nhanh' }
                ].map(function (sp) {
                  const active = speedMode === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={function () { sounds.playFlip(); onChangeSpeed(sp.id); }}
                      className={
                        'px-2 py-1 transition-colors cursor-pointer ' +
                        (active ? 'bg-pink-600 text-white' : 'text-slate-600 hover:bg-white')
                      }
                    >
                      {sp.label}
                    </button>
                  );
                })}
              </div>
            )}

            {onChangePlayMode && (
              <button
                type="button"
                onClick={function () {
                  sounds.playFlip();
                  onChangePlayMode(playMode === 'challenge' ? 'practice' : 'challenge');
                }}
                className={
                  'hidden sm:inline-flex min-h-[36px] px-2.5 text-[11px] font-extrabold items-center gap-1 border transition-colors cursor-pointer ' +
                  (playMode === 'challenge'
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800')
                }
                title="Đổi giữa Luyện tập không giới hạn thời gian và Thử thách tính giờ"
              >
                {playMode === 'challenge' ? <Clock size={13} /> : <Sparkles size={13} />}
                <span>{playMode === 'challenge' ? 'Thử thách' : 'Luyện tập'}</span>
              </button>
            )}

            {typeof onTogglePause === 'function' && (
              <button
                type="button"
                onClick={function () { sounds.playFlip(); onTogglePause(!paused); }}
                aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
                title={paused ? 'Tiếp tục' : 'Tạm dừng'}
                className="min-h-[36px] min-w-[36px] px-2.5 bg-white hover:bg-pink-50 border border-slate-200 text-slate-700 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                {paused ? <Play size={14} className="text-pink-600" /> : <Pause size={14} />}
                <span className="hidden lg:inline">{paused ? 'Tiếp tục' : 'Tạm dừng'}</span>
              </button>
            )}

            {typeof onRestart === 'function' && (
              <button
                type="button"
                onClick={function () { sounds.playFlip(); onRestart(); }}
                aria-label="Khởi động lại"
                title="Khởi động lại màn này"
                className="min-h-[36px] min-w-[36px] px-2 bg-white hover:bg-sky-50 border border-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer"
              >
                <RotateCcw size={14} />
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className={
                'min-h-[36px] min-w-[36px] px-2 border inline-flex items-center justify-center cursor-pointer ' +
                (muted
                  ? 'bg-slate-100 border-slate-200 text-slate-400'
                  : 'bg-white hover:bg-pink-50 border-slate-200 text-pink-600')
              }
            >
              {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>

            <button
              type="button"
              onClick={function () { sounds.playFlip(); setShowGuide(true); }}
              aria-label="Hướng dẫn chơi"
              title="Hướng dẫn chơi"
              className="min-h-[36px] min-w-[36px] px-2 bg-white hover:bg-amber-50 border border-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer"
            >
              <HelpCircle size={15} />
            </button>

            <button
              type="button"
              onClick={handleToggleBrowserFullscreen}
              aria-label={isBrowserFs ? 'Thu nhỏ màn hình' : 'Toàn màn hình trình duyệt'}
              title={isBrowserFs ? 'Thu nhỏ màn hình' : 'Toàn màn hình trình duyệt'}
              className="hidden sm:inline-flex min-h-[36px] min-w-[36px] px-2 bg-white hover:bg-sky-50 border border-slate-200 text-slate-700 items-center justify-center cursor-pointer"
            >
              {isBrowserFs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Vùng hiển thị trò chơi chính rộng tối đa */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 sm:py-5 flex flex-col items-center">
        <div className="w-full max-w-5xl my-auto">
          {children}
        </div>
      </main>

      {/* Overlay Tạm dừng (Màu sáng cao cấp) */}
      {paused && !showExitConfirm && !showGuide && (
        <div className="fixed inset-0 z-[130] bg-white/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-pink-200 shadow-2xl rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-pink-50 border border-pink-200 flex items-center justify-center text-pink-600">
              <Pause size={26} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900">Đang Tạm Dừng</h3>
              <p className="text-xs text-slate-500 mt-1">
                Nghỉ một chút rồi tiếp tục chinh phục {game ? game.title : 'màn chơi'} nhé!
              </p>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={function () { sounds.playFlip(); onTogglePause(false); }}
                className="w-full min-h-[46px] bg-gradient-to-r from-pink-600 to-rose-500 text-white font-black text-sm shadow-md hover:brightness-105 cursor-pointer inline-flex items-center justify-center gap-2"
              >
                <Play size={16} fill="white" />
                <span>Tiếp tục chơi</span>
              </button>
              {typeof onRestart === 'function' && (
                <button
                  type="button"
                  onClick={function () { sounds.playFlip(); onTogglePause(false); onRestart(); }}
                  className="w-full min-h-[42px] bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-extrabold text-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <RotateCcw size={14} />
                  <span>Chơi lại màn {stage}</span>
                </button>
              )}
              <button
                type="button"
                onClick={doCleanExit}
                className="w-full min-h-[42px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs cursor-pointer"
              >
                Thoát về bản đồ màn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hộp thoại Xác nhận thoát game khi đang chơi dở — Nền kính mờ sáng, không màu tối */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-[140] bg-white/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-rose-200 shadow-2xl rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
              <LogOut size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Thoát trò chơi hiện tại?</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Lượt chơi màn {stage} vẫn đang diễn ra. Nếu thoát ngay bây giờ, tiến độ của lượt này sẽ không được lưu.
              </p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={function () {
                  setShowExitConfirm(false);
                  if (typeof onTogglePause === 'function') onTogglePause(false);
                }}
                className="flex-1 min-h-[42px] bg-pink-600 hover:bg-pink-700 text-white font-black text-xs cursor-pointer"
              >
                Ở lại chơi tiếp
              </button>
              <button
                type="button"
                onClick={doCleanExit}
                className="flex-1 min-h-[42px] bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black text-xs cursor-pointer"
              >
                Thoát game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hộp thoại Hướng dẫn chơi — Nền kính mờ sáng */}
      {showGuide && (
        <div className="fixed inset-0 z-[140] bg-white/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-pink-200 shadow-2xl rounded-3xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 mb-0">
                Hướng dẫn: {game ? game.title : ''}
              </h3>
              <button
                type="button"
                onClick={function () { setShowGuide(false); }}
                className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                aria-label="Đóng hướng dẫn"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-pink-50/70 border border-pink-100 p-3.5 rounded-2xl mb-0">
              {guideText || (game ? game.desc : 'Hoàn thành các thử thách tiếng Nhật để ghi điểm cao và giành đủ 3 sao!')}
            </p>
            <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
              <li>Bạn có thể đổi tốc độ <b>Chậm / Vừa / Nhanh</b> ngay trên thanh công cụ phía trên.</li>
              <li>Chế độ <b>Luyện tập</b> không giới hạn thời gian; chế độ <b>Thử thách</b> tính giờ thưởng điểm cao hơn.</li>
              <li>Cuối mỗi màn chơi sẽ có bảng ôn tập nhanh những từ hoặc câu bạn vừa làm sai.</li>
            </ul>
            <button
              type="button"
              onClick={function () { setShowGuide(false); }}
              className="w-full min-h-[42px] bg-pink-600 hover:bg-pink-700 text-white font-black text-xs cursor-pointer"
            >
              Đã hiểu, sẵn sàng chơi!
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(shell, document.body);
  }
  return shell;
}
