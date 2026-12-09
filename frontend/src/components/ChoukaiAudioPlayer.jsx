import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX } from 'lucide-react';

// TRÌNH PHÁT BĂNG NGHE CHOUKAI TỐI GIẢN CHUẨN PHÒNG THI NHẬT BẢN
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

function fmtTime(sec) {
  if (!isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

const SPEEDS = [1, 1.15, 0.85];

export default function ChoukaiAudioPlayer({ src, title, code }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);

  useEffect(function () {
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current.playbackRate = SPEEDS[0];
      setSpeedIdx(0);
    }
  }, [src]);

  function togglePlay() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().then(function () { setPlaying(true); }).catch(function () {});
    } else {
      el.pause();
      setPlaying(false);
    }
  }

  function skip(delta) {
    const el = audioRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(duration || 0, el.currentTime + delta));
    el.currentTime = next;
    setCurrentTime(next);
  }

  function handleSeek(e) {
    const el = audioRef.current;
    if (!el || !duration) return;
    const val = parseFloat(e.target.value);
    el.currentTime = val;
    setCurrentTime(val);
  }

  function cycleSpeed() {
    const nextIdx = (speedIdx + 1) % SPEEDS.length;
    setSpeedIdx(nextIdx);
    if (audioRef.current) {
      audioRef.current.playbackRate = SPEEDS[nextIdx];
    }
  }

  function toggleMute() {
    const el = audioRef.current;
    if (!el) return;
    el.muted = !muted;
    setMuted(!muted);
  }

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="bg-white border border-stone-300 rounded-xl shadow-xs px-4 py-3 space-y-2.5">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={function (e) { setDuration(e.currentTarget.duration || 0); }}
        onTimeUpdate={function (e) { setCurrentTime(e.currentTarget.currentTime || 0); }}
        onEnded={function () { setPlaying(false); }}
        onPause={function () { setPlaying(false); }}
        onPlay={function () { setPlaying(true); }}
      />

      {/* Dòng tiêu đề gọn 1 hàng */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-jp font-black text-[#14274e] shrink-0">聴解</span>
          <span className="text-stone-300 shrink-0">|</span>
          <span className="font-bold text-slate-800 truncate">{title || 'Băng thi chính thức'}</span>
          {code && <span className="text-[11px] font-semibold text-stone-400 shrink-0 hidden sm:inline">{code}</span>}
        </div>
        <span className={'text-[11px] font-bold shrink-0 ' + (playing ? 'text-[#b51f37]' : 'text-stone-400')}>
          {playing ? 'Đang phát' : 'Sẵn sàng'}
        </span>
      </div>

      {/* Thanh điều khiển chính */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Tạm dừng băng nghe' : 'Phát băng nghe'}
          className={
            'w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ' +
            (playing
              ? 'bg-[#b51f37] hover:bg-[#99182d] text-white'
              : 'bg-[#14274e] hover:bg-[#1e3a6e] text-white')
          }
        >
          {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={function () { skip(-10); }}
          title="Lùi 10 giây"
          aria-label="Lùi 10 giây"
          className="w-7 h-7 rounded-lg hover:bg-stone-100 text-stone-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          <RotateCcw size={14} />
        </button>

        <button
          type="button"
          onClick={function () { skip(10); }}
          title="Tua 10 giây"
          aria-label="Tua 10 giây"
          className="w-7 h-7 rounded-lg hover:bg-stone-100 text-stone-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          <RotateCw size={14} />
        </button>

        {/* Thanh tua tinh gọn */}
        <div className="flex-1 flex items-center gap-2 min-w-0">
          <span className="font-mono text-[11px] font-bold text-slate-700 w-10 text-right shrink-0">
            {fmtTime(currentTime)}
          </span>
          <div className="relative flex-1 h-5 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-stone-200 overflow-hidden">
              <div
                className="h-full bg-[#14274e] rounded-full transition-all duration-100"
                style={{ width: progress + '%' }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={duration || 0}
              step={0.5}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Vị trí băng nghe"
              className="absolute inset-0 w-full opacity-0 cursor-pointer"
            />
          </div>
          <span className="font-mono text-[11px] font-semibold text-stone-400 w-10 shrink-0">
            {fmtTime(duration)}
          </span>
        </div>

        {/* Tốc độ phát */}
        <button
          type="button"
          onClick={cycleSpeed}
          title="Đổi tốc độ phát"
          className="px-2 h-7 rounded-lg border border-stone-200 hover:border-stone-400 bg-stone-50 text-[11px] font-mono font-bold text-slate-700 cursor-pointer shrink-0 transition-colors"
        >
          {SPEEDS[speedIdx]}x
        </button>

        {/* Tắt/bật tiếng */}
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="w-7 h-7 rounded-lg hover:bg-stone-100 text-stone-600 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
        >
          {muted ? <VolumeX size={15} className="text-rose-600" /> : <Volume2 size={15} />}
        </button>
      </div>
    </div>
  );
}
