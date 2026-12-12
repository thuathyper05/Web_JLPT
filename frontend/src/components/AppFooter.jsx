import React from 'react';
import { BookOpen, GraduationCap, Headphones, Mail, MapPin, Phone, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

const studyLinks = [
  ['home', 'Trang chủ'], ['lessons', 'Bài học JLPT'],
  ['mock_exam', 'Thi thử JLPT'], ['resources', 'Tài liệu học tập'],
  ['pricing', 'Các gói học']
];

const policies = [
  ['/policies/terms.html', 'Điều khoản sử dụng'],
  ['/policies/privacy.html', 'Chính sách quyền riêng tư'],
  ['/policies/payment.html', 'Thanh toán và hoàn tiền'],
  ['/policies/data-deletion.html', 'Yêu cầu xóa dữ liệu'],
  ['/policies/complaints.html', 'Giải quyết khiếu nại']
];

export default function AppFooter() {
  const { setActiveTab } = useApp();

  function navigate(tab) {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <footer className="learner-footer border-t border-rose-100 bg-white px-4 text-slate-600 sm:px-7">
      <div className="mx-auto grid max-w-6xl gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_1fr_1.1fr] lg:gap-9 lg:py-14">
        <div className="min-w-0">
          <button type="button" onClick={() => navigate('home')} aria-label="HYPER JP - về trang chủ" className="inline-flex items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-600">
            <img src="/hyper_logo.png" alt="HYPER JP" className="h-16 max-w-[220px] object-contain object-left sm:h-20" loading="lazy" />
          </button>
          <p className="mt-3 max-w-xs text-sm leading-6">Học tiếng Nhật và luyện thi JLPT từ N5 đến N1 cùng bài học, đề thi và trợ lý AI.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"><BookOpen size={14} /> Học mỗi ngày</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700"><GraduationCap size={14} /> N5–N1</span>
          </div>
        </div>
        <nav aria-label="Khám phá">
          <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900"><Sparkles size={17} className="text-rose-600" /> Khám phá</h2>
          <ul className="space-y-1">
            {studyLinks.map(([tab, label]) => <li key={tab}><button type="button" onClick={() => navigate(tab)} className="py-1 text-left text-sm hover:text-rose-700 hover:underline">{label}</button></li>)}
          </ul>
        </nav>
        <nav aria-label="Chính sách và điều khoản">
          <h2 className="mb-3 font-bold text-slate-900">Chính sách và điều khoản</h2>
          <ul className="space-y-1">
            {policies.map(([url, label]) => <li key={url}><a href={url} className="inline-block py-1 text-sm hover:text-rose-700 hover:underline">{label}</a></li>)}
          </ul>
        </nav>
        <div>
          <h2 className="mb-3 font-bold text-slate-900">Liên hệ và hỗ trợ</h2>
          <p className="mb-3 text-xs leading-5 text-amber-700">Thông tin minh họa để kiểm tra giao diện; sẽ bổ sung thông tin chính thức sau.</p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2"><MapPin size={16} className="mt-0.5 shrink-0 text-rose-600" /> Địa chỉ: Đang cập nhật</li>
            <li className="flex items-start gap-2"><Phone size={16} className="mt-0.5 shrink-0 text-rose-600" /> Hotline: Đang cập nhật</li>
            <li><a href="mailto:thuathyper05@gmail.com" className="inline-flex items-start gap-2 break-all hover:text-rose-700 hover:underline"><Mail size={16} className="mt-0.5 shrink-0 text-rose-600" /> thuathyper05@gmail.com</a></li>
          </ul>
          <button type="button" onClick={() => navigate('support')} className="mt-5 inline-flex items-center gap-2 rounded-full border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-800 transition-colors hover:bg-rose-50"><Headphones size={16} /> Trung tâm trợ giúp</button>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-col gap-1 border-t border-slate-100 py-5 text-center text-xs text-slate-500 sm:flex-row sm:justify-between sm:text-left">
        <span>© {new Date().getFullYear()} HYPER JP. Bảo lưu mọi quyền.</span>
        <span>Đồng hành cùng hành trình học tiếng Nhật của bạn.</span>
      </div>
    </footer>
  );
}
