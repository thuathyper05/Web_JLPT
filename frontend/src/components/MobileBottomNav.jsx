import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, BookOpen, Layers, CheckSquare, Menu } from 'lucide-react';
import { sounds } from '../services/sounds';

// Thanh điều hướng đáy cho thiết bị di động chuẩn UI/UX Pro Max
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

export default function MobileBottomNav({ onOpenMobileMenu }) {
  const { activeTab, setActiveTab } = useApp();

  const bottomItems = [
    { id: 'home', label: 'Trang chủ', icon: Home },
    { id: 'lessons', label: 'Bài học', icon: BookOpen },
    { id: 'flashcard', label: 'Flashcard', icon: Layers },
    { id: 'quiz', label: 'Trắc nghiệm', icon: CheckSquare }
  ];

  return (
    <nav
      aria-label="Điều hướng chính trên di động"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-pink-100 flex items-center justify-around px-2 pt-1.5 shadow-[0_-6px_24px_rgba(219,39,119,0.08)]"
      style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 6px)' }}
    >
      {bottomItems.map(function (item) {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-current={isActive ? 'page' : undefined}
            onClick={function () {
              sounds.playFlip();
              setActiveTab(item.id);
            }}
            className="relative flex-1 flex flex-col items-center justify-center py-1 min-h-[48px] transition-all cursor-pointer rounded-xl"
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute -top-1.5 w-8 h-1 rounded-full bg-gradient-to-r from-pink-600 to-rose-500"
              />
            )}
            <div
              className={
                'w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ' +
                (isActive
                  ? 'bg-gradient-to-tr from-pink-600 to-rose-500 text-white shadow-lotus-sm scale-105'
                  : 'text-slate-500 hover:text-pink-600 hover:bg-pink-50/70')
              }
            >
              <Icon size={19} strokeWidth={isActive ? 2.4 : 2} />
            </div>
            <span
              className={
                'text-[10px] mt-0.5 tracking-tight truncate max-w-[68px] ' +
                (isActive ? 'text-pink-700 font-extrabold' : 'text-slate-600 font-semibold')
              }
            >
              {item.label}
            </span>
          </button>
        );
      })}

      <button
        type="button"
        aria-label="Mở toàn bộ danh mục học tập"
        onClick={function () {
          sounds.playFlip();
          if (typeof onOpenMobileMenu === 'function') onOpenMobileMenu();
        }}
        className="flex-1 flex flex-col items-center justify-center py-1 min-h-[48px] transition-all cursor-pointer rounded-xl"
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-pink-600 hover:bg-pink-50/70 transition-colors">
          <Menu size={19} />
        </div>
        <span className="text-[10px] mt-0.5 tracking-tight truncate max-w-[68px] font-semibold text-slate-600">
          Thêm
        </span>
      </button>
    </nav>
  );
}
