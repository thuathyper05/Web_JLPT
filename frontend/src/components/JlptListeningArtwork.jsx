import React from 'react';

// Tranh minh họa nét mực đen chuẩn đề thi giấy JLPT Choukai (4 khung 1 - 2 - 3 - 4)
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

function detectSceneType(q) {
  const text = ((q.q || '') + ' ' + (q.audioScript || '') + ' ' + (q.opts || []).join(' ')).toLowerCase();
  if (/時|分|じ|ふん|朝|夜|午後|午前|\d{1,2}:\d{2}/.test(text)) return 'clock';
  if (/雨|晴|曇|雪|傘|天気|あめ|はれ|かさ/.test(text)) return 'weather';
  if (/電車|バス|自転車|車|歩|駅|タクシー|ひこうき|飛行機/.test(text)) return 'transport';
  if (/右|左|まっすぐ|角|隣|前|後ろ|上|下|中|マップ|地図|道/.test(text)) return 'map';
  if (/食べ|飲|コーヒー|お茶|パン|りんご|料理|レストラン|メニュー|ランチ/.test(text)) return 'food';
  if (/曜日|月|日|カレンダー|予定|スケジュール|会議|テスト/.test(text)) return 'calendar';
  return 'situation';
}

function PanelIllustration({ type, idx, label }) {
  const stroke = '#334155';
  const accent = '#e11d48';

  if (type === 'clock') {
    const angles = [
      { h: -60, m: 0 },
      { h: 30, m: 180 },
      { h: 120, m: 90 },
      { h: 210, m: 270 }
    ][idx % 4];
    return (
      <svg viewBox="0 0 80 64" className="w-full h-16" aria-hidden="true">
        <circle cx="40" cy="32" r="22" fill="#ffffff" stroke={stroke} strokeWidth="2" />
        <circle cx="40" cy="14" r="1.3" fill={stroke} />
        <circle cx="58" cy="32" r="1.3" fill={stroke} />
        <circle cx="40" cy="50" r="1.3" fill={stroke} />
        <circle cx="22" cy="32" r="1.3" fill={stroke} />
        <line x1="40" y1="32" x2={40 + Math.cos((angles.h * Math.PI) / 180) * 11} y2={32 + Math.sin((angles.h * Math.PI) / 180) * 11} stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        <line x1="40" y1="32" x2={40 + Math.cos((angles.m * Math.PI) / 180) * 16} y2={32 + Math.sin((angles.m * Math.PI) / 180) * 16} stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="40" cy="32" r="2.2" fill={stroke} />
      </svg>
    );
  }

  if (type === 'weather') {
    return (
      <svg viewBox="0 0 80 64" className="w-full h-16" aria-hidden="true">
        {idx === 0 && (
          <g>
            <circle cx="40" cy="32" r="12" fill="#fef3c7" stroke={accent} strokeWidth="2" />
            <line x1="40" y1="11" x2="40" y2="16" stroke={accent} strokeWidth="2" strokeLinecap="round" />
            <line x1="40" y1="48" x2="40" y2="53" stroke={accent} strokeWidth="2" strokeLinecap="round" />
            <line x1="19" y1="32" x2="24" y2="32" stroke={accent} strokeWidth="2" strokeLinecap="round" />
            <line x1="56" y1="32" x2="61" y2="32" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        {idx === 1 && (
          <g>
            <path d="M24 38 H56 A9 9 0 0 0 54 21 A13 13 0 0 0 29 19 A9 9 0 0 0 24 38 Z" fill="#f1f5f9" stroke={stroke} strokeWidth="2" />
          </g>
        )}
        {idx === 2 && (
          <g>
            <path d="M22 33 Q40 12 58 33 Z" fill="#ffe4e6" stroke={stroke} strokeWidth="2" />
            <path d="M40 33 V49 A4 4 0 0 1 32 49" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
            <line x1="26" y1="16" x2="23" y2="21" stroke="#3b82f6" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="54" y1="16" x2="51" y2="21" stroke="#3b82f6" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}
        {idx >= 3 && (
          <g>
            <path d="M24 34 H56 A8 8 0 0 0 54 19 A12 12 0 0 0 30 17 A8 8 0 0 0 24 34 Z" fill="#f8fafc" stroke={stroke} strokeWidth="2" />
            <line x1="30" y1="40" x2="27" y2="48" stroke="#3b82f6" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="40" y1="40" x2="37" y2="48" stroke="#3b82f6" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="50" y1="40" x2="47" y2="48" stroke="#3b82f6" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        )}
      </svg>
    );
  }

  if (type === 'transport') {
    return (
      <svg viewBox="0 0 80 64" className="w-full h-16" aria-hidden="true">
        {idx === 0 && (
          <g>
            <rect x="20" y="14" width="40" height="30" rx="6" fill="#ffffff" stroke={stroke} strokeWidth="2" />
            <rect x="25" y="19" width="13" height="10" rx="2" fill="#e2e8f0" stroke={stroke} strokeWidth="1.2" />
            <rect x="42" y="19" width="13" height="10" rx="2" fill="#e2e8f0" stroke={stroke} strokeWidth="1.2" />
            <circle cx="28" cy="38" r="2.2" fill={accent} />
            <circle cx="52" cy="38" r="2.2" fill={accent} />
            <line x1="25" y1="44" x2="21" y2="52" stroke={stroke} strokeWidth="2" />
            <line x1="55" y1="44" x2="59" y2="52" stroke={stroke} strokeWidth="2" />
          </g>
        )}
        {idx === 1 && (
          <g>
            <rect x="16" y="18" width="48" height="24" rx="5" fill="#ffffff" stroke={stroke} strokeWidth="2" />
            <rect x="21" y="23" width="10" height="8" rx="1" fill="#e2e8f0" />
            <rect x="35" y="23" width="10" height="8" rx="1" fill="#e2e8f0" />
            <rect x="49" y="23" width="10" height="8" rx="1" fill="#e2e8f0" />
            <circle cx="26" cy="44" r="4.5" fill="#ffffff" stroke={stroke} strokeWidth="2" />
            <circle cx="54" cy="44" r="4.5" fill="#ffffff" stroke={stroke} strokeWidth="2" />
          </g>
        )}
        {idx === 2 && (
          <g>
            <circle cx="25" cy="42" r="9" fill="none" stroke={stroke} strokeWidth="2" />
            <circle cx="55" cy="42" r="9" fill="none" stroke={stroke} strokeWidth="2" />
            <path d="M25 42 L37 26 H49 L55 42 M37 26 L42 42" fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          </g>
        )}
        {idx >= 3 && (
          <g>
            <circle cx="40" cy="17" r="5" fill="#ffffff" stroke={stroke} strokeWidth="2" />
            <path d="M40 22 V36 M40 27 L31 33 M40 27 L49 32 M40 36 L33 50 M40 36 L48 50" fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          </g>
        )}
      </svg>
    );
  }

  if (type === 'map') {
    return (
      <svg viewBox="0 0 80 64" className="w-full h-16" aria-hidden="true">
        <line x1="12" y1="36" x2="68" y2="36" stroke="#cbd5e1" strokeWidth="8" />
        <line x1="40" y1="10" x2="40" y2="56" stroke="#cbd5e1" strokeWidth="8" />
        <rect x={idx === 0 ? 16 : idx === 1 ? 50 : idx === 2 ? 16 : 50} y={idx < 2 ? 14 : 42} width="16" height="14" rx="2" fill="#ffe4e6" stroke={accent} strokeWidth="2" />
        <circle cx="40" cy="52" r="3" fill={stroke} />
      </svg>
    );
  }

  if (type === 'calendar') {
    const dayNums = ['5', '12', '19', '26'];
    return (
      <svg viewBox="0 0 80 64" className="w-full h-16" aria-hidden="true">
        <rect x="18" y="12" width="44" height="40" rx="5" fill="#ffffff" stroke={stroke} strokeWidth="2" />
        <rect x="18" y="12" width="44" height="11" rx="4" fill="#ffe4e6" stroke={stroke} strokeWidth="1.5" />
        <text x="40" y="42" textAnchor="middle" fontSize="16" fontWeight="800" fill={accent}>{dayNums[idx % 4]}</text>
      </svg>
    );
  }

  if (type === 'food') {
    return (
      <svg viewBox="0 0 80 64" className="w-full h-16" aria-hidden="true">
        {idx % 2 === 0 ? (
          <g>
            <path d="M22 24 H52 V40 A10 10 0 0 1 42 50 H32 A10 10 0 0 1 22 40 Z" fill="#ffffff" stroke={stroke} strokeWidth="2" />
            <path d="M52 28 H57 A4 4 0 0 1 57 38 H52" fill="none" stroke={stroke} strokeWidth="2" />
            <path d="M31 18 Q33 14 31 11 M41 18 Q43 14 41 11" fill="none" stroke={accent} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <ellipse cx="40" cy="39" rx="21" ry="10" fill="#ffffff" stroke={stroke} strokeWidth="2" />
            <circle cx="34" cy="36" r="5" fill="#ffe4e6" stroke={accent} strokeWidth="1.5" />
            <circle cx="46" cy="37" r="4.5" fill="#fef3c7" stroke={stroke} strokeWidth="1.5" />
          </g>
        )}
      </svg>
    );
  }

  // Khung tình huống chuẩn đề thi giấy JLPT (nhân vật + bảng thoại)
  return (
    <svg viewBox="0 0 80 64" className="w-full h-16" aria-hidden="true">
      <rect x="14" y="10" width="52" height="44" rx="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="28" cy="27" r="6" fill="#f8fafc" stroke={stroke} strokeWidth="1.8" />
      <path d="M20 45 C20 37, 36 37, 36 45" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="40" y="18" width="21" height="15" rx="4" fill="#fff1f2" stroke={accent} strokeWidth="1.5" />
      <text x="50.5" y="28.5" textAnchor="middle" fontSize="9" fontWeight="800" fill={accent}>{idx + 1}</text>
      {label && (
        <line x1="40" y1="41" x2="60" y2="41" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function JlptListeningArtwork({ question }) {
  if (!question || !Array.isArray(question.opts) || question.opts.length === 0) return null;
  const sceneType = detectSceneType(question);

  return (
    <div className="p-3.5 rounded-2xl bg-[#faf8f2] border border-stone-300/80 space-y-2.5">
      <div className="flex items-center justify-between text-[11px] font-bold text-stone-500">
        <span className="font-jp">イラスト | Tranh minh họa đề nghe</span>
        <span>Quan sát 4 hình khi nghe băng</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {question.opts.slice(0, 4).map(function (opt, idx) {
          return (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-white border border-stone-200 flex flex-col items-center justify-between gap-1.5"
            >
              <div className="w-full flex items-center justify-between">
                <span className="w-5 h-5 rounded-full border border-stone-400 text-[10px] font-black text-stone-700 flex items-center justify-center">
                  {idx + 1}
                </span>
              </div>
              <PanelIllustration type={sceneType} idx={idx} label={opt} />
              <span className="font-jp text-[11px] font-semibold text-stone-600 text-center line-clamp-1">
                {opt}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
