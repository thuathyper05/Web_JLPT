import React, { useEffect, useRef, useState } from 'react';
import { Check, Sparkles, Award, X, ArrowRight } from 'lucide-react';
import { useApp, getLocalYMD } from '../context/AppContext';

export default function StreakCelebrationModal() {
  const { streakCelebration, dismissStreakCelebration, gamification } = useApp();
  const canvasRef = useRef(null);
  const [phase, setPhase] = useState('enter'); // 'enter' | 'count' | 'settled'

  useEffect(function () {
    if (!streakCelebration) return;
    setPhase('enter');
    const t1 = setTimeout(function () { setPhase('count'); }, 320);
    const t2 = setTimeout(function () { setPhase('settled'); }, 880);

    function onKeyDown(e) {
      if (e.key === 'Escape') dismissStreakCelebration();
    }
    window.addEventListener('keydown', onKeyDown);

    return function () {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [streakCelebration]);

  // Canvas 60fps pháo hoa cánh hoa Anh Đào và hạt sáng vàng kim
  useEffect(function () {
    if (!streakCelebration) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2 - 40;
    const colors = ['#f43f5e', '#fb7185', '#f59e0b', '#fbbf24', '#fda4af', '#ec4899'];
    const particles = [];

    for (let i = 0; i < 64; i++) {
      const angle = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.35;
      const speed = 3.2 + Math.random() * 6.8;
      const isPetal = i % 3 !== 0;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (1.8 + Math.random() * 2.5),
        size: isPetal ? (5.5 + Math.random() * 5) : (2.2 + Math.random() * 3.2),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.14,
        color: colors[i % colors.length],
        alpha: 1,
        decay: 0.008 + Math.random() * 0.007,
        isPetal: isPetal,
        sway: Math.random() * Math.PI * 2
      });
    }

    function drawPetal(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.6, p.size * 0.85, p.size * 0.6, 0, p.size);
      ctx.bezierCurveTo(-p.size * 0.85, p.size * 0.6, -p.size * 0.85, -p.size * 0.6, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }

    function drawSpark(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * p.size * 1.4, Math.sin(a) * p.size * 1.4);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * p.size * 0.45, Math.sin(a + Math.PI / 4) * p.size * 0.45);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function loop() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = 0;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (p.alpha <= 0.01) continue;
        alive++;
        p.sway += 0.05;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.14;
        p.x += p.vx + (p.isPetal ? Math.sin(p.sway) * 0.45 : 0);
        p.y += p.vy;
        p.rot += p.vrot;
        p.alpha -= p.decay;
        if (p.isPetal) {
          drawPetal(p);
        } else {
          drawSpark(p);
        }
      }
      if (alive > 0) {
        rafId = requestAnimationFrame(loop);
      }
    }

    rafId = requestAnimationFrame(loop);

    return function () {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [streakCelebration]);

  if (!streakCelebration) return null;

  const prevStreak = streakCelebration.prevStreak || 0;
  const newStreak = streakCelebration.newStreak || 1;
  const targetWords = streakCelebration.targetWords || 10;
  const todayWords = streakCelebration.todayWords || targetWords;
  const bonusXp = streakCelebration.bonusXp || 25;

  // Xây dựng thanh 7 ngày tuần này (T2 đến CN)
  const now = new Date();
  const dow = now.getDay();
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMon);
  const todayStr = getLocalYMD(now);
  const dayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const dailyCounts = (gamification && gamification.daily_study_counts) ? gamification.daily_study_counts : {};

  const weekItems = dayLabels.map(function (label, idx) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const dStr = getLocalYMD(d);
    const isToday = dStr === todayStr;
    const count = isToday ? todayWords : (parseInt(dailyCounts[dStr], 10) || 0);
    const met = count >= targetWords;
    return { label: label, isToday: isToday, met: met };
  });

  const shownNumber = phase === 'enter' ? prevStreak : newStreak;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="streak-celebration-title"
    >
      <style>{`
        @keyframes streakCardIn {
          0% { opacity: 0; transform: scale(0.86) translateY(20px); }
          65% { opacity: 1; transform: scale(1.02) translateY(-3px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes streakRippleOut {
          0% { transform: scale(0.75); opacity: 0.72; }
          100% { transform: scale(1.85); opacity: 0; }
        }
        @keyframes streakFlameFloat {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-4px) scale(1.06); }
        }
        @keyframes streakNumPop {
          0% { opacity: 0; transform: translateY(18px) scale(0.72); }
          65% { opacity: 1; transform: translateY(-4px) scale(1.12); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes streakRaySpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .streak-card-in { animation: streakCardIn 0.48s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .streak-ripple-1 { animation: streakRippleOut 2.2s ease-out infinite; }
        .streak-ripple-2 { animation: streakRippleOut 2.2s ease-out 0.75s infinite; }
        .streak-flame-float { animation: streakFlameFloat 2.4s ease-in-out infinite; }
        .streak-num-pop { animation: streakNumPop 0.52s cubic-bezier(0.22, 1, 0.36, 1) both; }
        .streak-ray-spin { animation: streakRaySpin 24s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .streak-card-in, .streak-ripple-1, .streak-ripple-2, .streak-flame-float, .streak-num-pop, .streak-ray-spin {
            animation: none !important;
          }
        }
      `}</style>

      {/* Backdrop sáng mờ cao cấp */}
      <div
        className="absolute inset-0 bg-slate-900/35 backdrop-blur-sm transition-opacity"
        onClick={dismissStreakCelebration}
      />

      {/* Canvas Pháo hoa Sakura & Ánh kim 60fps */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-10"
        aria-hidden="true"
      />

      {/* Thẻ Chúc Mừng Tăng Chuỗi */}
      <div
        className="streak-card-in relative z-20 w-full max-w-[420px] rounded-[28px] border border-amber-200/90 shadow-[0_24px_70px_-15px_rgba(244,63,94,0.28)] overflow-hidden"
        style={{
          background: 'linear-gradient(160deg, #fffdf9 0%, #ffffff 48%, #fff5f7 100%)'
        }}
      >
        {/* Họa tiết sóng Nhật Seigaiha mờ phía nền trên */}
        <svg
          viewBox="0 0 420 180"
          className="pointer-events-none absolute top-0 left-0 w-full h-44 opacity-55"
          aria-hidden="true"
        >
          <defs>
            <pattern id="streakSeigaiha" x="0" y="0" width="48" height="24" patternUnits="userSpaceOnUse">
              <path d="M0 24 A24 24 0 0 1 48 24" fill="none" stroke="#fbbf24" strokeWidth="0.9" opacity="0.28" />
              <path d="M8 24 A16 16 0 0 1 40 24" fill="none" stroke="#f472b6" strokeWidth="0.8" opacity="0.22" />
            </pattern>
          </defs>
          <rect width="420" height="180" fill="url(#streakSeigaiha)" />
        </svg>

        {/* Nút đóng góc phải */}
        <button
          type="button"
          onClick={dismissStreakCelebration}
          aria-label="Đóng thông báo tăng chuỗi"
          className="absolute top-3.5 right-3.5 z-30 w-9 h-9 rounded-full bg-white/90 hover:bg-rose-50 border border-slate-200/80 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        <div className="relative z-10 px-6 pt-8 pb-6 text-center">
          {/* Nhãn hoàn thành mục tiêu */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/90 text-amber-800 text-[11px] font-extrabold tracking-wide uppercase mb-5">
            <Award size={13} className="text-amber-600" />
            <span>Hoàn thành mục tiêu {todayWords}/{targetWords} từ</span>
          </div>

          {/* Cụm Ngọn Lửa Nhật Bản + Hào quang đồng tâm */}
          <div className="relative mx-auto w-32 h-32 flex items-center justify-center mb-3">
            {/* Tia sáng xoay chậm */}
            <svg
              viewBox="0 0 140 140"
              className="streak-ray-spin absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(function (deg) {
                return (
                  <line
                    key={deg}
                    x1="70"
                    y1="8"
                    x2="70"
                    y2="24"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity="0.45"
                    transform={'rotate(' + deg + ' 70 70)'}
                  />
                );
              })}
            </svg>

            {/* 2 vòng sóng lan tỏa */}
            <span className="streak-ripple-1 absolute w-20 h-20 rounded-full border-2 border-amber-400/70 pointer-events-none" aria-hidden="true" />
            <span className="streak-ripple-2 absolute w-20 h-20 rounded-full border-2 border-rose-400/60 pointer-events-none" aria-hidden="true" />

            {/* Nền tròn mặt trời Hinomaru ấm */}
            <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-amber-100 via-orange-100 to-rose-100 border-2 border-amber-300/90 shadow-[0_10px_28px_rgba(245,158,11,0.28)] flex items-center justify-center">
              <svg
                viewBox="0 0 64 64"
                className="streak-flame-float w-14 h-14 drop-shadow-[0_4px_10px_rgba(244,63,94,0.35)]"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="celebFlameOuter" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#e11d48" />
                    <stop offset="55%" stopColor="#f97316" />
                    <stop offset="100%" stopColor="#fbbf24" />
                  </linearGradient>
                  <linearGradient id="celebFlameInner" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#fb923c" />
                    <stop offset="100%" stopColor="#fef08a" />
                  </linearGradient>
                </defs>
                {/* Ngọn lửa ngoài */}
                <path
                  d="M33 6 C35 16, 48 22, 48 37 C48 48.5, 40.5 56, 32 56 C21.5 56, 15 47.5, 15 37.5 C15 29, 20.5 23, 23 18 C23.5 23, 26.5 25, 28 24 C27 17, 29.5 11, 33 6 Z"
                  fill="url(#celebFlameOuter)"
                />
                {/* Ngọn lửa lõi sáng */}
                <path
                  d="M32 24 C34 31, 41 34, 41 42.5 C41 48.8, 37 53, 32 53 C26.5 53, 23 48.5, 23 42.5 C23 36.5, 27.5 32.5, 32 24 Z"
                  fill="url(#celebFlameInner)"
                />
                {/* Lõi trắng ấm */}
                <ellipse cx="32" cy="46.5" rx="4.2" ry="5.2" fill="#fffbeb" opacity="0.92" />
              </svg>
            </div>
          </div>

          {/* Số chuỗi bật nảy + nhãn tăng chuỗi */}
          <div className="mb-1">
            <div
              key={shownNumber}
              className={
                'inline-flex items-baseline justify-center gap-1.5 ' +
                (phase !== 'enter' ? 'streak-num-pop' : '')
              }
            >
              <span className="text-5xl font-black tracking-tight bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 bg-clip-text text-transparent leading-none">
                {shownNumber}
              </span>
              <span className="text-lg font-extrabold text-slate-800">ngày</span>
            </div>
          </div>

          <h2 id="streak-celebration-title" className="text-lg font-extrabold text-slate-900 tracking-tight mb-1">
            {newStreak === 1 ? 'Khởi động chuỗi học tập mới' : 'Chuỗi học tập vừa tăng thêm 1 ngày'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto mb-4">
            Bạn đã hoàn thành đủ chỉ tiêu hôm nay. Hãy duy trì đủ mục tiêu mỗi ngày để giữ vững ngọn lửa chuỗi nhé.
          </p>

          {/* Huy hiệu thưởng */}
          <div className="flex items-center justify-center gap-2 mb-5">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-rose-50 border border-rose-200/80 text-rose-700 text-xs font-extrabold">
              <Sparkles size={13} />
              <span>+1 Ngày chuỗi</span>
            </span>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-extrabold">
              <span>+{bonusXp} XP thưởng</span>
            </span>
          </div>

          {/* Dải 7 ngày trong tuần */}
          <div className="rounded-2xl bg-white/90 border border-pink-100/90 px-3 py-2.5 mb-5">
            <div className="grid grid-cols-7 gap-1">
              {weekItems.map(function (w) {
                return (
                  <div key={w.label} className="flex flex-col items-center gap-1">
                    <div
                      className={
                        'w-7 h-7 rounded-full flex items-center justify-center transition-all ' +
                        (w.isToday
                          ? 'bg-gradient-to-tr from-rose-500 to-amber-500 text-white shadow-sm ring-4 ring-amber-100 scale-105'
                          : w.met
                          ? 'bg-emerald-50 text-emerald-600 border border-emerald-300'
                          : 'bg-slate-50 text-slate-300 border border-slate-200/80')
                      }
                    >
                      {w.met ? <Check size={13} strokeWidth={3} /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                    </div>
                    <span className={'text-[10px] font-bold ' + (w.isToday ? 'text-rose-600' : 'text-slate-500')}>
                      {w.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Nút hành động chính */}
          <button
            type="button"
            onClick={dismissStreakCelebration}
            className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-rose-600 via-pink-600 to-amber-500 hover:brightness-105 text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
          >
            <span>Tiếp tục chinh phục JLPT</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
