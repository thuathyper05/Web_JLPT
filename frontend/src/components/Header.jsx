import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import api, { vocabService, dictionaryService, speakJapanese } from '../services/api';
import FuriganaWord from './FuriganaWord';
import SakuraPulse from './SakuraPulse';
import AccountProfileModal from './AccountProfileModal';
import {
  Menu,
  RefreshCw,
  Bell,
  User,
  LogOut,
  ChevronDown,
  Check,
  Sparkles,
  Lock,
  Search,
  X,
  Volume2,
  BookOpen,
  Flame,
  CheckCheck,
  Bookmark,
  Award,
  Crown,
  Clock,
  Filter,
  Layers,
  Loader2,
  Star,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { sounds } from '../services/sounds';

export default function Header({ onOpenMobileMenu = () => {} }) {
  const {
    currentLevel,
    setCurrentLevel,
    gamification,
    user,
    openAuth,
    logout,
    setActiveTab,
    askAi,
    userPerks,
    favorites,
    toggleFavorite,
    isFavorite,
    sidebarCollapsed,
    toggleSidebarCollapse
  } = useApp();

  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const profileRef = useRef(null);
  const appUpdateVersion = '1.3';
  const [levelDropdownOpen, setLevelDropdownOpen] = useState(false);

  // ── ADVANCED DICTIONARY SEARCH STATE (N5 - N1) ──
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLevel, setSearchLevel] = useState('ALL'); // 'ALL' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1'
  const [searchType, setSearchType] = useState('all'); // 'all' | 'vocab' | 'kanji' | 'grammar'
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState({
    vocabularies: [],
    kanji: [],
    grammar: [],
    counts: { total: 0, vocab: 0, kanji: 0, grammar: 0 }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
  const mobileInputRef = useRef(null);

  // Recent Searches history in localStorage
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem('nihongo_recent_searches');
      return saved ? JSON.parse(saved) : ['tabemasu', 'gakkou', 'máy bay', 'nhà ga', 'học'];
    } catch {
      return ['tabemasu', 'gakkou', 'máy bay'];
    }
  });

  // Notification State
  const [notificationOpen, setNotificationOpen] = useState(false);
  const notificationRef = useRef(null);
  const [systemNotifications, setSystemNotifications] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const notificationOwner = String(user?.id || 'guest');
  const [readNotifications, setReadNotifications] = useState(() => {
    try { return JSON.parse(localStorage.getItem('jlpt_learning_notices_v1')) || {}; }
    catch { return {}; }
  });
  useEffect(() => {
    const request = new AbortController();
    const refresh = () => api.get('/notifications/system', { signal: request.signal })
      .then(({ data }) => {
        if (!request.signal.aborted && Array.isArray(data.notifications)) setSystemNotifications(data.notifications);
      })
      .catch(() => {});
    refresh();
    return () => request.abort();
  }, [notificationOpen]);

  useEffect(() => {
    try { localStorage.setItem('jlpt_learning_notices_v1', JSON.stringify(readNotifications)); }
    catch {}
  }, [readNotifications]);

  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  const words = gamification?.today_words_count || 0;
  const target = Math.max(1, gamification?.target_per_day || 10);
  const streak = gamification?.current_streak || 0;
  const goalMet = words >= target;
  const noticesRead = readNotifications[notificationOwner] || {};
  const notifications = [
    {
      id: 'goal:' + today + ':' + goalMet,
      title: goalMet ? 'Đã đạt mục tiêu hôm nay' : 'Mục tiêu học hôm nay',
      message: goalMet ? 'Bạn đã học ' + words + ' từ.' : 'Còn ' + (target - words) + ' từ để đạt mục tiêu.',
      tab: 'lessons', time: 'Hôm nay', icon: BookOpen, color: 'bg-rose-50 text-rose-700'
    },
    ...(streak ? [{
      id: 'streak:' + today + ':' + streak, title: 'Chuỗi ' + streak + ' ngày học',
      message: 'Xem tiến độ học tập của bạn.', time: 'Hôm nay', tab: 'home',
      icon: Flame, color: 'bg-amber-50 text-amber-700'
    }] : []),
    ...systemNotifications.filter(item => !item.target_level || item.target_level.toUpperCase() === 'ALL' ||
      item.target_level === currentLevel).map(item => ({
      id: 'system:' + item.id, title: item.title, message: item.content,
      time: item.created_at ? new Date(item.created_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '',
      icon: Bell, color: 'bg-indigo-50 text-indigo-700'
    }))
  ].map(item => ({ ...item, read: Boolean(noticesRead[item.id]) }));
  const unreadCount = notifications.filter(item => !item.read).length;

  const levels = [
    { id: 'N5', title: 'Cấp độ N5', badge: 'Căn bản', status: 'ready', desc: 'Minna no Nihongo I (Bài 1 - 25)' },
    { id: 'N4', title: 'Cấp độ N4', badge: 'Sơ cấp', status: 'ready', desc: 'Minna no Nihongo II (Bài 26 - 50)' },
    { id: 'N3', title: 'Cấp độ N3', badge: 'Trung cấp', status: 'ready', desc: 'Soumatome & Shinkanzen Master' },
    { id: 'N2', title: 'Cấp độ N2', badge: 'Cao cấp', status: 'ready', desc: 'Báo chí & Hội thoại thương mại' },
    { id: 'N1', title: 'Cấp độ N1', badge: 'Thượng cấp', status: 'ready', desc: 'Học thuật & Đỉnh cao tiếng Nhật' },
  ];

  // Kho 24 đề xuất AI thông minh toàn hệ thống (Từ vựng, Kanji theo Hán Việt, Ngữ pháp) - xoay vòng liên tục
  const AI_SUGGESTION_POOL = [
    { label: 'Kanji Hán Việt: HỌC (学)', query: 'học', tag: 'Hán Việt' },
    { label: 'Kanji Hán Việt: NHẬT (日)', query: 'nhật', tag: 'Hán Việt' },
    { label: 'Kanji Hán Việt: NHÂN (人)', query: 'nhân', tag: 'Hán Việt' },
    { label: 'Kanji Hán Việt: THỜI (時)', query: 'thời', tag: 'Hán Việt' },
    { label: 'Kanji Hán Việt: TÂM (心)', query: 'tâm', tag: 'Hán Việt' },
    { label: 'Kanji Hán Việt: ĐẠO (道)', query: 'đạo', tag: 'Hán Việt' },
    { label: 'Động từ sinh hoạt: 食べます', query: 'tabemasu', tag: 'Từ vựng' },
    { label: 'Trường học & Học tập', query: 'gakkou', tag: 'Từ vựng' },
    { label: 'Giao tiếp công sở: 会議', query: 'kaigi', tag: 'Công sở' },
    { label: 'Thời tiết & Cảm xúc', query: 'samui', tag: 'Đời sống' },
    { label: 'Kinh tế & Thương mại', query: 'keizai', tag: 'Cao cấp' },
    { label: 'Xã hội & Môi trường', query: 'kankyou', tag: 'Học thuật' },
    { label: 'Chữ Hán đa nghĩa: 生 (SINH)', query: '生', tag: 'Kanji' },
    { label: 'Ngữ pháp cốt lõi: ～てから', query: 'てから', tag: 'Ngữ pháp' },
    { label: 'Ngữ pháp điều kiện: ～たら', query: 'たら', tag: 'Ngữ pháp' },
    { label: 'Giao thông & Nhà ga', query: 'eki', tag: 'Đời sống' },
    { label: 'Kanji Hán Việt: ĐẠI (大)', query: 'đại', tag: 'Hán Việt' },
    { label: 'Kanji Hán Việt: THỦY (水)', query: 'thủy', tag: 'Hán Việt' },
    { label: 'Chủ đề Bệnh viện & Sức khỏe', query: 'byouin', tag: 'Đời sống' },
    { label: 'Du lịch & Khách sạn', query: 'ryokou', tag: 'Du lịch' },
    { label: 'Kanji Hán Việt: KIM (金)', query: 'kim', tag: 'Hán Việt' },
    { label: 'Kanji Hán Việt: MỘC (木)', query: 'mộc', tag: 'Hán Việt' },
    { label: 'Ẩm thực & Nhà hàng', query: 'ryouri', tag: 'Ẩm thực' },
    { label: 'Ngữ pháp lý do: ～ので', query: 'ので', tag: 'Ngữ pháp' }
  ];

  const [aiSuggestionSeed, setAiSuggestionSeed] = useState(function () {
    return Math.floor(Math.random() * 24);
  });

  // Tự động xoay vòng gợi ý AI liên tục mỗi 15 giây khi đang mở ô tra cứu
  useEffect(function () {
    if (!searchOpen && !mobileSearchOpen) return;
    const rotateTimer = setInterval(function () {
      setAiSuggestionSeed(function (prev) { return (prev + 6) % 24; });
    }, 15000);
    return function () { clearInterval(rotateTimer); };
  }, [searchOpen, mobileSearchOpen]);

  const popularTopics = Array.from({ length: 6 }, function (_, idx) {
    return AI_SUGGESTION_POOL[(aiSuggestionSeed + idx) % AI_SUGGESTION_POOL.length];
  });

  const shuffleAiSuggestions = useCallback(function () {
    sounds.playFlip();
    setAiSuggestionSeed(function (prev) { return (prev + 6) % 24; });
  }, []);

  // Save recent search term to localStorage
  const saveRecentSearch = useCallback(function (term) {
    if (!term || !term.trim()) return;
    const clean = term.trim();
    setRecentSearches(function (prev) {
      const next = [clean, ...prev.filter(function (t) { return t.toLowerCase() !== clean.toLowerCase(); })].slice(0, 10);
      try {
        localStorage.setItem('nihongo_recent_searches', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  }, []);

  const removeRecentSearch = useCallback(function (term) {
    setRecentSearches(function (prev) {
      const next = prev.filter(function (t) { return t !== term; });
      try {
        localStorage.setItem('nihongo_recent_searches', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  }, []);

  const clearRecentSearches = useCallback(function () {
    setRecentSearches([]);
    try {
      localStorage.removeItem('nihongo_recent_searches');
    } catch (e) {}
  }, []);

  // ── DEBOUNCED SYSTEM-WIDE DICTIONARY SEARCH (N5 - N1: Từ vựng, Kanji, Hán Việt, Ngữ pháp) ──
  useEffect(function () {
    if (!searchQuery.trim()) {
      setSearchResults({
        vocabularies: [],
        kanji: [],
        grammar: [],
        counts: { total: 0, vocab: 0, kanji: 0, grammar: 0 }
      });
      setSearchLoading(false);
      return;
    }

    setSearchLoading(true);
    const timer = setTimeout(async function () {
      try {
        const res = await dictionaryService.search({
          q: searchQuery.trim(),
          level: 'ALL',
          type: 'all',
          limit: 40
        });
        if (res.data && res.data.success) {
          setSearchResults(res.data);
        }
      } catch (err) {
        console.error('Dictionary search error:', err);
      } finally {
        setSearchLoading(false);
      }
    }, 180);

    return function () { clearTimeout(timer); };
  }, [searchQuery]);

  // Global Shortcut: Ctrl + K or Cmd + K or / to open search
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        if (window.innerWidth < 640) {
          setMobileSearchOpen(true);
          setTimeout(() => mobileInputRef.current?.focus(), 100);
        } else {
          setTimeout(() => searchInputRef.current?.focus(), 100);
        }
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectLevel = (lvlId) => {
    sounds.playFlip();
    setCurrentLevel(lvlId);
    setLevelDropdownOpen(false);
  };

  const handleExecuteSearch = (queryText) => {
    sounds.playFlip();
    setSearchQuery(queryText);
    saveRecentSearch(queryText);
  };

  const handleViewFullDictionary = () => {
    sounds.playFlip();
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setActiveTab('dictionary');
  };

  function markNotificationsRead(items) {
    setReadNotifications(previous => ({
      ...previous,
      [notificationOwner]: {
        ...previous[notificationOwner],
        ...Object.fromEntries(items.map(item => [item.id, true]))
      }
    }));
  }

  function handleNotificationClick(item) {
    markNotificationsRead([item]);
    if (item.tab) {
      setNotificationOpen(false);
      setActiveTab(item.tab);
    }
  }

  // Helper for Level Badge Styling
  const getLevelBadgeClass = (lvl) => {
    switch ((lvl || '').toUpperCase()) {
      case 'N1':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'N2':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'N3':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'N4':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'N5':
      default:
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
  };

  return (
    <>
      <header className="learner-header h-16 px-3 sm:px-6 md:px-8 bg-white border-b border-slate-200 sticky top-0 z-30 flex items-center justify-between gap-2">
        {/* ── LEFT: MOBILE TOGGLE, DESKTOP COLLAPSE & LEVEL SELECTOR ── */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-1.5 sm:p-2 rounded-xl text-slate-600 hover:text-pink-600 hover:bg-pink-50 transition-colors cursor-pointer"
            aria-label="Mở menu"
          >
            <Menu size={22} />
          </button>

          {/* Nút chọn cấp độ nhỏ gọn thanh lịch */}
          <div className="relative">
            <button
              type="button"
              onClick={function () {
                sounds.playFlip();
                setLevelDropdownOpen(!levelDropdownOpen);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white hover:bg-rose-50/70 border border-slate-200/90 hover:border-rose-300 text-xs font-extrabold text-slate-800 transition-all cursor-pointer shadow-2xs active:scale-95"
              title="Đổi cấp độ JLPT"
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <span className="text-slate-500 font-semibold hidden sm:inline">JLPT</span>
              <span className="text-rose-700 font-black">{currentLevel || 'N5'}</span>
              <ChevronDown size={13} className={`text-slate-400 transition-transform ${levelDropdownOpen ? 'rotate-180 text-rose-600' : ''}`} />
            </button>

            {levelDropdownOpen && (
              <div className="absolute top-11 left-0 w-64 bg-white rounded-2xl shadow-xl border border-pink-100 p-2 z-50 animate-in fade-in slide-in-from-top-1">
                <div className="px-3 py-2 border-b border-pink-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Chọn cấp độ học tập JLPT
                </div>
                <div className="py-1 space-y-1">
                  {levels.map((lvl) => {
                    const isSelected = lvl.id === (currentLevel || 'N5');
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => handleSelectLevel(lvl.id)}
                        className={`w-full p-2.5 rounded-xl text-left flex items-start justify-between transition-colors cursor-pointer ${
                          isSelected ? 'bg-pink-50 text-pink-700 font-black' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold">{lvl.title}</span>
                            <span className="px-1.5 py-0.2 rounded bg-pink-100 text-pink-700 text-[10px] font-bold">
                              {lvl.badge}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 mb-0 leading-tight">{lvl.desc}</p>
                        </div>
                        {isSelected && <Check size={16} className="text-pink-600 shrink-0 mt-0.5" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── CENTER: THANH TRA CỨU TỪ ĐIỂN CAO CẤP ── */}
        <div ref={searchRef} className="flex-1 min-w-0 max-w-lg mx-2 sm:mx-4 relative">
          <div className="relative hidden sm:flex items-center group">
            <Search size={15} className="absolute left-3.5 text-slate-400 group-focus-within:text-rose-500 transition-colors pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Tra từ điển Nhật Việt (Kanji, Kana, Romaji)..."
              value={searchQuery}
              onChange={function (e) { setSearchQuery(e.target.value); }}
              onFocus={function () { setSearchOpen(true); }}
              onKeyDown={function (e) {
                if (e.key === 'Enter') {
                  saveRecentSearch(searchQuery);
                }
              }}
              className="w-full h-9 pl-9 pr-14 rounded-xl bg-slate-50/90 hover:bg-white border border-slate-200/90 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400 transition-all"
            />
            {searchLoading ? (
              <Loader2 size={14} className="absolute right-3.5 text-rose-500 animate-spin" />
            ) : searchQuery ? (
              <button
                type="button"
                onClick={function () { setSearchQuery(''); }}
                className="absolute right-3 text-slate-400 hover:text-slate-700 cursor-pointer p-0.5"
                title="Xóa"
              >
                <X size={14} />
              </button>
            ) : (
              <kbd className="hidden md:inline-block absolute right-2.5 px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-mono font-semibold text-slate-400 pointer-events-none select-none">
                Ctrl K
              </kbd>
            )}
          </div>

          {/* Mobile Search Toggle Icon */}
          <div className="sm:hidden flex justify-end shrink-0">
            <button
              type="button"
              onClick={() => {
                sounds.playFlip();
                setMobileSearchOpen(true);
                setTimeout(() => mobileInputRef.current?.focus(), 150);
              }}
              className="px-2 py-1.5 xs:px-2.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold flex items-center gap-1 cursor-pointer shadow-sm active:scale-95 whitespace-nowrap shrink-0"
              title="Tra cứu từ điển N5 - N1"
            >
              <Search size={15} className="text-pink-600 shrink-0" />
              <span className="learner-search-label text-[11px] font-bold whitespace-nowrap">Tra cứu</span>
            </button>
          </div>

          {/* ── DESKTOP ADVANCED DICTIONARY OVERLAY ── */}
          {searchOpen && (
            <div className="learner-search-popover hidden sm:flex absolute top-11 bg-white rounded-3xl shadow-2xl border border-pink-100 p-4 z-50 animate-in fade-in slide-in-from-top-1 max-h-[min(75vh,560px)] overflow-hidden flex-col">
              {/* Body Content */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y py-1 pr-1 divide-y divide-pink-50/70">
                {!searchQuery.trim() ? (
                  /* ── EMPTY STATE: RECENT SEARCHES & SMART AI RECOMMENDATIONS ── */
                  <div className="space-y-4 py-1">
                    {/* Recent Searches */}
                    {recentSearches.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 uppercase">
                          <span className="flex items-center gap-1.5">
                            <Clock size={12} className="text-pink-500" />
                            <span>Lịch sử tra cứu gần đây</span>
                          </span>
                          <button
                            type="button"
                            onClick={clearRecentSearches}
                            className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer text-[11px] font-bold"
                          >
                            Xóa tất cả
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {recentSearches.map(function (term, idx) {
                            return (
                              <span
                                key={idx}
                                className="inline-flex items-center rounded-xl bg-slate-50 hover:bg-pink-50 border border-slate-200 hover:border-pink-200 transition-colors overflow-hidden"
                              >
                                <button
                                  type="button"
                                  onClick={function () { handleExecuteSearch(term); }}
                                  className="pl-2.5 pr-1.5 py-1 text-slate-700 hover:text-pink-700 text-xs font-semibold cursor-pointer"
                                >
                                  {term}
                                </button>
                                <button
                                  type="button"
                                  aria-label={'Xóa ' + term}
                                  onClick={function () { removeRecentSearch(term); }}
                                  className="pr-2 pl-0.5 py-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <X size={11} />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Dynamic AI Recommendations */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] font-black text-pink-700 uppercase tracking-wider">
                          <Sparkles size={13} className="text-pink-600" />
                          <span>TRỢ LÝ AI GỢI Ý TRA CỨU</span>
                        </div>
                        <button
                          type="button"
                          onClick={shuffleAiSuggestions}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <RefreshCw size={11} />
                          <span>Đổi gợi ý</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {popularTopics.map(function (topic, idx) {
                          return (
                            <button
                              key={topic.label + idx}
                              type="button"
                              onClick={function () { handleExecuteSearch(topic.query); }}
                              className="p-2.5 rounded-xl bg-rose-50/50 hover:bg-rose-50 border border-pink-100 text-left transition-all cursor-pointer flex items-center justify-between gap-2"
                            >
                              <span className="text-xs font-bold text-slate-800 truncate">{topic.label}</span>
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-white text-pink-700 border border-pink-200 shrink-0">
                                {topic.tag}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 text-[11px] text-slate-500 flex items-center justify-between">
                      <span>Kho từ điển: <strong>9.584 từ vựng</strong> • <strong>607 chữ Hán</strong> • <strong>276 ngữ pháp</strong></span>
                      <button
                        type="button"
                        onClick={handleViewFullDictionary}
                        className="text-pink-600 font-bold hover:underline cursor-pointer"
                      >
                        Mở từ điển chi tiết
                      </button>
                    </div>
                  </div>
                ) : searchLoading ? (
                  <div className="py-12 text-center space-y-2">
                    <Loader2 size={24} className="animate-spin text-pink-600 mx-auto" />
                    <p className="text-xs font-bold text-slate-400">Đang tra cứu từ điển toàn hệ thống N5 - N1...</p>
                  </div>
                ) : searchResults.counts.total === 0 ? (
                  /* ── NO RESULTS FOUND ── */
                  <div className="p-6 text-center text-xs text-slate-500 space-y-3">
                    <p className="font-bold text-slate-700 text-sm">
                      Không tìm thấy kết quả từ điển cho 「{searchQuery}」
                    </p>
                    <p className="text-slate-400 max-w-sm mx-auto text-xs">
                      Hãy thử đổi từ khóa Romaji, Kana hoặc nghĩa tiếng Việt, hoặc nhờ AI Sensei phân tích ngữ cảnh câu.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        askAi(
                          'free_question',
                          { query: searchQuery },
                          `AI Phân Tích Cụm Từ: 「${searchQuery}」`
                        );
                      }}
                      className="px-4 py-2 rounded-2xl bg-pink-50 hover:bg-pink-100 text-pink-700 font-bold border border-pink-200 inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
                    >
                      <Sparkles size={14} className="text-pink-600" />
                      <span>Nhờ AI Sensei phân tích sâu cụm từ này</span>
                    </button>
                  </div>
                ) : (
                  /* ── RESULTS LIST ── */
                  <div className="space-y-3 py-1">
                    {/* 1. Vocabularies Section */}
                    {searchResults.vocabularies.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="px-2 py-0.5 flex justify-between items-center text-[10.5px] font-black text-slate-400 uppercase tracking-wider">
                          <span>Từ vựng ({searchResults.vocabularies.length})</span>
                          <span className="text-pink-600 text-[10px]">Nhật - Việt chuẩn</span>
                        </div>
                        <div className="divide-y divide-pink-50/70">
                          {searchResults.vocabularies.map((word) => {
                            const isFav = isFavorite ? isFavorite(word.id) : favorites?.[word.id];
                            return (
                              <div
                                key={`v_${word.id}`}
                                className="p-2.5 hover:bg-pink-50/30 rounded-2xl transition-colors flex items-center justify-between gap-3 group"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <FuriganaWord
                                      kanji={word.kanji}
                                      kana={word.clean_kana || word.kana}
                                      size="base"
                                    />
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${getLevelBadgeClass(word.level)}`}>
                                      {word.level} - Bài {word.lesson_number}
                                    </span>
                                    {word.romaji && (
                                      <span className="text-[11px] font-mono font-medium text-slate-400">
                                        {word.romaji}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-slate-700 font-semibold mt-1 mb-0 leading-snug">
                                    {word.clean_vietnamese || word.vietnamese}
                                  </p>
                                  {word.example_jp && (
                                    <p className="text-[11px] text-slate-400 italic font-jp truncate mt-0.5 mb-0">
                                      {word.example_jp} — {word.example_vi}
                                    </p>
                                  )}
                                </div>

                                {/* Action Buttons */}
                                <div className="flex items-center gap-1 shrink-0">
                                  {/* Audio */}
                                  <button
                                    type="button"
                                    onClick={() => speakJapanese(word.kanji, word.clean_kana || word.kana)}
                                    className="p-2 rounded-xl bg-pink-50 text-pink-600 hover:bg-pink-100 transition-colors cursor-pointer"
                                    title="Nghe phát âm Tokyo"
                                  >
                                    <Volume2 size={15} />
                                  </button>

                                  {/* Favorite Toggle */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      sounds.playCorrect();
                                      if (toggleFavorite) toggleFavorite(word.id);
                                    }}
                                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                                      isFav
                                        ? 'bg-amber-50 text-amber-500 border-amber-200'
                                        : 'bg-white text-slate-400 border-slate-200 hover:text-amber-500 hover:bg-amber-50'
                                    }`}
                                    title={isFav ? 'Đã lưu sổ tay' : 'Lưu vào sổ tay'}
                                  >
                                    <Bookmark size={15} fill={isFav ? '#f59e0b' : 'none'} />
                                  </button>

                                  {/* AI Sensei */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSearchOpen(false);
                                      askAi('explain_vocab', word, `AI Sensei: Phân Tích 「${word.kanji || word.kana}」`);
                                    }}
                                    className="p-2 rounded-xl bg-white border border-pink-200 text-pink-600 hover:bg-pink-50 transition-colors cursor-pointer shadow-sm"
                                    title="Nhờ AI Sensei phân tích mẹo nhớ & ngữ cảnh"
                                  >
                                    <Sparkles size={15} />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. Kanji Section */}
                    {searchResults.kanji.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        <div className="px-2 py-0.5 flex justify-between items-center text-[10.5px] font-black text-slate-400 uppercase tracking-wider">
                          <span>Chữ Hán Kanji ({searchResults.kanji.length})</span>
                          <span className="text-pink-600 text-[10px]">Âm Hán Việt & Nét bút</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {searchResults.kanji.map((kItem) => (
                            <div
                              key={`k_${kItem.id || kItem.kanji}`}
                              className="p-2.5 rounded-2xl border border-pink-100 bg-white hover:border-pink-300 transition-colors flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-2xl font-black font-jp text-pink-700">
                                  {kItem.kanji}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-black text-slate-900 uppercase">
                                      {kItem.han_viet || kItem.hanviet}
                                    </span>
                                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-black border ${getLevelBadgeClass(kItem.level)}`}>
                                      {kItem.level}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 truncate mt-0.5 mb-0">
                                    {kItem.meaning}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => speakJapanese(kItem.kanji)}
                                className="p-1.5 rounded-lg text-pink-600 hover:bg-pink-100 shrink-0 cursor-pointer"
                                title="Nghe phát âm"
                              >
                                <Volume2 size={13} />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 3. Grammar Section */}
                    {searchResults.grammar.length > 0 && (
                      <div className="space-y-1.5 pt-2">
                        <div className="px-2 py-0.5 flex justify-between items-center text-[10.5px] font-black text-slate-400 uppercase tracking-wider">
                          <span>Ngữ pháp ({searchResults.grammar.length})</span>
                          <span className="text-pink-600 text-[10px]">Cấu trúc & Ý nghĩa</span>
                        </div>
                        <div className="divide-y divide-pink-50/70">
                          {searchResults.grammar.map((gItem) => (
                            <div
                              key={`g_${gItem.id || gItem.title}`}
                              className="p-2.5 hover:bg-pink-50/30 rounded-2xl transition-colors flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-black font-jp text-pink-800">
                                    {gItem.title || gItem.structure}
                                  </span>
                                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-black border ${getLevelBadgeClass(gItem.level)}`}>
                                    {gItem.level}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-0.5 mb-0 font-medium">
                                  {gItem.meaning}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSearchOpen(false);
                                  askAi('free_question', { grammar: gItem }, `AI: Ngữ Pháp 「${gItem.title}」`);
                                }}
                                className="p-2 rounded-xl bg-pink-50 text-pink-700 hover:bg-pink-100 text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1"
                              >
                                <Sparkles size={13} />
                                <span>Phân tích</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Footer Actions */}
              <div className="pt-3 border-t border-pink-50 flex items-center justify-between text-xs font-bold text-slate-500">
                <span className="text-[11px] text-slate-400">
                  Tìm kiếm toàn bộ kho dữ liệu N5 đến N1
                </span>
                <button
                  type="button"
                  onClick={handleViewFullDictionary}
                  className="px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Mở trang Từ điển đầy đủ
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT: NOTIFICATIONS & USER ACCOUNT ── */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Notifications Popover */}
          <div ref={notificationRef} className="relative">
            <button
              type="button"
              onClick={() => {
                sounds.playFlip();
                setNotificationOpen(!notificationOpen);
              }}
              className="p-2 rounded-2xl border border-pink-100 hover:border-pink-300 text-slate-600 hover:text-pink-600 hover:bg-pink-50 transition-colors relative cursor-pointer"
              aria-label="Thông báo học tập" aria-expanded={notificationOpen} aria-controls="learning-notifications"
            >
              <Bell size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-pink-600 text-white text-[9px] font-black flex items-center justify-center animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {notificationOpen && (
              <section id="learning-notifications" aria-label="Thông báo học tập"
                className="fixed inset-x-3 top-16 z-50 flex max-h-[min(70vh,32rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
                onKeyDown={event => {
                  if (event.key === 'Escape') {
                    setNotificationOpen(false);
                    notificationRef.current?.querySelector('button')?.focus();
                  }
                }}>
                <div className="border-b border-rose-100 bg-rose-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-900">Thông báo học tập</h2>
                    <button type="button" aria-label="Đóng thông báo" onClick={() => setNotificationOpen(false)}
                      className="rounded-lg p-2 text-slate-600 hover:bg-white"><X size={16} /></button>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                    <span>Mục tiêu hôm nay</span><span>{words}/{target} từ</span>
                  </div>
                  <progress className="mt-1 block h-2 w-full accent-rose-600" aria-label="Tiến độ mục tiêu hôm nay"
                    max={target} value={Math.min(words, target)} />
                </div>
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2 text-xs">
                  <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)} className="rounded-md px-2 py-1 font-semibold aria-pressed:bg-slate-100">Tất cả</button>
                  <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)} className="rounded-md px-2 py-1 font-semibold aria-pressed:bg-slate-100">Chưa đọc ({unreadCount})</button>
                  <button type="button" disabled={!unreadCount} onClick={() => markNotificationsRead(notifications)}
                    className="ml-auto inline-flex items-center gap-1 rounded-md p-1 font-semibold text-rose-700 disabled:opacity-40"><CheckCheck size={15} /> Đánh dấu đã đọc</button>
                </div>
                <div className="min-h-0 overflow-y-auto divide-y divide-slate-100">
                  {unreadOnly && !unreadCount && <p className="p-5 text-sm text-slate-500">Bạn đã đọc hết thông báo.</p>}
                  {notifications.filter(item => !unreadOnly || !item.read).map(item => {
                    const Icon = item.icon;
                    return <button type="button" key={item.id} onClick={() => handleNotificationClick(item)}
                      className={'flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-50 ' + (item.read ? '' : 'bg-rose-50/40')}>
                      <span className={'rounded-lg p-2 ' + item.color}><Icon size={16} aria-hidden="true" /></span>
                      <span className="min-w-0 flex-1 break-words">
                        <span className="block text-sm font-semibold text-slate-900">{item.title}</span>
                        <span className="mt-1 block whitespace-pre-wrap text-xs text-slate-600">{item.message}</span>
                        {item.time && <span className="mt-1 block text-[11px] text-slate-500">{item.time}</span>}
                      </span>
                      {!item.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-rose-600" aria-label="Chưa đọc" />}
                    </button>;
                  })}
                </div>
              </section>
            )}
          </div>

          {/* User Profile / Auth Button */}
          {user ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={function () {
                  sounds.playFlip();
                  setProfileDropdownOpen(!profileDropdownOpen);
                }}
                className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-2xl border border-pink-200 hover:border-pink-300 bg-white hover:bg-pink-50/40 transition-all cursor-pointer shadow-sm active:scale-95"
                title="Tài khoản học viên"
                aria-label="Tài khoản học viên"
              >
                {(function () {
                  const userAvatar = user.avatar || user.avatar_url;
                  const userName = user.name || user.username || (user.email ? user.email.split('@')[0] : 'Học viên');
                  return (
                    <>
                      {userAvatar ? (
                        <img
                          src={userAvatar}
                          alt={userName}
                          referrerPolicy="no-referrer"
                          crossOrigin="anonymous"
                          onError={function (e) {
                            e.currentTarget.style.display = 'none';
                            const fallback = e.currentTarget.parentElement ? e.currentTarget.parentElement.querySelector('.avatar-fallback') : null;
                            if (fallback) fallback.style.display = 'flex';
                          }}
                          className="w-7 h-7 rounded-xl object-cover border border-pink-200 shrink-0"
                        />
                      ) : null}
                      <div
                        className={`avatar-fallback w-7 h-7 rounded-xl bg-pink-600 text-white items-center justify-center font-bold text-xs shrink-0 ${userAvatar ? 'hidden' : 'flex'}`}
                      >
                        {(userName || 'H').charAt(0).toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-slate-800 hidden md:inline max-w-[120px] truncate">
                        {userName}
                      </span>
                    </>
                  );
                })()}
                <ChevronDown size={13} className={`text-slate-400 transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-3xl shadow-xl border border-pink-100 p-2 z-50 animate-in fade-in slide-in-from-top-1">
                  <div
                    onClick={function () {
                      sounds.playFlip();
                      setProfileDropdownOpen(false);
                      setProfileModalOpen(true);
                    }}
                    className="p-3 border-b border-pink-50 hover:bg-pink-50/60 rounded-2xl transition-colors cursor-pointer group"
                    title="Nhấn để xem chi tiết hồ sơ tài khoản"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-black text-slate-900 group-hover:text-pink-600 transition-colors truncate">
                        {user.name || user.username || (user.email ? user.email.split('@')[0] : 'Học viên Nihongo')}
                      </p>
                      <span className="text-[10px] text-pink-600 font-bold bg-pink-50 px-2 py-0.5 rounded-full border border-pink-200">
                        Hồ sơ
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{user.email}</p>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 text-[10px] font-black">
                        {gamification ? (gamification.level_tier || 'Tân Thủ N5') : 'Tân Thủ N5'}
                      </span>
                      <span className="text-[10px] text-slate-500 font-bold">{gamification ? (gamification.total_xp || 0) : 0} XP</span>
                    </div>
                  </div>

                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={function () {
                        sounds.playFlip();
                        setProfileDropdownOpen(false);
                        setProfileModalOpen(true);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-pink-50 hover:text-pink-700 rounded-xl transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <User size={14} className="text-pink-600" />
                      <span>Giao diện tài khoản</span>
                    </button>

                    <button
                      type="button"
                      onClick={function () {
                        sounds.playFlip();
                        setProfileDropdownOpen(false);
                        setActiveTab('notebook');
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-pink-50 hover:text-pink-700 rounded-xl transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <Bookmark size={14} className="text-pink-600" />
                      <span>Sổ tay từ vựng</span>
                    </button>

                    <button
                      type="button"
                      onClick={function () {
                        sounds.playFlip();
                        setProfileDropdownOpen(false);
                        window.dispatchEvent(new CustomEvent('hyper-open-update'));
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-pink-50 hover:text-pink-700 rounded-xl transition-colors cursor-pointer flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <RefreshCw size={14} className="text-pink-600" />
                        <span>Kiểm tra cập nhật</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">v{appUpdateVersion}</span>
                    </button>

                    <button
                      type="button"
                      onClick={function () {
                        sounds.playFlip();
                        setProfileDropdownOpen(false);
                        logout();
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer flex items-center gap-2"
                    >
                      <LogOut size={14} />
                      <span>Đăng xuất</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={function () {
                sounds.playFlip();
                openAuth('login');
              }}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-2xl ui-button-primary text-white text-xs font-bold transition-all cursor-pointer"
              title="Tài khoản học viên - Đăng nhập / Đăng ký"
            >
              <User size={14} />
              <span>Tài khoản</span>
            </button>
          )}
        </div>
      </header>

      {/* ── USER ACCOUNT PROFILE MODAL ── */}
      <AccountProfileModal
        isOpen={profileModalOpen}
        onClose={function () { setProfileModalOpen(false); }}
      />

      {/* ── MOBILE FULLSCREEN PREMIUM DICTIONARY OVERLAY ── */}
      {mobileSearchOpen && (
        <div className="learner-mobile-search fixed inset-0 h-dvh z-50 bg-white flex flex-col overflow-hidden animate-in fade-in">
          {/* Mobile Search Header */}
          <div className="p-3 border-b border-pink-100 flex items-center gap-2 bg-white/95 backdrop-blur-md">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-500" />
              <input
                ref={mobileInputRef}
                type="text"
                placeholder="Tra từ vựng, Kanji, âm Hán Việt..."
                value={searchQuery}
                onChange={function (e) { setSearchQuery(e.target.value); }}
                onKeyDown={function (e) {
                  if (e.key === 'Enter') saveRecentSearch(searchQuery);
                }}
                className="w-full pl-9 pr-8 py-2.5 rounded-2xl bg-pink-50/50 border border-pink-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={function () { setSearchQuery(''); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={function () { setMobileSearchOpen(false); }}
              className="px-3.5 py-2.5 rounded-2xl bg-pink-100 text-pink-700 font-bold text-xs shrink-0 cursor-pointer"
            >
              Đóng
            </button>
          </div>

          {/* Mobile Results Body */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-3 pb-16 space-y-3" style={{ WebkitOverflowScrolling: 'touch' }}>
            {!searchQuery.trim() ? (
              <div className="space-y-4 py-2">
                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase">
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-pink-500" />
                        <span>Lịch sử tra cứu gần đây</span>
                      </span>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="text-slate-400 hover:text-rose-600 text-[11px] font-bold"
                      >
                        Xóa tất cả
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map(function (term, idx) {
                        return (
                          <span
                            key={idx}
                            className="inline-flex items-center rounded-xl bg-slate-100 border border-slate-200 overflow-hidden"
                          >
                            <button
                              type="button"
                              onClick={function () { handleExecuteSearch(term); }}
                              className="pl-3 pr-1.5 py-1.5 text-slate-700 text-xs font-semibold"
                            >
                              {term}
                            </button>
                            <button
                              type="button"
                              aria-label={'Xóa ' + term}
                              onClick={function () { removeRecentSearch(term); }}
                              className="pr-2.5 pl-0.5 py-1.5 text-slate-400 hover:text-rose-600"
                            >
                              <X size={12} />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Dynamic AI Suggestions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-pink-700 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles size={13} />
                      <span>Trợ lý AI gợi ý tra cứu</span>
                    </span>
                    <button
                      type="button"
                      onClick={shuffleAiSuggestions}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-pink-50 text-pink-700 text-[11px] font-bold"
                    >
                      <RefreshCw size={11} />
                      <span>Đổi gợi ý</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {popularTopics.map(function (topic, idx) {
                      return (
                        <button
                          key={topic.label + idx}
                          type="button"
                          onClick={function () { handleExecuteSearch(topic.query); }}
                          className="p-2.5 rounded-xl bg-pink-50/50 border border-pink-100 text-left text-xs font-bold text-slate-800 flex items-center justify-between gap-2"
                        >
                          <span className="truncate">{topic.label}</span>
                          <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-white text-pink-700 border border-pink-200 shrink-0">
                            {topic.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : searchLoading ? (
              <div className="py-16 text-center space-y-2">
                <Loader2 size={24} className="animate-spin text-pink-600 mx-auto" />
                <p className="text-xs font-bold text-slate-400">Đang tìm kiếm từ điển N5 - N1...</p>
              </div>
            ) : searchResults.counts.total === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 space-y-3">
                <p className="font-bold text-slate-700 text-sm">
                  Không tìm thấy từ vựng cho 「{searchQuery}」
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMobileSearchOpen(false);
                    askAi(
                      'free_question',
                      { query: searchQuery },
                      `AI Phân Tích: 「${searchQuery}」`
                    );
                  }}
                  className="px-4 py-2.5 rounded-2xl bg-pink-50 text-pink-700 font-bold border border-pink-200 inline-flex items-center gap-1.5"
                >
                  <Sparkles size={15} />
                  <span>Nhờ AI Sensei phân tích</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3 divide-y divide-pink-50">
                {/* Vocab Section */}
                {searchResults.vocabularies.map((word) => {
                  const isFav = isFavorite ? isFavorite(word.id) : favorites?.[word.id];
                  return (
                    <div key={`mv_${word.id}`} className="py-3 flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <FuriganaWord
                            kanji={word.kanji}
                            kana={word.clean_kana || word.kana}
                            size="base"
                          />
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black border ${getLevelBadgeClass(word.level)}`}>
                            {word.level}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 font-bold leading-snug">
                          {word.clean_vietnamese || word.vietnamese}
                        </p>
                        {word.romaji && (
                          <span className="text-[11px] font-mono text-slate-400 block">
                            Romaji: {word.romaji}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakJapanese(word.kanji, word.clean_kana || word.kana)}
                          className="p-2 rounded-xl bg-pink-50 text-pink-600"
                        >
                          <Volume2 size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sounds.playCorrect();
                            if (toggleFavorite) toggleFavorite(word.id);
                          }}
                          className={`p-2 rounded-xl border ${
                            isFav ? 'bg-amber-50 text-amber-500 border-amber-200' : 'bg-white text-slate-400 border-slate-200'
                          }`}
                        >
                          <Bookmark size={16} fill={isFav ? '#f59e0b' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileSearchOpen(false);
                            askAi('explain_vocab', word, `AI Sensei: 「${word.kanji || word.kana}」`);
                          }}
                          className="p-2 rounded-xl bg-white border border-pink-200 text-pink-600 shadow-sm"
                        >
                          <Sparkles size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Kanji Section on Mobile */}
                {searchResults.kanji.length > 0 && (
                  <div className="pt-3 space-y-2">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-wider block">
                      CHỮ HÁN ({searchResults.kanji.length})
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {searchResults.kanji.map((kItem) => (
                        <div
                          key={`mk_${kItem.id || kItem.kanji}`}
                          className="p-2.5 rounded-2xl border border-pink-100 bg-pink-50/20 flex items-center justify-between"
                        >
                          <div>
                            <span className="text-2xl font-black font-jp text-pink-700 block">
                              {kItem.kanji}
                            </span>
                            <span className="text-xs font-bold text-slate-800 uppercase block">
                              {kItem.han_viet || kItem.hanviet}
                            </span>
                            <span className="text-[11px] text-slate-500 truncate block">
                              {kItem.meaning}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => speakJapanese(kItem.kanji)}
                            className="p-1.5 text-pink-600"
                          >
                            <Volume2 size={15} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Bottom Footer */}
          <div className="p-3 border-t border-pink-100 bg-slate-50 shrink-0">
            <button
              type="button"
              onClick={handleViewFullDictionary}
              className="w-full py-3 rounded-2xl bg-pink-600 text-white font-bold text-xs shadow-lotus text-center cursor-pointer"
            >
              Mở trang Từ điển đầy đủ
            </button>
          </div>
        </div>
      )}
    </>
  );
}
