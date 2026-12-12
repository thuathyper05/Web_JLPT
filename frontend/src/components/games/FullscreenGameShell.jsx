import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { stopSpeaking } from '../../services/api';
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
  const exitDialogRef = useRef(null);
  const stayButtonRef = useRef(null);
  const wasPausedBeforeExit = useRef(false);
  const wasPausedBeforeGuide = useRef(false);

  useEffect(() => {
    const dialog = exitDialogRef.current;
    if (!dialog) return;
    if (showExitConfirm && !dialog.open) {
      dialog.showModal();
      stayButtonRef.current?.focus();
    }
    if (!showExitConfirm && dialog.open) dialog.close();
  }, [showExitConfirm]);

  function closeGuide() {
    setShowGuide(false);
    onTogglePause?.(wasPausedBeforeGuide.current);
  }

  function cancelExit() {
    setShowExitConfirm(false);
    onTogglePause?.(wasPausedBeforeExit.current);
  }

  // Khóa cuộn trang web bên dưới & lắng nghe trạng thái Fullscreen trình duyệt
  useEffect(function () {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function onFsChange() {
      setIsBrowserFs(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);

    return function () {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', onFsChange);
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(function () {});
      }
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key !== 'Escape' || showExitConfirm || document.fullscreenElement) return;
      if (showGuide) closeGuide();
      else if (isPlaying) onTogglePause?.(!paused);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide, showExitConfirm, isPlaying, paused, onTogglePause]);

  useEffect(() => {
    if (!isPlaying || paused || !onTogglePause) return;
    function pauseWhenHidden() {
      if (document.hidden) onTogglePause(true);
    }
    document.addEventListener('visibilitychange', pauseWhenHidden);
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden);
  }, [isPlaying, paused, onTogglePause]);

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
      wasPausedBeforeExit.current = paused;
      if (typeof onTogglePause === 'function') onTogglePause(true);
      setShowExitConfirm(true);
    } else {
      doCleanExit();
    }
  }

  function doCleanExit() {
    stopSpeaking();
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(function () {});
    }
    setShowExitConfirm(false);
    onExit();
  }

  const shell = (
    <div
      className="game-shell-entry game-safe-shell fixed inset-0 z-[200] flex flex-col overflow-hidden"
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
          <div className="flex w-full items-center gap-2.5 sm:w-auto sm:gap-3.5 min-w-0">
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
                <h2 className="min-w-0 break-words text-sm sm:text-base font-extrabold text-slate-900 tracking-tight mb-0">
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
          <div className="game-actions flex w-full min-w-0 flex-wrap items-center gap-1 sm:w-auto sm:gap-2 [&_button]:touch-manipulation">
            {showSpeedControl && onChangeSpeed && (
              <div className="flex max-w-full items-center bg-slate-50 border border-slate-200 p-0.5 text-[11px] font-extrabold">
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
                  'inline-flex min-h-[36px] px-2.5 text-[11px] font-extrabold items-center gap-1 border transition-colors cursor-pointer ' +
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
              onClick={function () { sounds.playFlip(); wasPausedBeforeGuide.current = paused; if (isPlaying) onTogglePause?.(true); setShowGuide(true); }}
              aria-label="Hướng dẫn chơi"
              title="Hướng dẫn chơi"
              className="min-h-[36px] min-w-[36px] px-2 bg-white hover:bg-amber-50 border border-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer"
            >
              <HelpCircle size={15} />
            </button>

            <button
              type="button"
              onClick={handleToggleBrowserFullscreen}
              disabled={!document.fullscreenEnabled && !isBrowserFs}
              aria-label={isBrowserFs ? 'Thu nhỏ màn hình' : 'Toàn màn hình trình duyệt'}
              title={isBrowserFs ? 'Thu nhỏ màn hình' : 'Toàn màn hình trình duyệt'}
              className="inline-flex min-h-[36px] min-w-[36px] px-2 bg-white hover:bg-sky-50 border border-slate-200 text-slate-700 items-center justify-center cursor-pointer"
            >
              {isBrowserFs ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        </div>
      </header>

      {/* Vùng hiển thị trò chơi chính rộng tối đa */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 sm:py-5 flex flex-col items-center">
          <div className="w-full min-w-0 max-w-5xl sm:my-auto">
          {children}
        </div>
      </main>

      {/* Overlay Tạm dừng (Màu sáng cao cấp) */}
      {paused && !showExitConfirm && !showGuide && (
        <div className="fixed inset-0 learner-dialog-backdrop z-[130] bg-white/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="game-panel-reveal bg-white border border-pink-200 shadow-xl rounded-3xl p-4 sm:p-8 max-w-sm w-full max-h-full overflow-y-auto text-center space-y-5">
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
                className="w-full min-h-[46px] ui-button-primary text-white font-black text-sm cursor-pointer inline-flex items-center justify-center gap-2"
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
                onClick={handleRequestExit}
                className="w-full min-h-[42px] bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs cursor-pointer"
              >
                Thoát về bản đồ màn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hộp thoại Xác nhận thoát game khi đang chơi dở — Nền kính mờ sáng, không màu tối */}
      <dialog ref={exitDialogRef} className="game-exit-dialog" aria-labelledby="game-exit-title"
        aria-describedby="game-exit-description" onCancel={event => {
          event.preventDefault();
          cancelExit();
        }}>
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-700" aria-hidden="true">
            <LogOut size={19} />
          </div>
          <div>
            <h3 id="game-exit-title" className="text-lg font-extrabold">Thoát trò chơi?</h3>
            <p id="game-exit-description" className="mt-1 text-sm leading-relaxed text-slate-600">
              {stage ? 'Tiến độ của lượt chơi màn ' + stage + ' sẽ không được lưu khi thoát.' : 'Tiến độ của lượt chơi này sẽ không được lưu khi thoát.'}
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" className="study-action" onClick={doCleanExit}>Thoát game</button>
          <button type="button" className="study-action study-action-primary" ref={stayButtonRef} onClick={cancelExit}>
            Ở lại chơi tiếp
          </button>
        </div>
      </dialog>

      {/* Hộp thoại Hướng dẫn chơi — Nền kính mờ sáng */}
      {showGuide && (
        <div className="fixed inset-0 learner-dialog-backdrop z-[140] bg-white/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white border border-pink-200 shadow-2xl rounded-3xl p-4 sm:p-6 max-w-md w-full max-h-full overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-slate-900 mb-0">
                Hướng dẫn: {game ? game.title : ''}
              </h3>
              <button
                type="button"
                onClick={closeGuide}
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
              onClick={closeGuide}
              className="w-full min-h-[42px] ui-button-primary text-white font-black text-xs cursor-pointer"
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
