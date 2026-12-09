import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { sounds } from '../services/sounds';
import { X } from 'lucide-react';

// Dialog chọn cấp độ JLPT tối giản, cao cấp: đúng 5 thẻ N5 - N1 gọn đẹp cho người mới
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

const STORAGE_KEY = 'jlpt_level_onboarded_v2';

const LEVELS = [
  { id: 'N5', label: 'CƠ BẢN', color: '#059669', light: '#d1fae5', border: '#6ee7b7', text: 'text-emerald-700', hover: 'hover:border-emerald-400 hover:bg-emerald-50/40' },
  { id: 'N4', label: 'SƠ CẤP', color: '#0284c7', light: '#e0f2fe', border: '#7dd3fc', text: 'text-sky-700', hover: 'hover:border-sky-400 hover:bg-sky-50/40' },
  { id: 'N3', label: 'TRUNG CẤP', color: '#4f46e5', light: '#e0e7ff', border: '#a5b4fc', text: 'text-indigo-700', hover: 'hover:border-indigo-400 hover:bg-indigo-50/40' },
  { id: 'N2', label: 'TRUNG CAO CẤP', color: '#ea580c', light: '#ffedd5', border: '#fdba74', text: 'text-orange-700', hover: 'hover:border-orange-400 hover:bg-orange-50/40' },
  { id: 'N1', label: 'CAO CẤP', color: '#e11d48', light: '#ffe4e6', border: '#fda4af', text: 'text-rose-700', hover: 'hover:border-rose-400 hover:bg-rose-50/40' }
];

// Biểu tượng cổng Torii & huy hiệu cấp độ Nhật Bản thiết kế riêng cho HYPER
function LevelEmblem({ id, color, light, border }) {
  return (
    <svg viewBox="0 0 88 76" className="w-20 h-16 mx-auto" aria-hidden="true">
      <circle cx="44" cy="38" r="32" fill={light} />
      {/* Mái cong cổng Torii Nhật Bản */}
      <path d="M14 24 Q44 17 74 24 L71 30 Q44 24 17 30 Z" fill={color} />
      <rect x="20" y="33" width="48" height="5" rx="2.5" fill={color} opacity="0.88" />
      <rect x="26" y="28" width="6" height="34" rx="2" fill={color} />
      <rect x="56" y="28" width="6" height="34" rx="2" fill={color} />
      {/* Biển tên cấp độ ở trung tâm */}
      <rect x="33" y="39" width="22" height="15" rx="4" fill="#ffffff" stroke={border} strokeWidth="2" />
      <text x="44" y="50" textAnchor="middle" fontSize="10" fontWeight="900" fill={color}>
        {id}
      </text>
    </svg>
  );
}

export default function LevelOnboardingModal() {
  const { currentLevel, setCurrentLevel, user, authModalOpen } = useApp();
  const [open, setOpen] = useState(false);

  useEffect(function () {
    if (authModalOpen) return;
    try {
      const uid = user && (user.id || user.email) ? String(user.id || user.email) : 'guest';
      const done = localStorage.getItem(STORAGE_KEY + '_' + uid);
      if (!done) {
        const timer = setTimeout(function () {
          setOpen(true);
        }, 420);
        return function () { clearTimeout(timer); };
      }
    } catch (e) {}
  }, [user, authModalOpen]);

  function handleSelect(levelId) {
    sounds.playLevelUp();
    if (typeof setCurrentLevel === 'function') {
      setCurrentLevel(levelId);
    }
    try {
      const uid = user && (user.id || user.email) ? String(user.id || user.email) : 'guest';
      localStorage.setItem(STORAGE_KEY + '_' + uid, levelId);
      localStorage.setItem(STORAGE_KEY + '_guest', levelId);
    } catch (e) {}
    setOpen(false);
  }

  function handleClose() {
    sounds.playFlip();
    try {
      const uid = user && (user.id || user.email) ? String(user.id || user.email) : 'guest';
      localStorage.setItem(STORAGE_KEY + '_' + uid, currentLevel || 'N5');
    } catch (e) {}
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="level-pick-title"
    >
      <div className="w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-pink-100 p-6 sm:p-8 relative animate-in zoom-in-95 duration-200">
        <button
          type="button"
          aria-label="Đóng"
          onClick={handleClose}
          className="absolute right-4 top-4 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="text-center space-y-1.5 mb-6">
          <span className="text-[11px] font-black uppercase tracking-widest text-pink-600 block">
            HYPER JAPANESE
          </span>
          <h2 id="level-pick-title" className="text-xl sm:text-2xl font-black text-slate-900">
            Chọn cấp độ JLPT của bạn
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mb-0">
            Bấm vào cấp độ mục tiêu để bắt đầu lộ trình học ngay
          </p>
        </div>

        {/* 5 nút 5 cấp độ gọn gàng, sạch sẽ, chuyên nghiệp */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {LEVELS.map(function (lvl) {
            const isCurrent = currentLevel === lvl.id;
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={function () { handleSelect(lvl.id); }}
                className={
                  'group p-4 sm:py-6 bg-white border-2 transition-all duration-200 flex flex-col items-center justify-center gap-2.5 shadow-xs hover:shadow-md hover:-translate-y-1 cursor-pointer ' +
                  (isCurrent ? 'border-pink-500 ring-2 ring-pink-100 ' : 'border-slate-200/90 ') +
                  lvl.hover
                }
              >
                <div className="transition-transform duration-200 group-hover:scale-110">
                  <LevelEmblem id={lvl.id} color={lvl.color} light={lvl.light} border={lvl.border} />
                </div>
                <div className="text-center">
                  <span className={'block text-xl sm:text-2xl font-black tracking-tight leading-none ' + lvl.text}>
                    {lvl.id}
                  </span>
                  <span className="block text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mt-1.5">
                    {lvl.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
