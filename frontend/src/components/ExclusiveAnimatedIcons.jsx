import React from 'react';

// Bộ 4 biểu tượng hoạt ảnh cao cấp độc quyền mang bản sắc Nhật Bản của web
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

export function AnimatedVocabScrollIcon() {
  return (
    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-blue-600 to-sky-500 shadow-[0_8px_20px_-6px_rgba(59,130,246,0.55)] flex items-center justify-center overflow-hidden">
      {/* Vệt sáng ánh kim quét nhẹ */}
      <span className="pointer-events-none absolute inset-y-0 w-7 bg-white/25 skew-x-[-20deg] jp-anim-shimmer" aria-hidden="true" />
      <svg viewBox="0 0 48 48" className="w-11 h-11 relative z-10" aria-hidden="true">
        <defs>
          <linearGradient id="jpBookCover" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e0e7ff" />
          </linearGradient>
        </defs>
        {/* Vòng quỹ đạo sao mảnh */}
        <circle cx="24" cy="24" r="20" fill="none" stroke="#ffffff" strokeWidth="1" strokeDasharray="3 5" opacity="0.35" className="jp-anim-orbit" />
        {/* Ký tự Nhật nhỏ bay nổi lên từ trang sách */}
        <text x="20" y="13" fill="#fef08a" fontSize="8" fontWeight="800" className="font-jp jp-anim-float-up">あ</text>
        <circle cx="34" cy="12" r="2.2" fill="#fbcfe8" className="jp-anim-twinkle" />

        {/* Sách mở 3D có trang lật sống động */}
        <g className="jp-anim-book">
          {/* Bìa dưới */}
          <path d="M9 19 C15 16.5, 20.5 17.5, 24 20.5 C27.5 17.5, 33 16.5, 39 19 L39 35.5 C33 33, 27.5 34, 24 37 C20.5 34, 15 33, 9 35.5 Z" fill="#1e3a8a" opacity="0.32" />
          {/* Trang trái */}
          <path d="M10.5 17.5 C16 15, 21 16, 24 19 L24 34.5 C21 32, 16 31, 10.5 33.5 Z" fill="url(#jpBookCover)" />
          {/* Trang phải cố định */}
          <path d="M37.5 17.5 C32 15, 27 16, 24 19 L24 34.5 C27 32, 32 31, 37.5 33.5 Z" fill="#dbeafe" />
          {/* Trang lật động ở giữa */}
          <g className="jp-anim-page-flip">
            <path d="M24 19 C27 15.8, 32 14.8, 36.2 17 L36.2 32.5 C32 30.5, 27 31.5, 24 34.5 Z" fill="#ffffff" />
            <line x1="27" y1="22" x2="33" y2="20.8" stroke="#6366f1" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="27" y1="26" x2="33" y2="24.8" stroke="#93c5fd" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          {/* Dòng chữ trang trái */}
          <line x1="14" y1="21.5" x2="20.5" y2="22.5" stroke="#4f46e5" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="14" y1="25.5" x2="20" y2="26.5" stroke="#818cf8" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="14" y1="29.5" x2="18.5" y2="30.2" stroke="#a5b4fc" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  );
}

export function AnimatedMasterCrestIcon() {
  return (
    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-500 to-emerald-600 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.55)] flex items-center justify-center overflow-hidden">
      <span className="pointer-events-none absolute inset-y-0 w-7 bg-white/25 skew-x-[-20deg] jp-anim-shimmer" aria-hidden="true" />
      <svg viewBox="0 0 48 48" className="w-11 h-11 relative z-10" aria-hidden="true">
        <defs>
          <linearGradient id="jpGoldCup" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        {/* Vầng tia sáng xoay nhẹ phía sau cúp */}
        <g className="jp-anim-orbit" opacity="0.45">
          <circle cx="24" cy="24" r="19" fill="none" stroke="#fef08a" strokeWidth="1.2" strokeDasharray="4 5" />
          <circle cx="24" cy="5" r="1.8" fill="#fef08a" />
          <circle cx="24" cy="43" r="1.8" fill="#ffffff" />
        </g>
        {/* Cúp vàng thành thạo nhịp thở mượt */}
        <g className="jp-anim-trophy">
          {/* Quai cúp trái phải */}
          <path d="M16 17 C11.5 17, 11.5 24, 16.5 24.5" fill="none" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M32 17 C36.5 17, 36.5 24, 31.5 24.5" fill="none" stroke="#fde68a" strokeWidth="2.2" strokeLinecap="round" />
          {/* Thân cúp */}
          <path d="M15.5 14 H32.5 L30.8 25.5 C30.2 29.2, 27.4 31.5, 24 31.5 C20.6 31.5, 17.8 29.2, 17.2 25.5 Z" fill="url(#jpGoldCup)" stroke="#ffffff" strokeWidth="1.1" />
          {/* Chân cúp */}
          <rect x="22" y="31.5" width="4" height="5" fill="#fbbf24" />
          <rect x="17" y="36" width="14" height="3.2" rx="1.6" fill="#fef08a" />
          {/* Ngôi sao trên thân cúp */}
          <path d="M24 17.5 L25.4 20.6 L28.7 21 L26.2 23.2 L26.9 26.5 L24 24.8 L21.1 26.5 L21.8 23.2 L19.3 21 L22.6 20.6 Z" fill="#ffffff" opacity="0.95" />
        </g>
        {/* 3 ngôi sao sáng lấp lánh lệch pha */}
        <path d="M11 11 L12 13 L14 14 L12 15 L11 17 L10 15 L8 14 L10 13 Z" fill="#fef08a" className="jp-anim-twinkle" />
        <path d="M38 10 L38.8 11.6 L40.4 12.4 L38.8 13.2 L38 14.8 L37.2 13.2 L35.6 12.4 L37.2 11.6 Z" fill="#ffffff" className="jp-anim-twinkle-delay" />
      </svg>
    </div>
  );
}

export function AnimatedReviewLanternIcon() {
  return (
    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 shadow-[0_8px_20px_-6px_rgba(249,115,22,0.55)] flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 48 48" className="w-11 h-11 relative z-10" aria-hidden="true">
        <defs>
          <linearGradient id="jpFlameOuter2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
          <linearGradient id="jpFlameInner2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#fde047" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="27" r="16" fill="#fef08a" opacity="0.24" className="jp-anim-twinkle" />
        <circle cx="16" cy="14" r="1.8" fill="#fef08a" className="jp-anim-ember-1" />
        <circle cx="32" cy="16" r="1.5" fill="#ffffff" className="jp-anim-ember-2" />
        <g className="jp-anim-flame">
          <path d="M24 8.5 C29.5 16, 36 20.5, 36 28.2 C36 35, 30.6 39.5, 24 39.5 C17.4 39.5, 12 35, 12 28.2 C12 22.8, 15.8 18.8, 18.4 15.8 C18.8 19.2, 20.6 20.5, 22 20.2 C21.1 15.8, 22.1 11.8, 24 8.5 Z" fill="url(#jpFlameOuter2)" />
          <path d="M24 19.5 C27.2 23.8, 29.6 26.5, 29.6 30.6 C29.6 34.2, 27.1 36.8, 24 36.8 C20.9 36.8, 18.4 34.2, 18.4 30.6 C18.4 27.2, 20.8 24.4, 24 19.5 Z" fill="url(#jpFlameInner2)" />
        </g>
      </svg>
    </div>
  );
}

export function AnimatedKanjiBrushIcon() {
  return (
    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-600 to-rose-700 shadow-[0_8px_20px_-6px_rgba(225,29,72,0.55)] flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 48 48" className="w-11 h-11 relative z-10" aria-hidden="true">
        <defs>
          <linearGradient id="jpBrushBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        {/* Ô giấy Genkoyoshi sáng nổi bật */}
        <rect x="7.5" y="7.5" width="33" height="33" rx="8" fill="#ffffff" opacity="0.96" />
        <line x1="24" y1="9.5" x2="24" y2="38.5" stroke="#fecdd3" strokeWidth="1" strokeDasharray="2 2" />
        <line x1="9.5" y1="24" x2="38.5" y2="24" stroke="#fecdd3" strokeWidth="1" strokeDasharray="2 2" />
        {/* Dấu đỏ Hanko nhỏ góc trái */}
        <rect x="11" y="11" width="5.5" height="5.5" rx="1.2" fill="#e11d48" className="jp-anim-twinkle" />
        {/* Nét mực thư pháp vẽ liên tục */}
        <path
          d="M13.5 30 Q20 21.5, 24.5 25.5 T35 29.5"
          fill="none"
          stroke="#be123c"
          strokeWidth="3"
          strokeLinecap="round"
          className="jp-anim-ink"
        />
        {/* Bút lông Fude chuyển động viết */}
        <g className="jp-anim-brush">
          <path d="M34 10 L38.5 14.5 L26 27 L21.5 22.5 Z" fill="url(#jpBrushBody)" stroke="#b45309" strokeWidth="0.7" />
          <path d="M21.5 22.5 L26 27 L18.8 29.8 Z" fill="#1e293b" />
        </g>
      </svg>
    </div>
  );
}

export function AnimatedAiCoachMascot({ size = 'lg' }) {
  const boxCls = size === 'sm' ? 'w-11 h-11' : size === 'md' ? 'w-14 h-14' : 'w-20 h-20';
  const imgCls = size === 'sm' ? 'w-9 h-9' : size === 'md' ? 'w-12 h-12' : 'w-[68px] h-[68px]';
  return (
    <div className={`relative ${boxCls} shrink-0 flex items-center justify-center`}>
      {/* Vòng sóng Ripple lan tỏa liên tục */}
      <span className="absolute inset-1 rounded-full border-2 border-rose-400/50 jp-anim-ripple pointer-events-none" aria-hidden="true" />
      {/* 2 vòng năng lượng xoay ngược chiều nhau + hoa anh đào quay quanh */}
      <svg viewBox="0 0 80 80" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="aiOrbitGrad1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="50%" stopColor="#f43f5e" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <g className="jp-anim-orbit">
          <circle cx="40" cy="40" r="36" fill="none" stroke="url(#aiOrbitGrad1)" strokeWidth="1.6" strokeDasharray="12 8 4 8" opacity="0.75" />
          <circle cx="40" cy="4" r="3" fill="#ec4899" />
          <circle cx="72" cy="56" r="2.2" fill="#f59e0b" />
        </g>
        <g className="jp-anim-orbit-rev">
          <circle cx="40" cy="40" r="30" fill="none" stroke="#fda4af" strokeWidth="1.1" strokeDasharray="6 10" opacity="0.6" />
          <circle cx="10" cy="40" r="2.4" fill="#fb7185" />
        </g>
      </svg>
      {/* Vầng sáng dịu sau linh vật */}
      <div className="absolute inset-2.5 rounded-full bg-gradient-to-tr from-rose-200/70 via-pink-100/60 to-amber-100/60 blur-[5px] pointer-events-none" aria-hidden="true" />
      {/* Logo Trợ lý AI tách nền hoạt ảnh sống động (nhún thở + nghiêng đầu) */}
      <img
        src="/ai-sensei-mascot-nobg.png"
        alt="AI Sensei"
        className={`relative z-10 ${imgCls} object-contain jp-anim-mascot-alive drop-shadow-[0_8px_14px_rgba(225,29,72,0.3)] select-none`}
      />
    </div>
  );
}

export function AnimatedStreakFlame({ active }) {
  return (
    <svg viewBox="0 0 32 32" className="w-6 h-6 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="streakFlameOuter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={active ? '#fb923c' : '#cbd5e1'} />
          <stop offset="100%" stopColor={active ? '#e11d48' : '#94a3b8'} />
        </linearGradient>
        <linearGradient id="streakFlameCore" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={active ? '#fef08a' : '#f1f5f9'} />
          <stop offset="100%" stopColor={active ? '#f59e0b' : '#cbd5e1'} />
        </linearGradient>
      </defs>
      {active && <circle cx="12" cy="8" r="1.4" fill="#fb923c" className="jp-anim-ember-1" />}
      {active && <circle cx="21" cy="9" r="1.2" fill="#fbbf24" className="jp-anim-ember-2" />}
      <g className={active ? 'jp-anim-flame' : ''}>
        <path
          d="M16 4 C20 9.5, 24.5 13, 24.5 18.5 C24.5 23.4, 20.7 27, 16 27 C11.3 27, 7.5 23.4, 7.5 18.5 C7.5 14.5, 10.2 11.5, 12 9.4 C12.4 11.8, 13.7 12.8, 14.6 12.5 C14 9.5, 14.8 6.5, 16 4 Z"
          fill="url(#streakFlameOuter)"
        />
        <path
          d="M16 12.5 C18.3 15.6, 20 17.5, 20 20.5 C20 23, 18.2 24.8, 16 24.8 C13.8 24.8, 12 23, 12 20.5 C12 18.2, 13.7 16, 16 12.5 Z"
          fill="url(#streakFlameCore)"
        />
      </g>
    </svg>
  );
}
