import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { sounds } from '../services/sounds';
import {
  PLANS,
  getQuotaStatus,
  getOrderHistory,
  getActiveCoupons,
  formatVnd,
  subscribePlanChanges
} from '../services/subscription';
import { billingService } from '../services/api';
import {
  Check,
  Crown,
  Tag,
  ShieldCheck,
  QrCode,
  Copy,
  CheckCircle2,
  X,
  Sparkles,
  BookOpen,
  MessageSquare,
  Clock,
  Lock,
  RefreshCw,
  LogIn
} from 'lucide-react';

// TRANG NÂNG CẤP GÓI HYPER — CHUẨN CHATGPT PRICING, CHỈ THANH TOÁN VIETQR TPBANK (SEPAY), BẮT BUỘC ĐĂNG NHẬP & XÁC THỰC SERVER
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

function formatDateVN(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleDateString('vi-VN');
  } catch (e) {
    return '';
  }
}

function formatCountdown(sec) {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

const PLAN_COMPARISON = [
  ['Trợ lý AI Chat', plan => plan.aiChatWeekly + ' lượt / tuần'],
  ['AI phân tích', plan => plan.aiAnalysisWeekly + ' lượt / tuần'],
  ['Đề thi JLPT', plan => plan.jlptLimit === 999 ? 'Toàn bộ' : plan.jlptLimit + ' đề / cấp'],
  ['Trải nghiệm sớm', plan => plan.earlyAccess ? 'Có' : 'Chưa hỗ trợ']
];

export default function PricingPage() {
  const { user, setActiveTab, openAuth } = useApp();
  const [billingTab, setBillingTab] = useState('monthly'); // 'monthly' | 'longterm'
  const [quota, setQuota] = useState(getQuotaStatus);
  const [orders, setOrders] = useState(getOrderHistory);
  const [activeCoupons, setActiveCoupons] = useState(getActiveCoupons);

  // Trạng thái Modal thanh toán VietQR
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  const [orderData, setOrderData] = useState(null);
  const [bankInfo, setBankInfo] = useState({ bankCode: '', accountNumber: '', accountName: '' });
  const [qrUrl, setQrUrl] = useState('');
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSecondsLeft, setOrderSecondsLeft] = useState(900);

  const [checkingTx, setCheckingTx] = useState(false);
  const [txNotice, setTxNotice] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [paySuccess, setPaySuccess] = useState(false);

  // Luôn đồng bộ trạng thái gói & lịch sử chuẩn từ server
  useEffect(function () {
    billingService.getStatus().catch(function () {});
    return subscribePlanChanges(function () {
      setQuota(getQuotaStatus());
      setOrders(getOrderHistory());
      setActiveCoupons(getActiveCoupons());
    });
  }, [user]);

  const annualSavings = Math.max(0, Math.round((1 - PLANS.yearly.price / (PLANS.pro_59k.price * 12)) * 100));
  const visiblePlans = billingTab === 'monthly'
    ? [PLANS.free, PLANS.plus_29k, PLANS.pro_59k]
    : [PLANS.pro_59k, PLANS.yearly, PLANS.lifetime];

  async function createServerOrder(plan, couponCode) {
    setOrderLoading(true);
    setOrderError('');
    setTxNotice('');
    try {
      const res = await billingService.createOrder({
        planId: plan.id,
        coupon: couponCode || ''
      });
      if (res && res.data && res.data.success && res.data.order) {
        const od = res.data.order;
        setOrderData(od);
        if (res.data.bank) setBankInfo(res.data.bank);
        setQrUrl(res.data.qrUrl || '');
        const diffSec = od.expiresAt
          ? Math.max(0, Math.floor((new Date(od.expiresAt).getTime() - Date.now()) / 1000))
          : 900;
        setOrderSecondsLeft(diffSec);
        return true;
      } else {
        throw new Error((res && res.data && res.data.message) || 'Không thể khởi tạo đơn thanh toán.');
      }
    } catch (err) {
      const serverMsg = err && err.response && err.response.data && err.response.data.message;
      if (err && err.response && err.response.status === 401) {
        setCheckoutPlan(null);
        if (openAuth) openAuth('login');
        return;
      }
      setOrderError(serverMsg || 'Không thể kết nối máy chủ thanh toán. Vui lòng thử lại.');
    } finally {
      setOrderLoading(false);
    }
    return false;
  }

  function openCheckout(plan) {
    if (plan.id === 'free' || plan.id === quota.plan.id) return;
    if (!user) {
      sounds.playFlip();
      if (openAuth) openAuth('login');
      return;
    }
    sounds.playFlip();
    setCheckoutPlan(plan);
    setCouponInput('');
    setAppliedCoupon(null);
    setCouponMsg('');
    setOrderData(null);
    setQrUrl('');
    setOrderError('');
    setTxNotice('');
    setPaySuccess(false);
    createServerOrder(plan, '');
  }

  async function handleApplyCoupon() {
    if (!checkoutPlan || couponLoading || orderLoading) return;
    const clean = String(couponInput || '').trim().toUpperCase();
    if (!clean) {
      setCouponMsg('Vui lòng nhập mã giảm giá.');
      return;
    }
    setCouponLoading(true);
    setCouponMsg('');
    try {
      const res = await billingService.validateCoupon(clean, checkoutPlan?.id);
      if (res && res.data && res.data.success && res.data.coupon) {
        if (!await createServerOrder(checkoutPlan, res.data.coupon.code)) return;
        sounds.playCorrect();
        setAppliedCoupon(res.data.coupon);
        setCouponMsg('Áp dụng thành công mã ' + res.data.coupon.code + ' (-' + res.data.coupon.percent + '%), HSD: ' + formatDateVN(res.data.coupon.expiresAt));
      }
    } catch (err) {
      sounds.playWrong();
      setAppliedCoupon(null);
      const msg = (err && err.response && err.response.data && err.response.data.message) || 'Mã giảm giá không hợp lệ hoặc đã hết hạn.';
      setCouponMsg(msg);
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleRemoveCoupon() {
    if (!checkoutPlan || couponLoading || orderLoading || !await createServerOrder(checkoutPlan, '')) return;
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponMsg('');
  }

  function copyText(key, text) {
    try {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(function () { setCopiedKey(''); }, 1800);
    } catch (e) {}
  }

  // Đếm ngược 15 phút hiệu lực đơn QR
  useEffect(function () {
    if (!checkoutPlan || paySuccess || !orderData || orderSecondsLeft <= 0) return;
    const iv = setInterval(function () {
      setOrderSecondsLeft(function (prev) { return Math.max(0, prev - 1); });
    }, 1000);
    return function () { clearInterval(iv); };
  }, [checkoutPlan, paySuccess, orderData, orderSecondsLeft > 0]);

  // Tự động kiểm tra xác nhận SePay mỗi 3 giây (chỉ server xác nhận qua Webhook mới kích hoạt gói)
  useEffect(function () {
    if (!checkoutPlan || paySuccess || !orderData || !orderData.orderCode || orderSecondsLeft <= 0) return;
    const timer = setInterval(async function () {
      try {
        const res = await billingService.checkOrder(orderData.orderCode);
        if (res && res.data && res.data.paid) {
          clearInterval(timer);
          sounds.playLevelUp();
          await billingService.getStatus();
          setPaySuccess(true);
        }
      } catch (e) {}
    }, 3000);
    return function () { clearInterval(timer); };
  }, [checkoutPlan, paySuccess, orderData, orderSecondsLeft > 0]);

  async function handleManualCheck() {
    if (!orderData || !orderData.orderCode) return;
    setCheckingTx(true);
    setTxNotice('');
    try {
      const res = await billingService.checkOrder(orderData.orderCode);
      if (res && res.data && res.data.paid) {
        sounds.playLevelUp();
        await billingService.getStatus();
        setPaySuccess(true);
      } else if (res && res.data && res.data.expired) {
        setOrderSecondsLeft(0);
        setTxNotice('Đơn thanh toán đã hết hạn 15 phút. Vui lòng bấm tạo mã QR mới.');
      } else {
        setTxNotice('Chưa ghi nhận chuyển khoản cho mã ' + orderData.orderCode + '. Nếu bạn vừa chuyển xong, hệ thống SePay sẽ tự động xác nhận sau 5 đến 15 giây.');
      }
    } catch (e) {
      setTxNotice('Không thể kiểm tra giao dịch lúc này. Vui lòng thử lại sau vài giây.');
    } finally {
      setCheckingTx(false);
    }
  }

  const basePrice = orderData ? orderData.basePrice : (checkoutPlan ? checkoutPlan.price : 0);
  const discountAmount = orderData ? orderData.discountAmount : 0;
  const finalPrice = orderData ? orderData.amount : basePrice;

  return (
    <div className="max-w-5xl mx-auto space-y-7 pb-20 page-reveal">
      <div className="text-center space-y-3 pt-2">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-0">
          Nâng cấp gói học HYPER JLPT
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto mb-0">
          Thanh toán tự động qua VietQR TPBank. Kích hoạt gói ngay lập tức sau khi chuyển khoản thành công.
        </p>

        {/* Chuyển đổi chu kỳ */}
        <div className="inline-flex items-center p-1 bg-stone-100 border border-stone-200 rounded-xl mt-2">
          <button
            type="button"
            aria-pressed={billingTab === 'monthly'}
            onClick={function () { sounds.playFlip(); setBillingTab('monthly'); }}
            className={
              'min-h-10 px-4 text-xs font-bold transition-colors cursor-pointer ' +
              (billingTab === 'monthly' ? 'bg-white text-rose-700 ring-1 ring-inset ring-primary/25' : 'text-slate-600 hover:text-slate-900')
            }
          >
            Theo tháng
          </button>
          <button
            type="button"
            aria-pressed={billingTab === 'longterm'}
            onClick={function () { sounds.playFlip(); setBillingTab('longterm'); }}
            className={
              'min-h-10 px-4 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ' +
              (billingTab === 'longterm' ? 'bg-white text-rose-700 ring-1 ring-inset ring-primary/25' : 'text-slate-600 hover:text-slate-900')
            }
          >
            <span>Gói năm & Vĩnh viễn</span>
            {annualSavings > 0 && <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black">-{annualSavings}%</span>}
          </button>
        </div>
      </div>

      {/* Nhắc đăng nhập rõ ràng nếu chưa đăng nhập tài khoản */}
      {!user && (
        <div className="rounded-2xl bg-amber-50/90 border border-amber-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-950 font-bold">
            <Lock size={16} className="text-amber-700 shrink-0" />
            <span>Bạn cần đăng nhập tài khoản HYPER trước khi mua gói nâng cấp để quyền lợi được bảo vệ và đồng bộ an toàn.</span>
          </div>
          <button
            type="button"
            onClick={function () { if (openAuth) openAuth('login'); }}
            className="min-h-[36px] px-4 rounded-xl ui-button-primary text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <LogIn size={14} />
            <span>Đăng nhập ngay</span>
          </button>
        </div>
      )}

      {/* Thanh tóm tắt gói & hạn mức AI tuần hiện tại (đồng bộ từ server) */}
      <div className="rounded-2xl bg-slate-50 border border-stone-300 px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-rose-700 text-white flex items-center justify-center shrink-0">
            <Crown size={15} />
          </span>
          <div>
            <div className="font-extrabold text-slate-900">
              Gói hiện tại: {quota.plan.name}
              {quota.expiresAt && (
                <span className="ml-2 text-[11px] font-semibold text-stone-500">
                  (Hạn đến {formatDateVN(quota.expiresAt)})
                </span>
              )}
            </div>
            <div className="text-[11px] text-stone-500">
              Chu kỳ tuần {quota.week} | Đề JLPT mở khóa: {quota.jlptLimit >= 999 ? 'Toàn bộ' : quota.jlptLimit + ' đề/cấp'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-bold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <MessageSquare size={14} className="text-slate-900" />
            AI Chat: <strong className="text-slate-900">{quota.synced ? `${quota.chatRemaining}/${quota.chatLimit}` : '—'}</strong> lượt
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles size={14} className="text-rose-700" />
            AI Phân tích: <strong className="text-rose-700">{quota.synced ? `${quota.analysisRemaining}/${quota.analysisLimit}` : '—'}</strong> lượt
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={14} className="text-rose-700" />
            JLPT: <strong className="text-rose-700">{quota.jlptLimit >= 999 ? 'Full đề' : quota.jlptLimit + ' đề'}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        {visiblePlans.map(function (plan) {
          const isCurrent = quota.plan.id === plan.id;
          const isHighlighted = plan.id === 'pro_59k' || plan.id === 'yearly';

          return (
            <div
              key={plan.id}
              className={
                'rounded-2xl p-6 flex flex-col justify-between transition-all bg-white ' +
                (isHighlighted
                  ? 'border-2 border-primary/60 relative'
                  : 'border border-stone-200 shadow-2xs hover:border-stone-300')
              }
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-black text-slate-900 mb-0">{plan.name}</h2>
                    <p className="text-xs text-slate-500 mt-1 mb-0 leading-relaxed">{plan.tagline}</p>
                  </div>
                  {plan.badge && (
                    <span className="px-2.5 py-1 rounded-full bg-rose-700 text-white text-[10px] font-extrabold shrink-0">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="space-y-0.5">
                  {plan.originalPrice && (
                    <div className="text-xs font-bold text-stone-400 line-through">
                      {formatVnd(plan.originalPrice)}
                    </div>
                  )}
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                      {plan.price === 0 ? '0đ' : formatVnd(plan.price)}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{plan.periodLabel}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || plan.id === 'free'}
                  onClick={function () { openCheckout(plan); }}
                  className={
                    'w-full min-h-[42px] rounded-xl text-xs sm:text-sm font-extrabold transition-colors ' +
                    (isCurrent
                      ? 'bg-stone-100 text-stone-500 border border-stone-200 cursor-default'
                      : plan.id === 'free'
                      ? 'bg-stone-50 text-stone-400 border border-stone-200 cursor-default'
                      : isHighlighted
                      ? 'ui-button-primary text-white cursor-pointer'
                      : 'ui-button-secondary cursor-pointer')
                  }
                >
                  {isCurrent
                    ? 'Gói hiện tại của bạn'
                    : plan.id === 'free'
                    ? 'Mặc định miễn phí'
                    : !user
                    ? 'Đăng nhập để nâng cấp'
                    : 'Nâng cấp ' + plan.name}
                </button>

                <ul className="space-y-2.5 pt-2 border-t border-stone-100 text-xs text-slate-700">
                  {plan.features.map(function (feat, idx) {
                    return (
                      <li key={idx} className="flex items-start gap-2.5 leading-snug">
                        <Check size={15} className="text-emerald-600 shrink-0 mt-0.5" strokeWidth={2.6} />
                        <span>{feat}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bảng so sánh quyền lợi */}
      <div className="rounded-2xl bg-white border border-stone-200 overflow-hidden shadow-2xs">
        <div className="px-5 py-4 bg-slate-50 border-b border-stone-200">
          <h3 className="text-sm font-extrabold text-slate-900 mb-0">
            So sánh chi tiết quyền lợi các gói
          </h3>
        </div>
        <div className="space-y-2 p-3 lg:hidden">
          {PLAN_COMPARISON.map(([label, value]) => (
            <section key={label} className="min-w-0 rounded-xl border border-stone-200">
              <h4 className="rounded-t-xl bg-stone-50 px-3 py-2 text-xs font-bold text-slate-900">{label}</h4>
              <dl className="divide-y divide-stone-100 px-3">
                {Object.values(PLANS).map(plan => (
                  <div key={plan.id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-2 py-1.5 text-xs">
                    <dt className="break-words font-semibold text-slate-700">{plan.name}</dt>
                    <dd className="break-words text-right text-slate-600">{value(plan)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <div className="hidden min-w-0 lg:block">
          <table className="w-full table-fixed border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50/60 text-stone-600">
                <th scope="col" className="px-2 py-3 font-extrabold">Quyền lợi</th>
                {Object.values(PLANS).map(plan => <th scope="col" key={plan.id} className="break-words px-2 py-3 text-center">{plan.name}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-slate-700">
              {PLAN_COMPARISON.map(([label, value]) => <tr key={label}>
                <th scope="row" className="break-words px-2 py-3 text-left font-bold">{label}</th>
                {Object.values(PLANS).map(plan => <td key={plan.id} className="break-words px-2 py-3 text-center">{value(plan)}</td>)}
              </tr>)}
            </tbody>
          </table>
        </div>
      </div>

      {/* Lịch sử giao dịch đã thanh toán */}
      {orders.length > 0 && (
        <div className="rounded-2xl bg-white border border-stone-200 overflow-hidden shadow-2xs">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-stone-200 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 mb-0">Lịch sử thanh toán đã xác nhận</h3>
            <span className="text-[11px] font-bold text-stone-500">{orders.length} giao dịch</span>
          </div>
          <div className="divide-y divide-stone-100 text-xs">
            {orders.slice(0, 5).map(function (od) {
              return (
                <div key={od.orderCode + '_' + od.createdAt} className="px-5 py-3 flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <span className="font-extrabold text-slate-900">Gói {od.planName || od.planId}</span>
                    <span className="text-stone-400 mx-2">|</span>
                    <span className="font-mono font-bold text-stone-600">{od.orderCode}</span>
                    {od.coupon && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                        Mã {od.coupon}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-black text-slate-900">{formatVnd(od.amount)}</span>
                    <span className="text-[11px] text-stone-400">{formatDateVN(od.paidAt || od.createdAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Danh sách mã giảm giá đang hiệu lực kèm ngày hết hạn rõ ràng */}
      {activeCoupons.length > 0 && (
        <div className="rounded-xl bg-slate-50 border border-stone-200 px-5 py-3.5 space-y-2 text-xs text-stone-600">
          <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
            <Tag size={14} className="text-rose-700" />
            <span>Mã giảm giá đang còn hạn sử dụng</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeCoupons.map(function (c) {
              return (
                <span key={c.code} className="px-2.5 py-1 rounded-lg bg-white border border-stone-300 text-[11px] font-bold text-slate-900">
                  <strong className="font-mono">{c.code}</strong> (-{c.percent}%) | HSD: {formatDateVN(c.expiresAt)}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL THANH TOÁN DUY NHẤT BẰNG VIETQR TPBANK (SEPAY) */}
      {checkoutPlan && (
        <div className="learner-dialog-backdrop fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl border border-stone-300 shadow-2xl w-full max-w-lg flex flex-col max-h-full overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="px-5 py-4 bg-slate-50 border-b border-stone-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-black text-slate-900 mb-0">
                  Thanh toán VietQR — Gói {checkoutPlan.name}
                </h3>
                <p className="text-[11px] text-stone-500 mb-0 truncate">
                  Tài khoản: {(user && (user.email || user.name)) || ''}
                </p>
              </div>
              <button
                type="button"
                onClick={function () { setCheckoutPlan(null); }}
                className="p-1.5 rounded-lg hover:bg-stone-200/70 text-stone-500 cursor-pointer shrink-0"
                aria-label="Đóng cửa sổ thanh toán"
              >
                <X size={18} />
              </button>
            </div>

            {paySuccess ? (
              <div className="p-7 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 size={30} />
                </div>
                <div className="space-y-1">
                  <h4 className="text-lg font-black text-slate-900 mb-0">Thanh toán thành công & Đã kích hoạt gói {checkoutPlan.name}</h4>
                  <p className="text-xs text-slate-600 mb-0">
                    Hệ thống đã xác nhận chuyển khoản TPBank cho mã đơn {orderData && orderData.orderCode}. Quyền lợi AI ({checkoutPlan.aiChatWeekly} Chat + {checkoutPlan.aiAnalysisWeekly} Phân tích/tuần) và đề JLPT đã mở khóa.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={function () { setCheckoutPlan(null); setActiveTab('mock_exam'); }}
                    className="min-h-[40px] px-5 rounded-xl ui-button-primary text-white text-xs font-extrabold cursor-pointer"
                  >
                    Vào thi thử JLPT ngay
                  </button>
                  <button
                    type="button"
                    onClick={function () { setCheckoutPlan(null); }}
                    className="min-h-[40px] px-4 rounded-xl bg-white border border-stone-300 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            ) : (
              <div className="min-h-0 p-3 sm:p-5 space-y-4 overflow-y-auto overscroll-contain">
                {/* Ô nhập & xác thực mã giảm giá phía server */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-slate-800 block">Mã giảm giá (nếu có)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      disabled={Boolean(appliedCoupon) || couponLoading}
                      onChange={function (e) { setCouponInput(e.target.value.toUpperCase()); }}
                      placeholder="Nhập mã (VD: HYPER10, JLPT20, SINHVIEN30)"
                      className="flex-1 px-3 py-2 rounded-xl border border-stone-300 text-xs font-mono font-bold text-slate-900 uppercase outline-none focus:border-rose-300 disabled:bg-stone-50"
                    />
                    {appliedCoupon ? (
                      <button
                        type="button"
                        disabled={orderLoading || couponLoading}
                        onClick={handleRemoveCoupon}
                        className="min-h-[36px] px-3.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        Bỏ mã
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={couponLoading || orderLoading}
                        onClick={handleApplyCoupon}
                        className="min-h-[36px] px-4 rounded-xl ui-button-primary disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        {couponLoading ? 'Đang kiểm...' : 'Áp mã'}
                      </button>
                    )}
                  </div>
                  {couponMsg && (
                    <div className={'text-[11px] font-bold ' + (appliedCoupon ? 'text-emerald-700' : 'text-rose-700')}>
                      {couponMsg}
                    </div>
                  )}
                </div>

                {orderError ? (
                  <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 space-y-2 text-center">
                    <div>{orderError}</div>
                    <button
                      type="button"
                      onClick={function () { createServerOrder(checkoutPlan, appliedCoupon ? appliedCoupon.code : ''); }}
                      className="px-4 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      Tạo lại mã QR
                    </button>
                  </div>
                ) : (
                  /* Khung thanh toán VietQR TPBank duy nhất — gọn đẹp & rõ ràng */
                  <div className="rounded-2xl bg-slate-50 border border-stone-300 p-4 space-y-3.5">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                        <QrCode size={15} />
                        <span>Chuyển khoản nhanh VietQR ({bankInfo.bankCode})</span>
                      </span>
                      <span className={'inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-[11px] font-extrabold ' + (orderSecondsLeft <= 120 ? 'bg-rose-100 text-rose-700' : 'bg-white border border-stone-300 text-slate-900')}>
                        <Clock size={11} />
                        <span>{orderSecondsLeft > 0 ? formatCountdown(orderSecondsLeft) : 'Hết hạn'}</span>
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-44 h-44 rounded-xl border border-stone-300 bg-white p-2 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                        {orderLoading ? (
                          <span className="text-[11px] font-bold text-stone-400">Đang tạo mã QR...</span>
                        ) : orderSecondsLeft <= 0 ? (
                          <button
                            type="button"
                            onClick={function () { createServerOrder(checkoutPlan, appliedCoupon ? appliedCoupon.code : ''); }}
                            className="px-3 py-2 rounded-lg bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw size={12} /> Tạo QR mới
                          </button>
                        ) : qrUrl ? (
                          <img
                            key={qrUrl}
                            src={qrUrl}
                            alt={'Mã VietQR ' + bankInfo.bankCode + ' - ' + (orderData ? orderData.orderCode : '')}
                            className="w-full h-full object-contain"
                          />
                        ) : null}
                      </div>

                      <div className="space-y-1.5 text-xs flex-1 w-full">
                        <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-stone-200">
                          <span className="text-stone-500">Ngân hàng</span>
                          <span className="font-extrabold text-slate-900">{bankInfo.bankCode}</span>
                        </div>
                        <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-stone-200">
                          <span className="text-stone-500">Số tài khoản</span>
                          <button
                            type="button"
                            onClick={function () { copyText('acc', bankInfo.accountNumber); }}
                            className="font-mono font-black text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>{bankInfo.accountNumber}</span>
                            <Copy size={12} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-stone-200">
                          <span className="text-stone-500">Chủ tài khoản</span>
                          <span className="font-extrabold text-slate-900">{bankInfo.accountName}</span>
                        </div>
                        <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-stone-200">
                          <span className="text-stone-500">Nội dung CK</span>
                          <button
                            type="button"
                            onClick={function () { if (orderData) copyText('order', orderData.orderCode); }}
                            className="font-mono font-black text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>{orderData ? orderData.orderCode : '...'}</span>
                            <Copy size={12} />
                          </button>
                        </div>
                        <div className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-stone-200">
                          <span className="text-stone-500">Số tiền</span>
                          <span className="font-mono font-black text-rose-700">{formatVnd(finalPrice)}</span>
                        </div>
                        {copiedKey && (
                          <div className="text-[11px] font-bold text-rose-700">
                            {copiedKey === 'acc' ? 'Đã sao chép số tài khoản!' : 'Đã sao chép nội dung chuyển khoản!'}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-semibold text-stone-600 pt-1">
                      <ShieldCheck size={14} className="text-rose-700 shrink-0" />
                      <span>Quét mã bằng ứng dụng ngân hàng bất kỳ. Gói sẽ tự động kích hoạt sau 5 đến 15 giây khi tiền vào TPBank.</span>
                    </div>
                  </div>
                )}

                {txNotice && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
                    {txNotice}
                  </div>
                )}

                {/* Tổng kết đơn hàng */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 space-y-1.5 text-xs">
                  <div className="flex justify-between text-stone-600">
                    <span>Gói {checkoutPlan.name} ({checkoutPlan.periodLabel})</span>
                    <span className="font-bold">{formatVnd(basePrice)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-rose-700 font-bold">
                      <span>Giảm giá ({appliedCoupon ? appliedCoupon.code : ''})</span>
                      <span>-{formatVnd(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1.5 border-t border-stone-200 text-sm font-black text-slate-900">
                    <span>Tổng thanh toán</span>
                    <span>{formatVnd(finalPrice)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={checkingTx || orderLoading || !orderData || orderSecondsLeft <= 0}
                  onClick={handleManualCheck}
                  className="w-full min-h-[44px] rounded-xl ui-button-primary disabled:opacity-55 text-white text-sm font-extrabold cursor-pointer shadow-xs transition-colors"
                >
                  {checkingTx ? 'Đang kiểm tra giao dịch TPBank...' : 'Tôi đã chuyển khoản — Kiểm tra ngay'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
