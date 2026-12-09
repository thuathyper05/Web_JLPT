import React from 'react';

// Kho tranh minh họa SVG hoạt hình vector chất lượng cao cho từng trò chơi
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

export default function GameArt({ id, className }) {
  const cls = 'w-full h-full ' + (className || '');

  if (id === 'frog') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <defs>
          <linearGradient id="frogWater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <rect width="180" height="110" rx="14" fill="url(#frogWater)" />
        <ellipse cx="42" cy="76" rx="22" ry="13" fill="#4ade80" stroke="#16a34a" strokeWidth="2" />
        <ellipse cx="138" cy="78" rx="22" ry="13" fill="#4ade80" stroke="#16a34a" strokeWidth="2" />
        <ellipse cx="90" cy="54" rx="28" ry="16" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
        <circle cx="90" cy="44" r="14" fill="#86efac" stroke="#15803d" strokeWidth="2" />
        <circle cx="82" cy="34" r="5" fill="#fff" stroke="#15803d" strokeWidth="1.5" />
        <circle cx="98" cy="34" r="5" fill="#fff" stroke="#15803d" strokeWidth="1.5" />
        <circle cx="82" cy="34" r="2.2" fill="#0f172a" />
        <circle cx="98" cy="34" r="2.2" fill="#0f172a" />
        <path d="M84 48 Q90 53 96 48" fill="none" stroke="#15803d" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="30" r="6" fill="#f472b6" opacity="0.9" />
        <circle cx="148" cy="28" r="5" fill="#fbcfe8" opacity="0.9" />
        <text x="42" y="80" textAnchor="middle" fontSize="11" fontWeight="900" fill="#14532d">山</text>
        <text x="138" y="82" textAnchor="middle" fontSize="11" fontWeight="900" fill="#14532d">川</text>
      </svg>
    );
  }

  if (id === 'space') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <defs>
          <linearGradient id="spaceBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1e1b4b" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
        </defs>
        <rect width="180" height="110" rx="14" fill="url(#spaceBg)" />
        <circle cx="25" cy="22" r="2" fill="#fde047" />
        <circle cx="155" cy="20" r="2.5" fill="#fef08a" />
        <circle cx="140" cy="45" r="1.5" fill="#fff" />
        <circle cx="48" cy="86" r="1.8" fill="#c4b5fd" />
        <circle cx="52" cy="34" r="16" fill="#f97316" stroke="#fdba74" strokeWidth="2" />
        <text x="52" y="39" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">日</text>
        <circle cx="128" cy="36" r="13" fill="#64748b" stroke="#cbd5e1" strokeWidth="1.5" />
        <text x="128" y="40" textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff">月</text>
        <line x1="90" y1="76" x2="62" y2="46" stroke="#38bdf8" strokeWidth="3.5" strokeLinecap="round" />
        <polygon points="90,64 102,94 90,88 78,94" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" />
        <circle cx="90" cy="80" r="4" fill="#0ea5e9" />
      </svg>
    );
  }

  if (id === 'surf') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <defs>
          <linearGradient id="sunsetSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#bae6fd" />
            <stop offset="55%" stopColor="#fed7aa" />
            <stop offset="56%" stopColor="#2dd4bf" />
            <stop offset="100%" stopColor="#0d9488" />
          </linearGradient>
        </defs>
        <rect width="180" height="110" rx="14" fill="url(#sunsetSky)" />
        <circle cx="132" cy="56" r="13" fill="#fef08a" />
        <path d="M0 72 Q45 64 90 72 T180 72" fill="none" stroke="#99f6e4" strokeWidth="2" opacity="0.8" />
        <path d="M0 90 Q45 82 90 90 T180 90" fill="none" stroke="#ccfbf1" strokeWidth="2" opacity="0.7" />
        <ellipse cx="90" cy="88" rx="22" ry="7" fill="#fb923c" stroke="#fff" strokeWidth="2" />
        <circle cx="90" cy="70" r="11" fill="#f59e0b" stroke="#78350f" strokeWidth="1.5" />
        <polygon points="81,62 84,54 88,60" fill="#f59e0b" />
        <polygon points="99,62 96,54 92,60" fill="#f59e0b" />
        <circle cx="86" cy="69" r="1.8" fill="#0f172a" />
        <circle cx="94" cy="69" r="1.8" fill="#0f172a" />
      </svg>
    );
  }

  if (id === 'balloon') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#e0f2fe" />
        <ellipse cx="38" cy="24" rx="18" ry="8" fill="#fff" opacity="0.85" />
        <ellipse cx="144" cy="26" rx="20" ry="9" fill="#fff" opacity="0.85" />
        <line x1="56" y1="62" x2="90" y2="100" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="90" y1="54" x2="90" y2="100" stroke="#94a3b8" strokeWidth="1.5" />
        <line x1="124" y1="62" x2="90" y2="100" stroke="#94a3b8" strokeWidth="1.5" />
        <circle cx="56" cy="46" r="18" fill="#facc15" stroke="#eab308" strokeWidth="2" />
        <circle cx="90" cy="36" r="20" fill="#f43f5e" stroke="#be123c" strokeWidth="2" />
        <circle cx="124" cy="46" r="18" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
        <text x="56" y="51" textAnchor="middle" fontSize="13" fontWeight="900" fill="#713f12">水</text>
        <text x="90" y="42" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fff">火</text>
        <text x="124" y="51" textAnchor="middle" fontSize="13" fontWeight="900" fill="#fff">木</text>
      </svg>
    );
  }

  if (id === 'mole') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#dcfce7" />
        <rect y="64" width="180" height="46" rx="10" fill="#86efac" />
        <ellipse cx="90" cy="84" rx="34" ry="11" fill="#78350f" />
        <path d="M68 82 C68 48 112 48 112 82 Z" fill="#a16207" stroke="#713f12" strokeWidth="2" />
        <circle cx="81" cy="64" r="2.5" fill="#0f172a" />
        <circle cx="99" cy="64" r="2.5" fill="#0f172a" />
        <ellipse cx="90" cy="70" rx="5" ry="3.5" fill="#fda4af" />
        <rect x="77" y="42" width="26" height="18" rx="4" fill="#fff" stroke="#713f12" strokeWidth="1.5" />
        <text x="90" y="55" textAnchor="middle" fontSize="12" fontWeight="900" fill="#0f172a">学</text>
        <rect x="124" y="22" width="26" height="14" rx="4" fill="#ef4444" transform="rotate(-24 124 22)" />
        <rect x="133" y="34" width="6" height="24" rx="2" fill="#d97706" transform="rotate(-24 133 34)" />
      </svg>
    );
  }

  if (id === 'detective') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#1e293b" />
        <polygon points="128,12 106,96 150,96" fill="#fde047" opacity="0.22" />
        {[34, 68, 102, 136].map(function (cx, i) {
          const isTarget = i === 3;
          return (
            <g key={cx}>
              <rect x={cx - 13} y="44" width="26" height="40" rx="6" fill={isTarget ? '#fef08a' : '#475569'} stroke={isTarget ? '#f59e0b' : '#64748b'} strokeWidth="2" />
              <text x={cx} y="70" textAnchor="middle" fontSize="14" fontWeight="900" fill={isTarget ? '#0f172a' : '#e2e8f0'}>
                {['木', '林', '森', '水'][i]}
              </text>
            </g>
          );
        })}
        <circle cx="136" cy="22" r="7" fill="#facc15" />
      </svg>
    );
  }

  if (id === 'memory') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#fdf2f8" />
        <rect x="34" y="24" width="38" height="58" rx="8" fill="#ec4899" transform="rotate(-12 53 53)" stroke="#be185d" strokeWidth="2" />
        <rect x="71" y="18" width="38" height="58" rx="8" fill="#fff" stroke="#f472b6" strokeWidth="2.5" />
        <text x="90" y="54" textAnchor="middle" fontSize="20" fontWeight="900" fill="#be185d">学</text>
        <rect x="108" y="24" width="38" height="58" rx="8" fill="#fce7f3" transform="rotate(12 127 53)" stroke="#f472b6" strokeWidth="2" />
        <text x="127" y="56" textAnchor="middle" fontSize="11" fontWeight="900" fill="#9d174d" transform="rotate(12 127 53)">HỌC</text>
      </svg>
    );
  }

  if (id === 'scramble') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#eef2ff" />
        <rect x="26" y="34" width="36" height="42" rx="8" fill="#3b82f6" />
        <text x="44" y="61" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">せ</text>
        <rect x="72" y="34" width="36" height="42" rx="8" fill="#8b5cf6" />
        <text x="90" y="61" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">ん</text>
        <rect x="118" y="34" width="36" height="42" rx="8" fill="#ec4899" />
        <text x="136" y="61" textAnchor="middle" fontSize="18" fontWeight="900" fill="#fff">せ</text>
      </svg>
    );
  }

  if (id === 'ninja') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#1e1b4b" />
        <circle cx="145" cy="24" r="14" fill="#fef08a" opacity="0.9" />
        <rect x="64" y="34" width="46" height="46" rx="8" fill="#fef3c7" stroke="#f59e0b" strokeWidth="2.5" transform="rotate(-10 87 57)" />
        <text x="87" y="65" textAnchor="middle" fontSize="22" fontWeight="900" fill="#78350f">刀</text>
        <path d="M24 88 Q90 48 158 22" fill="none" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
        <path d="M24 88 Q90 48 158 22" fill="none" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'kana_rain') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <defs>
          <linearGradient id="sakuraSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fdf2f8" />
            <stop offset="100%" stopColor="#fce7f3" />
          </linearGradient>
        </defs>
        <rect width="180" height="110" rx="14" fill="url(#sakuraSky)" />
        <circle cx="48" cy="30" r="14" fill="#fbcfe8" stroke="#db2777" strokeWidth="2" />
        <text x="48" y="35" textAnchor="middle" fontSize="13" fontWeight="900" fill="#831843">あ</text>
        <circle cx="128" cy="34" r="14" fill="#fbcfe8" stroke="#ec4899" strokeWidth="2" />
        <text x="128" y="39" textAnchor="middle" fontSize="13" fontWeight="900" fill="#831843">か</text>
        <circle cx="90" cy="52" r="15" fill="#f9a8d4" stroke="#be185d" strokeWidth="2" />
        <text x="90" y="57" textAnchor="middle" fontSize="14" fontWeight="900" fill="#831843">さ</text>
        <path d="M56 80 L124 80 L114 100 L66 100 Z" fill="#d97706" stroke="#78350f" strokeWidth="2" />
        <line x1="60" y1="90" x2="120" y2="90" stroke="#fef3c7" strokeWidth="2" />
      </svg>
    );
  }

  if (id === 'listen_bell') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#e0f2fe" />
        <line x1="20" y1="16" x2="160" y2="16" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
        {[50, 90, 130].map(function (cx, idx) {
          const fill = idx === 1 ? '#f43f5e' : '#38bdf8';
          return (
            <g key={cx}>
              <line x1={cx} y1="16" x2={cx} y2="30" stroke="#64748b" strokeWidth="2" />
              <path d={'M' + (cx - 14) + ' 52 A14 14 0 0 1 ' + (cx + 14) + ' 52 Z'} fill={fill} stroke="#ffffff" strokeWidth="2" />
              <rect x={cx - 6} y="58" width="12" height="32" rx="2" fill="#ffffff" stroke={fill} strokeWidth="1.5" />
            </g>
          );
        })}
        <text x="90" y="79" textAnchor="middle" fontSize="11" fontWeight="900" fill="#be123c">音</text>
      </svg>
    );
  }

  if (id === 'particle_bridge') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#ecfdf5" />
        <rect x="0" y="72" width="180" height="38" rx="8" fill="#67e8f9" />
        <path d="M18 76 Q90 36 162 76" fill="none" stroke="#e11d48" strokeWidth="10" strokeLinecap="round" />
        <path d="M22 64 Q90 26 158 64" fill="none" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />
        <circle cx="62" cy="46" r="12" fill="#ffffff" stroke="#059669" strokeWidth="2" />
        <text x="62" y="51" textAnchor="middle" fontSize="12" fontWeight="900" fill="#065f46">は</text>
        <circle cx="90" cy="38" r="13" fill="#fef08a" stroke="#d97706" strokeWidth="2" />
        <text x="90" y="43" textAnchor="middle" fontSize="13" fontWeight="900" fill="#92400e">を</text>
        <circle cx="118" cy="46" r="12" fill="#ffffff" stroke="#059669" strokeWidth="2" />
        <text x="118" y="51" textAnchor="middle" fontSize="12" fontWeight="900" fill="#065f46">に</text>
      </svg>
    );
  }

  if (id === 'verb_dojo') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#fffbeb" />
        <path d="M26 36 L90 14 L154 36 Z" fill="#dc2626" />
        <rect x="42" y="36" width="96" height="58" rx="6" fill="#ffffff" stroke="#d97706" strokeWidth="2.5" />
        <text x="90" y="64" textAnchor="middle" fontSize="16" fontWeight="900" fill="#92400e">食べて</text>
        <rect x="58" y="72" width="64" height="14" rx="4" fill="#fef3c7" />
        <text x="90" y="82" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#b45309">V-TE DOJO</text>
      </svg>
    );
  }

  if (id === 'grammar_lantern') {
    return (
      <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
        <rect width="180" height="110" rx="14" fill="#fff1f2" />
        <path d="M10 22 Q90 36 170 22" fill="none" stroke="#be123c" strokeWidth="2.5" />
        {[48, 90, 132].map(function (cx, idx) {
          return (
            <g key={cx}>
              <rect x={cx - 10} y="24" width="20" height="6" rx="2" fill="#78350f" />
              <ellipse cx={cx} cy="56" rx="18" ry="26" fill={idx === 1 ? '#fb7185' : '#fda4af'} stroke="#e11d48" strokeWidth="2" />
              <rect x={cx - 10} y="82" width="20" height="5" rx="2" fill="#78350f" />
            </g>
          );
        })}
        <text x="90" y="62" textAnchor="middle" fontSize="16" fontWeight="900" fill="#ffffff">文</text>
      </svg>
    );
  }

  // wordmatch fallback
  return (
    <svg viewBox="0 0 180 110" className={cls} aria-hidden="true">
      <rect width="180" height="110" rx="14" fill="#ecfdf5" />
      <circle cx="52" cy="44" r="20" fill="#fff" stroke="#10b981" strokeWidth="3" />
      <text x="52" y="49" textAnchor="middle" fontSize="12" fontWeight="900" fill="#065f46">学校</text>
      <circle cx="128" cy="66" r="20" fill="#10b981" />
      <text x="128" y="70" textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff">Trường</text>
      <line x1="70" y1="52" x2="110" y2="60" stroke="#34d399" strokeWidth="3" strokeDasharray="4 4" />
    </svg>
  );
}
