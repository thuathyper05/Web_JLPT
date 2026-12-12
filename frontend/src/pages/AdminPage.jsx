import React, { useState, useEffect, useMemo, useRef } from 'react';
import AdminResources from '../components/AdminResources';
import AdminBilling from '../components/AdminBilling';
import AdminPlans from '../components/AdminPlans';
import AdminCoupons from '../components/AdminCoupons';
import AdminAnnouncements from '../components/AdminAnnouncements';
import AdminCustomers from '../components/AdminCustomers';
import AdminExams from '../components/AdminExams';
import {
  Shield,
  Tag,
  ShieldAlert,
  ShieldCheck,
  Users,
  Activity,
  Bell,
  MessageSquare,
  Server,
  Lock,
  Trash2,
  Search,
  RefreshCw,
  LogOut,
  ExternalLink,
  Smartphone,
  Laptop,
  Globe,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calendar,
  Send,
  Database,
  Cpu,
  Zap,
  ChevronRight,
  Eye,
  X
} from 'lucide-react';
import { sounds } from '../services/sounds';

export default function AdminPage() {
  const [adminToken, setAdminToken] = useState(() => {
    return sessionStorage.getItem('hyper_admin_token') || localStorage.getItem('hyper_admin_token') || '';
  });
  const [adminUser, setAdminUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('hyper_admin_user') || 'null');
    } catch {
      return null;
    }
  });

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard state
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'logs' | 'notifications' | 'feedbacks'
  const [menuOpen, setMenuOpen] = useState(false);
  const refreshInFlight = useRef(null);
  const [refreshError, setRefreshError] = useState('');
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [loadingData, setLoadingData] = useState(false);
  const [stats, setStats] = useState(null);
  const [usersList, setUsersList] = useState([]);
  const [userSource, setUserSource] = useState(null);
  const [userError, setUserError] = useState('');
  const [activityLogs, setActivityLogs] = useState([]);
  const [feedbacksList, setFeedbacksList] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);

  // Search & filter state
  const [logSearch, setLogSearch] = useState('');
  const [logActionFilter, setLogActionFilter] = useState('all');

  // Broadcast Notification Form state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifContent, setNotifContent] = useState('');
  const [notifType, setNotifType] = useState('update');
  const [notifLevel, setNotifLevel] = useState('all');
  const [submittingNotif, setSubmittingNotif] = useState(false);

  // Status message / toast
  const [alertMsg, setAlertMsg] = useState(null);

  const showAlert = (text, type = 'success') => {
    setAlertMsg({ text, type });
    setTimeout(() => setAlertMsg(null), 4000);
  };

  // ── 1. ADMIN AUTHENTICATION ──
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword
        })
      });
      const data = await res.json();

      if (res.ok && data.success && data.token) {
        sounds.playLevelUp();
        sessionStorage.setItem('hyper_admin_token', data.token);
        sessionStorage.setItem('hyper_admin_user', JSON.stringify(data.user));
        setAdminToken(data.token);
        setAdminUser(data.user);
        showAlert('Đăng nhập Quản Trị Viên Tối Cao thành công!', 'success');
      } else {
        sounds.playIncorrect();
        setLoginError(data.message || 'Tài khoản hoặc mật khẩu không chính xác.');
      }
    } catch (err) {
      setLoginError('Lỗi kết nối máy chủ quản trị.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleAdminLogout = () => {
    sounds.playFlip();
    sessionStorage.removeItem('hyper_admin_token');
    sessionStorage.removeItem('hyper_admin_user');
    localStorage.removeItem('hyper_admin_token');
    setAdminToken('');
    setAdminUser(null);
  };

  // ── 2. FETCH ADMIN DATA ──
  const fetchAllAdminData = async () => {
    if (!adminToken || refreshInFlight.current) return;
    const controller = new AbortController();
    refreshInFlight.current = controller;
    setLoadingData(true);
    const headers = { Authorization: 'Bearer ' + adminToken };
    const endpoints = [
      ['stats', data => setStats(data.stats)],
      ['users', data => { setUsersList(data.users || []); setUserSource(data.source); setUserError(''); }],
      ['activity-logs?all=1', data => setActivityLogs(data.logs || [])],
      ['feedbacks?all=1', data => setFeedbacksList(data.feedbacks || [])],
      ['notifications', data => setNotificationsList(data.notifications || [])]
    ];
    try {
      const results = await Promise.allSettled(endpoints.map(async ([endpoint, update]) => {
        const response = await fetch('/api/admin/' + endpoint, { headers, cache: 'no-store', signal: controller.signal });
        const data = await response.json();
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) {
          handleAdminLogout();
          throw Error('Phiên quản trị không còn hiệu lực.');
        }
        if (!response.ok || !data.success) {
          if (endpoint === 'users') setUserError(data.message || 'Không tải được danh sách người dùng.');
          throw Error(endpoint);
        }
        update(data);
      }));
      if (!controller.signal.aborted) {
        const failed = results.filter(result => result.status === 'rejected').length;
        setRefreshError(failed ? 'Có ' + failed + ' nguồn dữ liệu chưa cập nhật. Đang giữ kết quả đã tải trước đó.' : '');
        if (!failed) setLastRefreshed(new Date());
      }
    } finally {
      if (refreshInFlight.current === controller) {
        refreshInFlight.current = null;
        setLoadingData(false);
      }
    }
  };

  useEffect(() => {
    if (!adminToken) return;
    const refreshVisible = () => { if (!document.hidden) fetchAllAdminData(); };
    fetchAllAdminData();
    const timer = setInterval(refreshVisible, 5000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
      refreshInFlight.current?.abort();
      refreshInFlight.current = null;
    };
  }, [adminToken]);

  // ── 3. ACTIONS: USERS (BAN / UNBAN / DELETE) ──
  const handleToggleBanUser = async (userId, currentStatus, reason) => {
    try {
      sounds.playFlip();
      const res = await fetch(`/api/admin/users/${userId}/ban`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: currentStatus === 'banned' ? 'active' : 'banned', reason })
      });
      const data = await res.json();
      if (data.success) {
        showAlert(data.message, 'success');
        setUsersList((prev) =>
          prev.map((u) => (u.id === userId ? { ...u, status: data.status, lock_reason: data.lock_reason } : u))
        );
        fetchAllAdminData();
        return true;
      } else {
        showAlert(data.message, 'error');
      }
    } catch {
      showAlert('Lỗi xử lý tài khoản người dùng.', 'error');
    }
  };

  const handleDeleteUser = async (userId, userEmail) => {
    if (!window.confirm(`Xác nhận xóa vĩnh viễn tài khoản ${userEmail}? Hành động này không thể hoàn tác.`)) {
      return;
    }
    try {
      sounds.playFlip();
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      const data = await res.json();
      if (data.success) {
        showAlert(data.message, 'success');
        setUsersList((prev) => prev.filter((u) => u.id !== userId));
      } else {
        showAlert(data.message, 'error');
      }
    } catch {
      showAlert('Lỗi khi xóa tài khoản.', 'error');
    }
  };

  // ── 4. ACTIONS: BROADCAST NOTIFICATIONS ──
  const handleCreateNotification = async (e) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifContent.trim()) {
      showAlert('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo.', 'error');
      return;
    }

    setSubmittingNotif(true);
    try {
      sounds.playLevelUp();
      const res = await fetch('/api/admin/notifications', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: notifTitle.trim(),
          content: notifContent.trim(),
          type: notifType,
          target_level: notifLevel
        })
      });
      const data = await res.json();

      if (data.success && data.notification) {
        showAlert('Đã phát thông báo mới thành công đến toàn thể học viên!', 'success');
        setNotificationsList((prev) => [data.notification, ...prev]);
        setNotifTitle('');
        setNotifContent('');
      } else {
        showAlert(data.message || 'Lỗi phát thông báo.', 'error');
      }
    } catch {
      showAlert('Lỗi kết nối khi phát thông báo.', 'error');
    } finally {
      setSubmittingNotif(false);
    }
  };

  const handleDeleteNotification = async (notifId) => {
    try {
      sounds.playFlip();
      const res = await fetch(`/api/admin/notifications/${notifId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Đã gỡ bỏ thông báo.', 'success');
        setNotificationsList((prev) => prev.filter((n) => n.id !== notifId));
      }
    } catch {
      showAlert('Lỗi khi xóa thông báo.', 'error');
    }
  };

  // ── 5. ACTIONS: SUPPORT FEEDBACK STATUS ──
  const handleResolveFeedback = async (feedbackId, currentStatus) => {
    try {
      sounds.playFlip();
      const nextStatus = currentStatus === 'resolved' ? 'pending' : 'resolved';
      const res = await fetch(`/api/admin/feedbacks/${feedbackId}/status`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (data.success) {
        showAlert('Đã cập nhật trạng thái phản hồi.', 'success');
        setFeedbacksList((prev) =>
          prev.map((f) => (f.id === feedbackId ? { ...f, status: nextStatus } : f))
        );
      }
    } catch {
      showAlert('Lỗi khi cập nhật phản hồi.', 'error');
    }
  };

  // Filtered Users List

  // Filtered Activity Logs
  const filteredLogs = useMemo(() => {
    let list = activityLogs;
    if (logActionFilter !== 'all') {
      list = list.filter((l) => l.action === logActionFilter);
    }
    if (logSearch.trim()) {
      const q = logSearch.toLowerCase().trim();
      list = list.filter(
        (l) =>
          (l.user_email && l.user_email.toLowerCase().includes(q)) ||
          (l.user_name && l.user_name.toLowerCase().includes(q)) ||
          (l.action && l.action.toLowerCase().includes(q)) ||
          (l.ip_address && l.ip_address.toLowerCase().includes(q)) ||
          (l.device_type && l.device_type.toLowerCase().includes(q))
      );
    }
    return list;
  }, [activityLogs, logActionFilter, logSearch]);

  // Unique actions for log filter
  const uniqueActions = useMemo(() => {
    const set = new Set();
    activityLogs.forEach((l) => {
      if (l.action) set.add(l.action);
    });
    return Array.from(set);
  }, [activityLogs]);

  // ═══════════════════════════════════════════════════════
  // VIEW 1: HIGH-SECURITY INDEPENDENT LOGIN GATE
  // ═══════════════════════════════════════════════════════
  if (!adminToken) {
    return (
      <div className="admin-console min-h-screen bg-white text-slate-700 flex flex-col justify-center items-center p-4 selection:bg-pink-600 selection:text-slate-900 relative overflow-hidden">
        {/* Ambient Dark Neon Glows */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-pink-600/15 rounded-full blur-[128px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-rose-600/15 rounded-full blur-[128px] pointer-events-none" />

        <div className="w-full max-w-md relative z-10 space-y-6">
          {/* Header Brand */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/30 text-pink-700 text-xs font-black uppercase tracking-wider">
              <Shield className="w-3.5 h-3.5" />
              <span>Cổng Quản Trị Độc Lập</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              HYPER JP CONTROL CENTER
            </h1>
            <p className="text-xs text-slate-700">
              Khu vực bảo mật tối cao. Chỉ dành riêng cho Quản Trị Viên hệ thống.
            </p>
          </div>

          {/* Login Card */}
          <div className="bg-white backdrop-blur-2xl border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm space-y-5">
            {loginError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Tài khoản Quản trị viên
                </label>
                <div className="relative">
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    placeholder="Nhập email quản trị"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-600 focus:outline-none focus:border-pink-500 transition-colors font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Mật khẩu bảo mật
                </label>
                <div className="relative">
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    placeholder="Nhập mật khẩu quản trị..."
                    className="w-full px-4 py-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-600 focus:outline-none focus:border-pink-500 transition-colors"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-3.5 rounded-xl bg-rose-700 text-white font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer disabled:opacity-75"
              >
                {loginLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang xác thực bảo mật...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Đăng Nhập Quản Trị</span>
                  </>
                )}
              </button>
            </form>

            <div className="pt-2 text-center">
              <a
                href="/"
                className="text-xs text-slate-500 hover:text-slate-700 transition-colors inline-flex items-center gap-1 font-semibold"
              >
                <span>Trở về WebApp học tập người dùng</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════
  // VIEW 2: FULL INDEPENDENT EXECUTIVE DASHBOARD
  // ═══════════════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-white text-slate-700 flex flex-col font-sans selection:bg-pink-600 selection:text-slate-900">
      {/* Toast Alert Notification */}
      {alertMsg && (
        <div className="fixed top-5 right-5 z-50 animate-in slide-in-from-top-3 duration-200">
          <div
            className={`px-4 py-3 rounded-2xl shadow-sm border text-xs font-bold flex items-center gap-2.5 ${
              alertMsg.type === 'error'
                ? 'bg-rose-50 border-rose-500/50 text-rose-700'
                : 'bg-emerald-50 border-emerald-500/50 text-emerald-700'
            }`}
          >
            {alertMsg.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-700" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            )}
            <span>{alertMsg.text}</span>
          </div>
        </div>
      )}

      {/* ── 1. EXECUTIVE HEADER ── */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[100rem] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-lg bg-rose-50 text-rose-700"><Shield size={21} /></span>
            <div>
              <p className="text-xs font-semibold text-slate-500">HYPER JLPT</p>
              <p className="font-bold text-slate-900">Quản trị hệ thống</p>
              {lastRefreshed && <p className="text-xs text-slate-500">Cập nhật {lastRefreshed.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="study-action lg:hidden" aria-expanded={menuOpen} aria-controls="admin-menu" onClick={() => setMenuOpen(v => !v)}>
              {menuOpen ? 'Đóng menu' : 'Menu'}
            </button>
            <button type="button" className="study-action" disabled={loadingData} onClick={fetchAllAdminData}>
              <RefreshCw size={15} className={loadingData ? 'animate-spin' : ''} /> Làm mới
            </button>
            <a href="/" className="study-action" target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> Web học tập</a>
            <button type="button" className="study-action" onClick={handleAdminLogout}><LogOut size={15} /> Đăng xuất</button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[100rem] flex-1 lg:grid-cols-[15.5rem_minmax(0,1fr)]">
        <aside id="admin-menu" className={(menuOpen ? 'block' : 'hidden') + ' border-b border-slate-200 bg-white lg:block lg:border-b-0 lg:border-r'}>
          <div className="lg:sticky lg:top-20">
            <nav className="space-y-1 p-3" aria-label="Quản trị">
              {[
                ['overview', 'Tổng quan', Server],
                ['users', 'Tài khoản', Users, usersList.length],
                ['resources', 'Tài liệu và sách', Database],
                ['exams', 'Đề thi JLPT', Database],
                ['billing', 'Gói và đơn hàng', ShieldCheck],
                ['coupons', 'Mã giảm giá', Tag],
                ['notifications', 'Thông báo', Bell],
                ['announcement-popups', 'Thông báo ảnh', Bell],
                ['feedbacks', 'Yêu cầu hỗ trợ', MessageSquare, stats?.pendingFeedbacks],
                ['logs', 'Nhật ký hoạt động', Activity]
              ].map(([id, label, Icon, count]) => (
                <button key={id} type="button" aria-current={activeTab === id ? 'page' : undefined}
                  onClick={() => { setActiveTab(id); setMenuOpen(false); window.scrollTo(0, 0); }}
                  className={'flex min-h-11 w-full items-center gap-2.5 border px-3 text-left text-sm font-semibold transition-colors ' +
                    (activeTab === id ? 'border-primary/20 bg-rose-50 text-rose-700' : 'border-transparent text-slate-700 hover:bg-slate-50')}>
                  <Icon size={17} aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {count > 0 && <span className="rounded bg-white px-1.5 py-0.5 text-xs tabular-nums text-slate-600">{count}</span>}
                </button>
              ))}
            </nav>
            <div className="mx-4 border-t border-slate-200 py-4">
              <p className="text-xs font-semibold text-slate-500">Đang đăng nhập</p>
              <p className="mt-1 break-all text-sm font-semibold text-slate-800">{adminUser?.email || 'Quản trị viên'}</p>
            </div>
          </div>
        </aside>
        <main className="min-w-0 space-y-6 p-4 sm:p-6 lg:p-8">
          {refreshError && <p role="status" className="study-notice">{refreshError}</p>}
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {{ overview: 'Tổng quan', users: 'Tài khoản', resources: 'Tài liệu và sách', billing: 'Gói và đơn hàng', coupons: 'Mã giảm giá', exams: 'Đề thi JLPT', notifications: 'Thông báo', 'announcement-popups': 'Thông báo ảnh', feedbacks: 'Yêu cầu hỗ trợ', logs: 'Nhật ký hoạt động' }[activeTab]}
          </h1>
        {/* ══════════════════════════════════════════════════
            TAB 1: TỔNG QUAN HỆ THỐNG (SYSTEM OVERVIEW)
            ══════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <dl className="ui-card grid gap-4 p-4 text-sm sm:grid-cols-3">
            <div><dt>Học viên trong danh sách</dt><dd className="font-bold">{usersList.length}</dd></div>
            <div><dt>Tài khoản có gói</dt><dd className="font-bold">{usersList.filter(user => user.subscription && user.subscription.planId !== 'free').length}</dd></div>
            <div><dt>Đang bị khóa</dt><dd className="font-bold">{usersList.filter(user => user.status === 'banned').length}</dd></div>
            <div><dt>Thông báo</dt><dd className="font-bold">{notificationsList.length}</dd></div>
            <div><dt>Yêu cầu hỗ trợ</dt><dd className="font-bold">{stats?.totalFeedbacks ?? '—'}</dd></div>
            <div><dt>Lượt hoạt động</dt><dd className="font-bold">{stats?.totalActivities ?? '—'}</dd></div>
          </dl>
        )}
        {activeTab === 'overview' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Top 4 Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 relative overflow-hidden shadow-xs">
                <div className="flex items-center justify-between text-slate-700 text-xs font-bold">
                  <span>Tổng Tài Khoản Khách Hàng</span>
                  <Users className="w-4 h-4 text-pink-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {stats?.totalUsers || usersList.length || 0}
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  {stats?.activeToday || 0} học viên hoạt động trong ngày
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 relative overflow-hidden shadow-xs">
                <div className="flex items-center justify-between text-slate-700 text-xs font-bold">
                  <span>Kho Dữ Liệu Học N5 - N1</span>
                  <Database className="w-4 h-4 text-rose-500" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  9.584 từ
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  130 bài học · 607 Kanji · 276 Ngữ pháp
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 relative overflow-hidden shadow-xs">
                <div className="flex items-center justify-between text-slate-700 text-xs font-bold">
                  <span>Nhật Ký Hoạt Động Đã Ghi</span>
                  <Activity className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {stats?.totalActivities || activityLogs.length || 0}
                </div>
                <p className="text-[11px] text-emerald-700/80 font-medium flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                  <span>Ghi nhận thời gian, IP và thiết bị</span>
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2 relative overflow-hidden shadow-xs">
                <div className="flex items-center justify-between text-slate-700 text-xs font-bold">
                  <span>Trạng Thái Hạ Tầng</span>
                  <Server className="w-4 h-4 text-cyan-700" />
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                  <span>Hoạt Động 100%</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  PostgreSQL Cloud · Render WebApp v1.2
                </p>
              </div>
            </div>

            {/* Quick Actions & Recent Logs Preview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Quick Actions */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h3 className="font-black text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Zap className="w-4 h-4 text-pink-500" />
                  <span>Thao Tác Nhanh Quản Trị</span>
                </h3>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('notifications')}
                    className="w-full p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-pink-500/40 text-left transition-colors flex items-center justify-between cursor-pointer group"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-pink-700 transition-colors">
                        Phát thông báo toàn hệ thống
                      </h4>
                      <p className="text-[11px] text-slate-700">
                        Gửi tin tức, lịch bảo trì hoặc cập nhật tính năng mới
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-pink-700" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('users')}
                    className="w-full p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-pink-500/40 text-left transition-colors flex items-center justify-between cursor-pointer group"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-pink-700 transition-colors">
                        Quản lý & kiểm tra tài khoản khách hàng
                      </h4>
                      <p className="text-[11px] text-slate-700">
                        Xem danh sách học viên, chuỗi Streak và trạng thái khóa/mở
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-pink-700" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="w-full p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-pink-500/40 text-left transition-colors flex items-center justify-between cursor-pointer group"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 group-hover:text-pink-700 transition-colors">
                        Theo dõi nhật ký hoạt động thiết bị
                      </h4>
                      <p className="text-[11px] text-slate-700">
                        Kiểm tra thiết bị iPhone, Android, Laptop và IP đăng nhập
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-pink-700" />
                  </button>
                </div>
              </div>

              {/* Right: Recent Activity Logs Preview */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-700" />
                    <span>Hoạt Động Gần Đây Nhất</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="text-xs text-pink-700 hover:underline font-bold"
                  >
                    Xem tất cả
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {activityLogs.slice(0, 5).map((log) => (
                    <div key={log.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 truncate max-w-[150px]">
                            {log.user_name || log.user_email}
                          </span>
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 text-pink-700 text-[10px] font-mono">
                            {log.action}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 truncate">
                          {log.device_type} · {log.os_name} ({log.browser_name}) · IP: {log.ip_address}
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono shrink-0">
                        {new Date(log.created_at).toLocaleTimeString('vi-VN')}
                      </span>
                    </div>
                  ))}
                  {activityLogs.length === 0 && (
                    <p className="text-xs text-slate-500 italic py-4 text-center">
                      Chưa có nhật ký hoạt động nào được ghi nhận.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            TAB 2: QUẢN LÝ TÀI KHOẢN KHÁCH HÀNG (USERS)
            ══════════════════════════════════════════════════ */}
        {activeTab === 'users' && userError && <p role="alert" className="study-notice">{userError}</p>}
        {activeTab === 'users' && userSource === 'memory' &&
          <p className="study-notice">Đang hiển thị tài khoản trong bộ nhớ cục bộ. Tài khoản PostgreSQL sẽ hiện khi có kết nối.</p>}
        {activeTab === 'users' && <AdminCustomers users={usersList} adminEmail={adminUser?.email}
          onToggleBan={handleToggleBanUser} onDelete={handleDeleteUser} />}

        {/* ══════════════════════════════════════════════════
            TAB 3: NHẬT KÝ THIẾT BỊ & HOẠT ĐỘNG (AUDIT LOGS)
            ══════════════════════════════════════════════════ */}
        {activeTab === 'logs' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4">
              <div>
                <h3 className="font-black text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-700" />
                  <span>Nhật Ký Thiết Bị & IP Đăng Nhập ({filteredLogs.length})</span>
                </h3>
                <p className="text-xs text-slate-700">
                  Ghi lại thời gian thực, IP, hệ điều hành (iOS, Android, Windows) và hành động
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={logActionFilter}
                  onChange={(e) => setLogActionFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-pink-500 cursor-pointer"
                >
                  <option value="all">Tất cả hành động</option>
                  {uniqueActions.map((act) => (
                    <option key={act} value={act}>
                      {act}
                    </option>
                  ))}
                </select>

                <div className="relative w-full sm:w-60">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm IP, email, thiết bị..."
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-pink-500"
                  />
                </div>
              </div>
            </div>

            {/* Logs Table */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Thời Gian</th>
                      <th className="py-3 px-4">Học Viên</th>
                      <th className="py-3 px-4">Hành Động</th>
                      <th className="py-3 px-4">Thiết Bị Sử Dụng</th>
                      <th className="py-3 px-4">Địa Chỉ IP</th>
                      <th className="py-3 px-4">Chi Tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 font-mono">
                    {filteredLogs.map((log) => {
                      const isMobile = log.device_type?.toLowerCase().includes('mobile') || log.os_name?.toLowerCase().includes('ios') || log.os_name?.toLowerCase().includes('android');

                      return (
                        <tr key={log.id} className="hover:bg-slate-100 transition-colors">
                          {/* Time */}
                          <td className="py-3 px-4 text-slate-700 text-[11px] whitespace-nowrap">
                            {new Date(log.created_at).toLocaleString('vi-VN')}
                          </td>

                          {/* User */}
                          <td className="py-3 px-4 font-sans">
                            <span className="font-bold text-slate-900 block truncate max-w-[150px]">
                              {log.user_name || 'Khách vãng lai'}
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate max-w-[150px] font-mono">
                              {log.user_email || 'guest@webapp'}
                            </span>
                          </td>

                          {/* Action */}
                          <td className="py-3 px-4 font-sans">
                            <span className="px-2 py-0.5 rounded-lg bg-pink-500/15 text-pink-700 border border-pink-500/30 text-[10px] font-bold">
                              {log.action}
                            </span>
                          </td>

                          {/* Device & OS */}
                          <td className="py-3 px-4 font-sans">
                            <div className="flex items-center gap-1.5">
                              {isMobile ? (
                                <Smartphone className="w-3.5 h-3.5 text-pink-700 shrink-0" />
                              ) : (
                                <Laptop className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
                              )}
                              <span className="text-slate-700 text-xs">
                                {log.device_type} · {log.os_name}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-500 block">
                              Trình duyệt: {log.browser_name}
                            </span>
                          </td>

                          {/* IP Address */}
                          <td className="py-3 px-4 text-slate-700 font-mono text-[11px]">
                            {log.ip_address}
                          </td>

                          {/* Details JSON */}
                          <td className="py-3 px-4 text-slate-700 text-[10px] max-w-xs truncate font-mono">
                            {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details || '—'}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredLogs.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-xs text-slate-500 italic font-sans">
                          Không tìm thấy bản ghi hoạt động nào phù hợp.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            TAB 4: THÔNG BÁO TOÀN HỆ THỐNG (NOTIFICATIONS)
            ══════════════════════════════════════════════════ */}
        {activeTab === 'notifications' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in duration-200">
            {/* Left: Broadcast Form */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-black text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Bell className="w-4 h-4 text-pink-500" />
                <span>Soạn Thông Báo Toàn Hệ Thống</span>
              </h3>

              <form onSubmit={handleCreateNotification} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tiêu đề thông báo
                  </label>
                  <input
                    type="text"
                    value={notifTitle}
                    onChange={(e) => setNotifTitle(e.target.value)}
                    required
                    placeholder="Ví dụ: Đã nâng cấp phiên bản v1.2..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Nội dung thông báo chi tiết
                  </label>
                  <textarea
                    rows={4}
                    value={notifContent}
                    onChange={(e) => setNotifContent(e.target.value)}
                    required
                    placeholder="Nhập thông tin gửi đến toàn thể học viên..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Phân loại
                    </label>
                    <select
                      value={notifType}
                      onChange={(e) => setNotifType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                    >
                      <option value="update">Bản cập nhật mới</option>
                      <option value="event">Sự kiện / Lịch thi</option>
                      <option value="info">Thông báo chung</option>
                      <option value="warning">Bảo trì hệ thống</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Cấp độ áp dụng
                    </label>
                    <select
                      value={notifLevel}
                      onChange={(e) => setNotifLevel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-pink-500"
                    >
                      <option value="all">Tất cả (N5 - N1)</option>
                      <option value="N5">Chỉ cấp độ N5</option>
                      <option value="N4">Chỉ cấp độ N4</option>
                      <option value="N3">Chỉ cấp độ N3</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingNotif}
                  className="w-full py-3 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-black text-xs uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-98 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submittingNotif ? 'Đang gửi...' : 'Phát Thông Báo Ngay'}</span>
                </button>
              </form>
            </div>

            {/* Right: Broadcast History */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h3 className="font-black text-sm text-slate-900 uppercase tracking-wider">
                Các Thông Báo Đang Hoạt Động ({notificationsList.length})
              </h3>

              <div className="space-y-3">
                {notificationsList.map((notif) => (
                  <div
                    key={notif.id}
                    className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start justify-between gap-3 group"
                  >
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-xs">{notif.title}</span>
                        <span className="px-1.5 py-0.2 rounded bg-pink-500/20 text-pink-700 text-[10px] font-bold uppercase">
                          {notif.type}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(notif.created_at).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        {notif.content}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteNotification(notif.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                      title="Gỡ thông báo này"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {notificationsList.length === 0 && (
                  <p className="text-xs text-slate-500 italic py-6 text-center">
                    Chưa có thông báo nào được phát trên hệ thống.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            TAB 5: HỖ TRỢ & TRỢ GIÚP KHÁCH HÀNG (FEEDBACKS)
            ══════════════════════════════════════════════════ */}
        {activeTab === 'resources' && <AdminResources token={adminToken} />}
        {activeTab === 'exams' && <AdminExams token={adminToken} />}
        {activeTab === 'billing' && <div className="space-y-5"><AdminPlans token={adminToken} /><AdminBilling token={adminToken} /></div>}
        {activeTab === 'announcement-popups' && <AdminAnnouncements token={adminToken} users={usersList} />}
        {activeTab === 'coupons' && <AdminCoupons token={adminToken} />}

        {activeTab === 'feedbacks' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-black text-sm text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-pink-500" />
                <span>Ý Kiến Phản Hồi & Yêu Cầu Trợ Giúp ({feedbacksList.length})</span>
              </h3>
              <p className="text-xs text-slate-700 mt-1">
                Tiếp nhận từ form hỗ trợ khách hàng. Quản trị viên có thể theo dõi và đánh dấu hoàn tất.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {feedbacksList.map((f) => {
                const isResolved = f.status === 'resolved';

                return (
                  <div
                    key={f.id}
                    className="p-5 rounded-xl bg-white border border-slate-200 space-y-3 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 text-xs">{f.name}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isResolved
                              ? 'bg-emerald-500/20 text-emerald-700 border border-emerald-500/30'
                              : 'bg-amber-500/20 text-amber-700 border border-amber-500/30'
                          }`}
                        >
                          {isResolved ? 'Đã giải quyết' : 'Đang chờ xử lý'}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-700">
                        <span>Email: <strong className="text-slate-700 font-mono">{f.email}</strong></span>
                        {f.phone && <span>SĐT: <strong className="text-slate-700 font-mono">{f.phone}</strong></span>}
                      </div>

                      <div className="p-3 rounded-2xl bg-white border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                        <span className="text-[10px] font-bold text-pink-700 uppercase block mb-1">
                          [{f.category || 'Góp ý chung'}]:
                        </span>
                        {f.message}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{new Date(f.created_at).toLocaleString('vi-VN')}</span>
                      <button
                        type="button"
                        onClick={() => handleResolveFeedback(f.id, f.status)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                          isResolved
                            ? 'bg-slate-100 text-slate-700 hover:text-slate-900'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-slate-900'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isResolved ? 'Mở lại yêu cầu' : 'Đánh dấu đã giải quyết'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
              {feedbacksList.length === 0 && (
                <div className="col-span-2 py-12 text-center text-xs text-slate-500 italic bg-white border border-slate-200 rounded-xl">
                  Chưa có yêu cầu trợ giúp nào từ học viên.
                </div>
              )}
            </div>
          </div>
        )}
        </main>
      </div>
    </div>
  );
}
