import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { sounds } from '../services/sounds';
import { AnimatedStreakFlame } from './ExclusiveAnimatedIcons';
import {
  Home,
  BookOpen,
  Languages,
  Compass,
  Layers,
  CheckSquare,
  Sparkles,
  LifeBuoy,
  Flame,
  Award,
  Gamepad2,
  Bookmark,
  Headphones,
  Keyboard,
  GraduationCap,
  MoreHorizontal,
  ChevronDown,
  ChevronUp,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Files,
  Crown
} from 'lucide-react';

export default function Sidebar({
  mobileOpen = false,
  onCloseMobile = function () {},
  sidebarCollapsed: propCollapsed
}) {
  const sidebarRef = useRef(null);
  useEffect(() => {
    const sidebar = sidebarRef.current;
    if (!sidebar) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    const update = () => { sidebar.inert = !desktop.matches && !mobileOpen; };
    update();
    desktop.addEventListener('change', update);
    return () => desktop.removeEventListener('change', update);
  }, [mobileOpen]);

  const appCtx = useApp();
  const activeTab = appCtx ? appCtx.activeTab : 'home';
  const setActiveTab = appCtx ? appCtx.setActiveTab : function () {};
  const gamification = appCtx ? appCtx.gamification : null;
  const sidebarCollapsed = propCollapsed !== undefined ? propCollapsed : (appCtx ? appCtx.sidebarCollapsed : false);
  const toggleSidebarCollapse = appCtx ? appCtx.toggleSidebarCollapse : function () {};
  const moreIds = ['notebook', 'wordmatch', 'particles'];
  const [moreOpen, setMoreOpen] = useState(function () {
    return moreIds.indexOf(activeTab) !== -1;
  });

  const moreItems = [
    { id: 'notebook', label: 'Sổ tay', icon: Bookmark, badge: 'HOT' },
    { id: 'particles', label: 'Trợ từ', icon: Compass },
    { id: 'wordmatch', label: 'Nối từ', icon: Award },
  ];

  const navSections = [
    {
      title: 'Học tập',
      items: [
        { id: 'home', label: 'Trang chủ', icon: Home },
        { id: 'lessons', label: 'Bài học', icon: BookOpen },
        { id: 'kanji', label: 'Chữ Hán Kanji', icon: Languages },
        { id: 'listening', label: 'Luyện nghe', icon: Headphones, isNew: true }
      ]
    },
    {
      title: 'Luyện tập & Thi',
      items: [
        { id: 'mock_exam', label: 'Thi thử JLPT', icon: GraduationCap, badge: 'HOT' },
        { id: 'quiz', label: 'Trắc nghiệm', icon: CheckSquare },
        { id: 'flashcard', label: 'Flashcard 3D', icon: Layers },
        { id: 'practice', label: 'Luyện gõ', icon: Keyboard },
        { id: 'games', label: 'Trò chơi', icon: Gamepad2, isNew: true }
      ]
    },
    {
      title: 'Công cụ & Hỗ trợ',
      items: [
        { id: 'ai_sensei', label: 'Trợ lý AI Sensei', icon: Sparkles, isNew: true },
        { id: 'resources', label: 'Tài liệu', icon: Files },
        { id: 'pricing', label: 'Nâng cấp gói', icon: Crown, badge: 'PRO' },
        { id: 'support', label: 'Trung tâm trợ giúp', icon: LifeBuoy }
      ]
    }
  ];

  const handleNav = function (item) {
    sounds.playFlip();
    setActiveTab(item.id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container: w-64 when expanded, w-20 when collapsed on desktop */}
      <aside
        ref={sidebarRef}
        className={`fixed top-0 bottom-0 left-0 z-50 bg-white border-r border-slate-200 flex flex-col justify-between transition-all duration-300 ease-out lg:translate-x-0 ${
          sidebarCollapsed ? 'lg:w-20 w-64' : 'w-64'
        } ${mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}
        style={{ height: '100dvh' }}
      >
        {/* ── 1. TOP HEADER: LOGO + NÚT THU GỌN MENU TRONG MENU DỌC ── */}
        <div
          className={`shrink-0 relative h-20 px-3 border-b border-pink-50 flex items-center ${
            sidebarCollapsed ? 'justify-center flex-col gap-1 py-2' : 'justify-between'
          }`}
        >
          {sidebarCollapsed ? (
            <>
              <div
                onClick={function () { handleNav({ id: 'home' }); }}
                className="cursor-pointer group hover:scale-105 transition-transform"
                title="HYPER JP - Về trang chủ"
              >
                <img
                  src="/hyper_logo.png"
                  alt="HYPER JP"
                  className="h-7 w-auto object-contain drop-shadow-sm"
                />
              </div>
              <button
                type="button"
                onClick={function () {
                  sounds.playFlip();
                  if (toggleSidebarCollapse) toggleSidebarCollapse();
                }}
                className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                title="Mở rộng menu"
                aria-label="Mở rộng menu"
              >
                <PanelLeftOpen size={15} />
              </button>
            </>
          ) : (
            <>
              <div
                onClick={function () { handleNav({ id: 'home' }); }}
                className="flex-1 flex items-center justify-center pl-6 cursor-pointer group transition-transform duration-300 hover:scale-105 select-none"
                title="HYPER JP - Về trang chủ"
              >
                <div className="relative flex items-center justify-center">
                  <img
                    src="/hyper_logo.png"
                    alt="HYPER JP"
                    className="h-10 sm:h-11 w-auto object-contain relative z-10 drop-shadow-sm transition-all duration-300 group-hover:brightness-105"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={function () {
                  sounds.playFlip();
                  if (toggleSidebarCollapse) toggleSidebarCollapse();
                }}
                className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200/70 transition-colors cursor-pointer shrink-0"
                title="Thu gọn menu"
                aria-label="Thu gọn menu"
              >
                <PanelLeftClose size={17} />
              </button>
            </>
          )}

          {/* Mobile Close Button (Chỉ dành riêng cho drawer di động) */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Đóng menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── 2. MIDDLE SCROLLABLE NAVIGATION LINKS ── */}
        <nav
          className={`flex-1 min-h-0 overflow-y-auto space-y-4 ${
            sidebarCollapsed ? 'p-2' : 'p-3.5'
          }`}
        >
          {navSections.map(function (sec, idx) {
            return (
              <div key={idx}>
                {/* Section title (only shown when expanded) */}
                {!sidebarCollapsed && (
                  <div className="px-3 mb-1 text-[10.5px] font-extrabold text-slate-400 tracking-wider uppercase">
                    {sec.title}
                  </div>
                )}
                {sidebarCollapsed && idx > 0 && (
                  <div className="my-2 border-t border-slate-100" />
                )}

                <div className="space-y-0.5">
                  {sec.items.map(function (item) {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={function () { handleNav(item); }}
                        title={item.label}
                        className={`w-full flex items-center rounded-xl font-semibold text-[13px] transition-all cursor-pointer ${
                          sidebarCollapsed
                            ? 'justify-center p-2.5'
                            : 'justify-between px-3 py-2'
                        } ${
                          isActive
                            ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-primary/20 font-bold'
                            : 'text-slate-600 hover:bg-pink-50/60 hover:text-pink-600'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon
                            size={18}
                            className={`shrink-0 ${
                              isActive ? 'text-white' : 'text-slate-500 group-hover:text-pink-600'
                            }`}
                          />
                          {!sidebarCollapsed && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </div>

                        {!sidebarCollapsed && item.badge && (
                          <span
                            className={`px-1.5 py-0.2 text-[9.5px] font-extrabold rounded-md uppercase ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-rose-100 text-rose-600'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}

                        {!sidebarCollapsed && item.isNew && !item.badge && (
                          <span
                            className={`px-1.5 py-0.2 text-[9.5px] font-extrabold rounded-md uppercase ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-pink-100 text-pink-600'
                            }`}
                          >
                            MỚI
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* Mục Thêm: gom gọn Sổ tay, Trợ từ, Nối từ */}
          <div>
            {!sidebarCollapsed && (
              <div className="px-3 mb-1 text-[10.5px] font-extrabold text-slate-400 tracking-wider uppercase">
                Mở rộng
              </div>
            )}
            {sidebarCollapsed && <div className="my-2 border-t border-slate-100" />}

            <button
              type="button"
              onClick={function () {
                sounds.playFlip();
                setMoreOpen(!moreOpen);
              }}
              title="Thêm (Sổ tay, Trợ từ, Nối từ)"
              className={`w-full flex items-center rounded-xl font-semibold text-[13px] transition-all cursor-pointer ${
                sidebarCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
              } ${
                moreIds.indexOf(activeTab) !== -1 && !moreOpen
                  ? 'bg-pink-50 text-pink-700 font-bold'
                  : 'text-slate-600 hover:bg-pink-50/60 hover:text-pink-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <MoreHorizontal size={18} className="shrink-0 text-slate-500" />
                {!sidebarCollapsed && <span className="truncate">Thêm</span>}
              </div>
              {!sidebarCollapsed && (
                moreOpen ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />
              )}
            </button>

            {moreOpen && (
              <div className={'space-y-0.5 mt-0.5 ' + (sidebarCollapsed ? '' : 'pl-3 border-l-2 border-pink-100 ml-3')}>
                {moreItems.map(function (item) {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={function () { handleNav(item); }}
                      title={item.label}
                      className={`w-full flex items-center rounded-xl font-semibold text-[12.5px] transition-all cursor-pointer ${
                        sidebarCollapsed ? 'justify-center p-2' : 'justify-between px-3 py-1.5'
                      } ${
                        isActive
                          ? 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-primary/20 font-bold'
                          : 'text-slate-600 hover:bg-pink-50/60 hover:text-pink-600'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon size={16} className={isActive ? 'text-white shrink-0' : 'text-slate-500 shrink-0'} />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                      {!sidebarCollapsed && item.badge && (
                        <span className={`px-1.5 py-0.2 text-[9px] font-extrabold uppercase ${isActive ? 'bg-white/20 text-white' : 'bg-rose-100 text-rose-600'}`}>
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* ── 3. BOTTOM AREA: THẺ CHUỖI NGÀY HỌC NỀN SÁNG HOẠT ẢNH CAO CẤP ── */}
        <div
          className={`shrink-0 border-t border-pink-100/70 bg-white ${
            sidebarCollapsed ? 'p-2' : 'p-3 sm:p-3.5'
          }`}
          style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
        >
          {sidebarCollapsed ? (
            <div className="flex flex-col items-center">
              <div
                onClick={function () { handleNav({ id: 'home' }); }}
                className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-slate-800 flex flex-col items-center justify-center cursor-pointer shadow-sm hover:scale-105 transition-transform"
                title={`Chuỗi ${gamification ? (gamification.current_streak || 0) : 0} ngày học liên tục`}
              >
                <AnimatedStreakFlame active={Boolean(gamification && gamification.current_streak > 0)} />
                <span className="text-[10px] font-black text-rose-700 leading-none">{gamification ? (gamification.current_streak || 0) : 0}d</span>
              </div>
            </div>
          ) : (
            <div
              onClick={function () { handleNav({ id: 'home' }); }}
              className="p-3.5 rounded-2xl bg-rose-50/50 border border-rose-100 relative overflow-hidden cursor-pointer shadow-sm hover:border-rose-300 transition-all group"
            >
              {/* Vệt sáng quét nhẹ liên tục */}
              <span className="pointer-events-none absolute inset-y-0 w-10 bg-white/55 skew-x-[-20deg] jp-anim-shimmer" aria-hidden="true" />
              {/* Dấu ấn Nhật bản chìm tinh tế */}
              <div className="absolute right-2 -bottom-2 text-rose-200/45 font-jp font-black text-5xl select-none pointer-events-none" aria-hidden="true">
                日
              </div>

              <div className="relative z-10">
                <span className="text-[10px] font-extrabold text-rose-600 uppercase tracking-wider block mb-1">
                  Chuỗi ngày học
                </span>
                <div className="flex items-center gap-2">
                  <AnimatedStreakFlame active={Boolean(gamification && gamification.current_streak > 0)} />
                  <span className="font-black text-lg tracking-tight text-slate-900">
                    {gamification ? (gamification.current_streak || 0) : 0} ngày
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 font-medium mt-1 mb-1.5">
                  {((gamification ? (gamification.today_words_count || 0) : 0) >= (gamification ? (gamification.target_per_day || 10) : 10))
                    ? `Đạt mục tiêu hôm nay (${gamification.today_words_count}/${gamification.target_per_day || 10} từ)`
                    : `Còn ${Math.max(0, (gamification ? (gamification.target_per_day || 10) : 10) - (gamification ? (gamification.today_words_count || 0) : 0))} từ để tăng chuỗi`}
                </p>
                <div className="w-full h-1.5 rounded-full bg-rose-100/80 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{
                      width: Math.min(
                        100,
                        Math.round(
                          ((gamification ? (gamification.today_words_count || 0) : 0) /
                            Math.max(1, gamification ? (gamification.target_per_day || 10) : 10)) * 100
                        )
                      ) + '%'
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
