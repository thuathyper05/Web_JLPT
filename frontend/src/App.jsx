import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import AuthModal from './components/AuthModal';
import AnnouncementPopup from './components/AnnouncementPopup';
import AiExplainModal from './components/AiExplainModal';
import AiChatBubble from './components/AiChatBubble';
import SignatureLoader from './components/SignatureLoader';
import AppUpdateBanner from './components/AppUpdateBanner';
import LevelOnboardingModal from './components/LevelOnboardingModal';
import StreakCelebrationModal from './components/StreakCelebrationModal';

import AppFooter from './components/AppFooter';
import DashboardPage from './pages/DashboardPage';

const LessonsPage = lazy(() => import('./pages/LessonsPage'));
const KanjiPage = lazy(() => import('./pages/KanjiPage'));
const ParticlesPage = lazy(() => import('./pages/ParticlesPage'));
const FlashcardPage = lazy(() => import('./pages/FlashcardPage'));
const PracticePage = lazy(() => import('./pages/PracticePage'));
const WordMatchPage = lazy(() => import('./pages/WordMatchPage'));
const NotebookPage = lazy(() => import('./pages/NotebookPage'));
const DictionaryPage = lazy(() => import('./pages/DictionaryPage'));
const AiSenseiPage = lazy(() => import('./pages/AiSenseiPage'));
const SupportPage = lazy(() => import('./pages/SupportPage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const PricingPage = lazy(() => import('./pages/PricingPage'));
const LevelComingSoonPage = lazy(() => import('./pages/LevelComingSoonPage'));
const ListeningPage = lazy(() => import('./pages/ListeningPage'));
const QuizPage = lazy(() => import('./pages/QuizPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));

const MockExamPage = lazy(() => import('./pages/MockExamPage'));
const GamesPage = lazy(() => import('./pages/GamesPage'));

export default function App() {
  const { activeTab, pageLoading, loadingMessage, sidebarCollapsed, toggleSidebarCollapse } = useApp();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [adminAccess, setAdminAccess] = useState('checking');

  // Dedicated Independent Admin Portal Routing
  const [isAdminPath, setIsAdminPath] = useState(function () {
    if (typeof window === 'undefined') return false;
    return (
      window.location.pathname === '/admin' ||
      window.location.pathname.startsWith('/admin/') ||
      window.location.hash.startsWith('#/admin')
    );
  });

  useEffect(function () {
    function handlePopState() {
      const checkAdmin =
        window.location.pathname === '/admin' ||
        window.location.pathname.startsWith('/admin/') ||
        window.location.hash.startsWith('#/admin');
      setIsAdminPath(checkAdmin);
    }

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return function () {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  useEffect(() => {
    if (!isAdminPath) return;
    const controller = new AbortController();
    const token = window.location.hash.startsWith('#/admin') && !/^\/admin(?:\/|$)/.test(window.location.pathname)
      ? null : sessionStorage.getItem('hyper_admin_token');
    setAdminAccess('checking');
    if (!token) {
      setAdminAccess('denied');
      return;
    }
    fetch('/api/admin/me', {
      headers: { Authorization: 'Bearer ' + token },
      cache: 'no-store',
      signal: controller.signal
    }).then(response => {
      if (!controller.signal.aborted) setAdminAccess(response.ok ? 'allowed' : 'denied');
    }).catch(() => {
      if (!controller.signal.aborted) setAdminAccess('denied');
    });
    return () => controller.abort();
  }, [isAdminPath]);

  if (isAdminPath) {
    if (adminAccess === 'checking') return <p role="status">Đang tải.</p>;
    if (adminAccess !== 'allowed') return <main><h1>Không tìm thấy trang.</h1><a href="/">Về trang chủ</a></main>;
    return <Suspense fallback={<SignatureLoader message="Đang tải trang quản trị" />}><AdminPage /></Suspense>;
  }

  function renderContent() {
    switch (activeTab) {
      case 'home':
        return <DashboardPage />;
      case 'lessons':
        return <LessonsPage />;
      case 'kanji':
        return <KanjiPage />;
      case 'particles':
        return <ParticlesPage />;
      case 'dictionary':
        return <DictionaryPage />;
      case 'notebook':
        return <NotebookPage />;
      case 'listening':
        return <ListeningPage />;
      case 'flashcard':
        return <FlashcardPage />;
      case 'quiz':
        return <QuizPage />;
      case 'mock_exam':
        return <MockExamPage />;
      case 'practice':
      case 'typing':
        return <PracticePage />;
      case 'wordmatch':
        return <WordMatchPage />;
      case 'games':
        return <GamesPage />;
      case 'ai_sensei':
      case 'sensei':
        return <AiSenseiPage />;
      case 'resources':
        return <ResourcesPage />;
      case 'support':
        return <SupportPage />;
      case 'pricing':
        return <PricingPage />;
      case 'level-coming-soon':
        return <LevelComingSoonPage />;
      default:
        return <DashboardPage />;
    }
  }


  return (
    <div className="learner-shell min-h-dvh text-slate-800 flex relative">
      {/* Skip link chuẩn WCAG 2.2 cho điều hướng bàn phím */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-pink-600 focus:text-white focus:font-bold focus:text-xs focus:shadow-lg"
      >
        Chuyển đến nội dung chính
      </a>

      {/* ── BESPOKE TRANSITION / PAGE LOADER ── */}
      {pageLoading && <SignatureLoader message={loadingMessage} />}

      {/* ── 1. SIDEBAR (DESKTOP & MOBILE DRAWER) - GIỮ NGUYÊN ĐỊNH DẠNG & KHOẢNG CÁCH ── */}
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={function () { setMobileSidebarOpen(false); }}
        sidebarCollapsed={sidebarCollapsed}
        toggleSidebarCollapse={toggleSidebarCollapse}
      />

      {/* ── 2. MAIN CONTENT WRAPPER ── */}
      <div className={'flex-1 flex flex-col min-w-0 lg:transition-[padding-left] lg:duration-300 ' + (sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64')}>
        {/* Sticky Top Header */}
        <Header onOpenMobileMenu={function () { setMobileSidebarOpen(true); }} />

        {/* Dynamic View Area */}
        <main id="main-content" tabIndex={-1} className="learner-content min-h-[calc(100dvh-var(--header-height))] flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12 max-w-7xl w-full mx-auto focus:outline-none">
          <Suspense fallback={<p role="status" className="study-notice">Đang tải trang…</p>}>
            {renderContent()}
          </Suspense>
        </main>
        <AppFooter />
      </div>

      {/* ── 3. MOBILE BOTTOM NAVIGATION ── */}
      <MobileBottomNav onOpenMobileMenu={function () { setMobileSidebarOpen(true); }} />

      {/* ── 4. FLOATING AI CHAT BUBBLE ── */}
      <AiChatBubble />

      {/* ── 5. AI EXPLANATION MODAL ── */}
      <AiExplainModal />

      {/* ── 6. AUTHENTICATION MODAL ── */}
      <AuthModal />
        <AnnouncementPopup />

      {/* ── 7. LIVE APP UPDATE NOTIFICATION BANNER ── */}
      <AppUpdateBanner />

      {/* ── 8. DIALOG CHỌN CẤP ĐỘ CHO NGƯỜI MỚI ── */}
      <LevelOnboardingModal />

      {/* ── 9. HIỆU ỨNG HOẠT ẢNH TĂNG CHUỖI CAO CẤP ── */}
      <StreakCelebrationModal />
    </div>
  );
}
