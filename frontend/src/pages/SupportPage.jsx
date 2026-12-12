import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { supportService } from '../services/api';
import { sounds } from '../services/sounds';
import {
  HelpCircle,
  Send,
  CheckCircle2,
  ChevronDown,
  Heart,
  AlertCircle,
  Search,
  MessageSquare
} from 'lucide-react';

// Trang Trợ giúp thiết kế mới hoàn toàn: tối giản sáng cao cấp, chia 3 tab gọn đẹp, bảo toàn 100% nghiệp vụ FAQ, Gửi phản hồi và Ủng hộ
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

export default function SupportPage() {
  const { user, setActiveTab: navigate } = useApp();

  const [activeTab, setActiveTab] = useState('faq'); // 'faq' | 'feedback' | 'donate'
  const [openFaq, setOpenFaq] = useState(0);
  const [faqSearch, setFaqSearch] = useState('');
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const [feedbackSuccessMsg, setFeedbackSuccessMsg] = useState('');

  const [feedback, setFeedback] = useState({
    name: user?.username || '',
    email: user?.email || '',
    phone: '',
    category: 'bug',
    message: ''
  });

  const faqs = [
    {
      id: 1,
      q: 'Hệ thống có hoạt động khi mạng yếu hoặc ngoại tuyến không?',
      a: 'Có. Dữ liệu bài học, từ vựng và thẻ Flashcard được lưu bộ nhớ đệm trên thiết bị giúp bạn học ổn định ngay cả khi đường truyền chập chờn.'
    },
    {
      id: 2,
      q: 'Làm sao cài ứng dụng ra màn hình chính điện thoại?',
      a: 'Trên iPhone (Safari): chạm nút Chia sẻ rồi chọn Thêm vào Màn hình chính. Trên Android (Chrome): mở menu 3 chấm góc trên phải rồi chọn Cài đặt ứng dụng.'
    },
    {
      id: 3,
      q: 'Tiến độ học và chuỗi ngày học có bị mất khi đổi thiết bị không?',
      a: 'Khi đăng nhập tài khoản học viên, toàn bộ từ đã thuộc, lịch sử luyện tập và chuỗi ngày học được đồng bộ trực tiếp lên máy chủ.'
    },
    {
      id: 4,
      q: 'Cách đổi cấp độ học giữa N5, N4, N3, N2, N1?',
      a: 'Bấm vào nút cấp độ ngay trên thanh đầu trang để chuyển đổi tức thì giữa 5 cấp độ JLPT. Toàn bộ bài học, Kanji, luyện nghe và đề thi sẽ cập nhật theo.'
    },
    {
      id: 5,
      q: 'Quên mật khẩu tài khoản thì khôi phục bằng cách nào?',
      a: 'Mở khung đăng nhập, chọn Quên mật khẩu và nhập email đã đăng ký. Mã xác thực 6 số sẽ được gửi về email để đặt lại mật khẩu mới.'
    },
    {
      id: 6,
      q: 'Khoản ủng hộ dự án được dùng vào việc gì?',
      a: 'Toàn bộ đóng góp được dùng để duy trì máy chủ, tên miền và chi phí vận hành AI Sensei miễn phí cho cộng đồng học tiếng Nhật.'
    }
  ];

  const filteredFaqs = faqs.filter(function (item) {
    const q = faqSearch.toLowerCase().trim();
    if (!q) return true;
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    if (feedbackLoading) return;
    if (!feedback.message.trim()) {
      setFeedbackError('Vui lòng nhập nội dung phản hồi của bạn.');
      return;
    }

    setFeedbackError('');
    setFeedbackSent(false);
    setFeedbackSuccessMsg('');
    setFeedbackLoading(true);
    sounds.playFlip();

    try {
      const res = await supportService.sendFeedback({
        name: feedback.name,
        email: feedback.email,
        phone: feedback.phone,
        category: feedback.category,
        message: feedback.message
      });

      if (res.data?.success) {
        sounds.playLevelUp();
        setFeedbackSent(true);
        setFeedbackSuccessMsg(res.data.message || 'Phản hồi đã được gửi tới quản trị viên.');
        setFeedback({
          name: user?.username || '',
          email: user?.email || '',
          phone: '',
          category: 'bug',
          message: ''
        });
      } else {
        setFeedbackError(res.data?.message || 'Không thể gửi phản hồi, vui lòng thử lại.');
      }
    } catch (err) {
      setFeedbackError(err.response?.data?.message || 'Lỗi kết nối máy chủ khi gửi phản hồi.');
    } finally {
      setFeedbackLoading(false);
    }
  }

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-20 page-reveal">
      {/* Header đồng bộ mẫu Ảnh 3 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
            Trung tâm trợ giúp
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            Giải đáp nhanh, góp ý tính năng và thông tin liên hệ trực tiếp
          </p>
        </div>

      </div>

      {/* Thanh chuyển 3 mục gọn gàng */}
      <div className="ui-toolbar">
        <div className="ui-seg-group no-scrollbar">
          <button
            type="button"
            onClick={function () { sounds.playFlip(); setActiveTab('faq'); }}
            className={activeTab === 'faq' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
          >
            <HelpCircle size={14} />
            <span>Câu hỏi thường gặp</span>
          </button>
          <button
            type="button"
            onClick={function () { sounds.playFlip(); setActiveTab('feedback'); }}
            className={activeTab === 'feedback' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
          >
            <MessageSquare size={14} />
            <span>Gửi phản hồi</span>
          </button>
          <button
            type="button"
            onClick={function () { sounds.playFlip(); setActiveTab('donate'); }}
            className={activeTab === 'donate' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
          >
            <Heart size={14} />
            <span>Ủng hộ dự án</span>
          </button>
        </div>

        {activeTab === 'faq' && (
          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm câu hỏi..."
              value={faqSearch}
              onChange={function (e) { setFaqSearch(e.target.value); }}
              className="w-full min-h-[34px] pl-8 pr-3 rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
            />
          </div>
        )}
      </div>

      {/* TAB 1: CÂU HỎI THƯỜNG GẶP */}
      {activeTab === 'faq' && (
        <div className="ui-card divide-y divide-slate-100 overflow-hidden">
          {filteredFaqs.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              Không tìm thấy câu hỏi phù hợp với từ khóa "{faqSearch}".
            </div>
          ) : (
            filteredFaqs.map(function (item, idx) {
              const isOpen = openFaq === idx;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={function () { sounds.playFlip(); setOpenFaq(isOpen ? null : idx); }}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-bold text-slate-900 leading-snug">{item.q}</span>
                    <ChevronDown
                      size={16}
                      className={'text-slate-400 shrink-0 transition-transform duration-200 ' + (isOpen ? 'rotate-180 text-pink-600' : '')}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: GỬI PHẢN HỒI & BÁO LỖI */}
      {activeTab === 'feedback' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 ui-card p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 mb-0">Gửi góp ý hoặc báo lỗi</h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-0">
                Thông tin được chuyển trực tiếp tới đội ngũ phát triển HYPER Japanese.
              </p>
            </div>

            {feedbackSent && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>{feedbackSuccessMsg}</span>
              </div>
            )}

            {feedbackError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{feedbackError}</span>
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Họ tên</label>
                  <input
                    type="text"
                    placeholder="Tên của bạn"
                    value={feedback.name}
                    maxLength={100}
                    onChange={function (e) { setFeedback(Object.assign({}, feedback, { name: e.target.value })); }}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="email@domain.com"
                    value={feedback.email}
                    maxLength={150}
                    onChange={function (e) { setFeedback(Object.assign({}, feedback, { email: e.target.value })); }}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Số điện thoại (tùy chọn)</label>
                  <input
                    type="tel"
                    placeholder="09xx xxx xxx"
                    value={feedback.phone}
                    maxLength={50}
                    onChange={function (e) { setFeedback(Object.assign({}, feedback, { phone: e.target.value })); }}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phân loại</label>
                  <select
                    value={feedback.category}
                    onChange={function (e) { setFeedback(Object.assign({}, feedback, { category: e.target.value })); }}
                    className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="bug">Báo lỗi kỹ thuật</option>
                    <option value="content">Góp ý nội dung bài học</option>
                    <option value="feature">Đề xuất tính năng mới</option>
                    <option value="other">Khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nội dung chi tiết</label>
                <textarea
                  rows={4}
                  placeholder="Mô tả vấn đề hoặc ý tưởng bạn muốn chia sẻ..."
                  value={feedback.message}
                  maxLength={5000}
                  required
                  onChange={function (e) { setFeedback(Object.assign({}, feedback, { message: e.target.value })); }}
                  className="w-full p-3 rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white text-xs focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <button
                type="submit"
                disabled={feedbackLoading}
                className="min-h-[42px] px-5 bg-pink-600 hover:bg-pink-700 border-b-2 border-pink-800 text-white text-xs font-bold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <Send size={14} />
                <span>{feedbackLoading ? 'Đang gửi...' : 'Gửi phản hồi'}</span>
              </button>
            </form>
          </div>

          <aside className="lg:col-span-4 ui-card p-5 space-y-2 h-fit">
            <h3 className="text-sm font-extrabold text-slate-900 mb-0">Hỗ trợ qua biểu mẫu</h3>
            <p className="text-xs leading-relaxed text-slate-600 mb-0">
              Mô tả mục đang sử dụng và các bước xảy ra lỗi để đội hỗ trợ có thể kiểm tra.
            </p>
          </aside>
        </div>
      )}

      {/* TAB 3: ỦNG HỘ DUY TRÌ HỆ THỐNG */}
      {activeTab === 'donate' && (
        <section className="ui-card p-5 sm:p-7 space-y-4">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-0">Đồng hành cùng HYPER Japanese</h2>
          <p className="text-xs leading-relaxed text-slate-600 mb-0">
            Xem các gói học và quyền lợi để chọn cách đồng hành phù hợp.
          </p>
          <button type="button" onClick={() => navigate('pricing')} className="study-action study-action-primary">Xem gói học</button>
        </section>
      )}
    </div>
  );
}
