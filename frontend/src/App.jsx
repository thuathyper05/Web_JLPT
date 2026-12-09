import React, { useState, useEffect } from 'react';
import { useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MobileBottomNav from './components/MobileBottomNav';
import AuthModal from './components/AuthModal';
import AiExplainModal from './components/AiExplainModal';
import AiChatBubble from './components/AiChatBubble';
import SignatureLoader from './components/SignatureLoader';
import AppUpdateBanner from './components/AppUpdateBanner';
import LevelOnboardingModal from './components/LevelOnboardingModal';

import DashboardPage from './pages/DashboardPage';
import LessonsPage from './pages/LessonsPage';
import KanjiPage from './pages/KanjiPage';
import ParticlesPage from './pages/ParticlesPage';
import FlashcardPage from './pages/FlashcardPage';
import ListeningPage from './pages/ListeningPage';
import QuizPage from './pages/QuizPage';
import MockExamPage from './pages/MockExamPage';
import PracticePage from './pages/PracticePage';
import WordMatchPage from './pages/WordMatchPage';
import GamesPage from './pages/GamesPage';
import NotebookPage from './pages/NotebookPage';
import DictionaryPage from './pages/DictionaryPage';
import AiSenseiPage from './pages/AiSenseiPage';
import SupportPage from './pages/SupportPage';
import ForumPage from './pages/ForumPage';
import LevelComingSoonPage from './pages/LevelComingSoonPage';
import AdminPage from './pages/AdminPage';

export default function App() {
  const { activeTab, pageLoading, loadingMessage, sidebarCollapsed, toggleSidebarCollapse } = useApp();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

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

  if (isAdminPath) {
    return <AdminPage />;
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
      case 'support':
        return <SupportPage />;
      case 'forum':
        return <ForumPage />;
      case 'level-coming-soon':
        return <LevelComingSoonPage />;
      default:
        return <DashboardPage />;
    }
  }

  if (activeTab === 'forum') {
    return (
      <div className="min-h-screen bg-[#fcfcfd] text-slate-900 font-sans antialiased">
        {pageLoading && <SignatureLoader message={loadingMessage} />}
        <ForumPage />
        <AiChatBubble />
        <AiExplainModal />
        <AuthModal />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-slate-800 flex relative">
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
      <div className={'flex-1 flex flex-col min-w-0 transition-all duration-300 ' + (sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64')}>
        {/* Sticky Top Header */}
        <Header onOpenMobileMenu={function () { setMobileSidebarOpen(true); }} />

        {/* Dynamic View Area */}
        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12 max-w-7xl w-full mx-auto focus:outline-none">
          {renderContent()}
        </main>
      </div>

      {/* ── 3. MOBILE BOTTOM NAVIGATION ── */}
      <MobileBottomNav onOpenMobileMenu={function () { setMobileSidebarOpen(true); }} />

      {/* ── 4. FLOATING AI CHAT BUBBLE ── */}
      <AiChatBubble />

      {/* ── 5. AI EXPLANATION MODAL ── */}
      <AiExplainModal />

      {/* ── 6. AUTHENTICATION MODAL ── */}
      <AuthModal />

      {/* ── 7. LIVE APP UPDATE NOTIFICATION BANNER ── */}
      <AppUpdateBanner />

      {/* ── 8. DIALOG CHỌN CẤP ĐỘ CHO NGƯỜI MỚI ── */}
      <LevelOnboardingModal />
    </div>
  );
}
