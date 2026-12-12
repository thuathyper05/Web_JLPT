// QUẢN LÝ GÓI NÂNG CẤP & HẠN MỨC AI — CHỈ TIN TƯỞNG DỮ LIỆU XÁC THỰC TỪ SERVER (CHỐNG SỬA LOCALSTORAGE)
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

const CHANGE_EVENT = 'hyper_subscription_changed';

export const PLANS = {
  free: {
    id: 'free',
    name: 'Miễn phí',
    tagline: 'Bắt đầu học tiếng Nhật cơ bản',
    price: 0,
    periodLabel: 'mãi mãi',
    billingGroup: 'monthly',
    aiAnalysisWeekly: 3,
    aiChatWeekly: 15,
    jlptLimit: 2,
    earlyAccess: false,
    badge: null,
    features: [
      '15 lượt chat Trợ lý AI mỗi tuần',
      '3 lượt AI phân tích hỗ trợ ở các trang mỗi tuần',
      'Thi thử miễn phí 2 đề JLPT mỗi cấp độ',
      'Học đầy đủ từ vựng, Kanji, ngữ pháp và trò chơi'
    ]
  },
  plus_29k: {
    id: 'plus_29k',
    name: 'Cơ bản',
    tagline: 'Phù hợp ôn luyện hàng ngày tiết kiệm',
    price: 29000,
    periodLabel: '/ tháng',
    billingGroup: 'monthly',
    aiAnalysisWeekly: 30,
    aiChatWeekly: 70,
    jlptLimit: 5,
    earlyAccess: false,
    badge: null,
    features: [
      '70 lượt chat Trợ lý AI mỗi tuần',
      '30 lượt AI phân tích hỗ trợ ở các trang mỗi tuần',
      'Mở khóa thêm 3 đề thi thử JLPT (tổng 5 đề mỗi cấp)',
      'Tải chứng chỉ HYPER chuẩn PNG độ phân giải cao'
    ]
  },
  pro_59k: {
    id: 'pro_59k',
    name: 'Pro',
    tagline: 'Tối đa tốc độ luyện thi và phân tích AI chuyên sâu',
    price: 59000,
    periodLabel: '/ tháng',
    billingGroup: 'monthly',
    aiAnalysisWeekly: 80,
    aiChatWeekly: 135,
    jlptLimit: 999,
    earlyAccess: true,
    badge: 'Phổ biến nhất',
    features: [
      '135 lượt chat Trợ lý AI mỗi tuần',
      '80 lượt AI phân tích hỗ trợ ở các trang mỗi tuần',
      'Mở khóa toàn bộ (Full) kho đề thi thử JLPT N5 đến N1',
      'Trải nghiệm sớm các tính năng mới của hệ thống'
    ]
  },
  yearly: {
    id: 'yearly',
    name: 'Pro Năm',
    tagline: 'Tiết kiệm 30% so với gia hạn từng tháng (~41.500đ/tháng)',
    price: 499000,
    originalPrice: 708000,
    periodLabel: '/ năm',
    billingGroup: 'longterm',
    aiAnalysisWeekly: 80,
    aiChatWeekly: 135,
    jlptLimit: 999,
    earlyAccess: true,
    badge: 'Tiết kiệm 30%',
    features: [
      'Toàn bộ quyền lợi gói Pro trong 12 tháng liên tục',
      '135 lượt AI Chat + 80 lượt AI phân tích mỗi tuần',
      'Mở khóa Full kho đề thi thử JLPT N5 đến N1',
      'Trải nghiệm sớm tính năng mới & ưu tiên hỗ trợ'
    ]
  },
  lifetime: {
    id: 'lifetime',
    name: 'Vĩnh viễn',
    tagline: 'Thanh toán một lần duy nhất, sử dụng trọn đời không gia hạn',
    price: 1190000,
    originalPrice: 1790000,
    periodLabel: 'trọn đời',
    billingGroup: 'longterm',
    aiAnalysisWeekly: 160,
    aiChatWeekly: 260,
    jlptLimit: 999,
    earlyAccess: true,
    badge: 'Đầu tư 1 lần',
    features: [
      '260 lượt AI Chat + 160 lượt AI phân tích mỗi tuần',
      'Mở khóa vĩnh viễn toàn bộ đề JLPT (gồm đề cập nhật mới)',
      'Quyền trải nghiệm sớm mọi tính năng mới trọn đời',
      'Không cần gia hạn hàng tháng, hỗ trợ ưu tiên VIP'
    ]
  }
};

export const COUPONS = {
  HYPER10: { code: 'HYPER10', percent: 10, expiresAt: '2026-12-31T23:59:59+07:00', label: 'Giảm 10% chào mừng học viên HYPER' },
  JLPT20: { code: 'JLPT20', percent: 20, expiresAt: '2026-12-31T23:59:59+07:00', label: 'Giảm 20% mùa luyện thi JLPT' },
  SINHVIEN30: { code: 'SINHVIEN30', percent: 30, expiresAt: '2026-12-31T23:59:59+07:00', label: 'Ưu đãi 30% dành cho Học sinh & Sinh viên' },
  NEWYEAR25: { code: 'NEWYEAR25', percent: 25, expiresAt: '2026-12-25T23:59:59+07:00', label: 'Ưu đãi 25% đặc biệt cuối năm' }
};

export function getCurrentWeekKey() {
  const now = new Date();
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return d.getUTCFullYear() + '-W' + String(weekNo).padStart(2, '0');
}

// Bộ nhớ RAM chỉ được cập nhật từ phản hồi API Backend — KHÔNG đọc gói từ localStorage để chống nâng gói lậu
let _serverState = {
  planId: 'free',
  activatedAt: null,
  expiresAt: null,
  orderCode: null,
  week: getCurrentWeekKey(),
  chatUsed: 0,
  analysisUsed: 0,
  orders: [],
  coupons: Object.values(COUPONS),
  synced: false
};

function notifyChange() {
  try {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: _serverState }));
  } catch (e) {}
}

export function applyServerBillingStatus(payload) {
  if (!payload || typeof payload !== 'object') return;
  for (const item of Array.isArray(payload.plans) ? payload.plans : []) {
    const current = PLANS[item.id];
    if (!current || !Object.hasOwn(PLANS, item.id)) continue;
    const edited = Array.isArray(item.features);
    PLANS[item.id] = {
      ...current, ...item,
      ...(edited ? {
        tagline: current.name,
        originalPrice: undefined,
        badge: item.id === 'yearly' ? null : current.badge,
        features: [
          item.aiChatWeekly + ' lượt chat AI mỗi tuần',
          item.aiAnalysisWeekly + ' lượt AI phân tích mỗi tuần',
          item.jlptLimit === 999 ? 'Toàn bộ đề thi JLPT' : item.jlptLimit + ' đề JLPT mỗi cấp độ',
          ...item.features
        ]
      } : {})
    };
  }
  const sub = payload.subscription || { planId: 'free' };
  const validPlanId = PLANS[sub.planId] ? sub.planId : 'free';
  const expired = sub.expiresAt && new Date(sub.expiresAt).getTime() < Date.now();
  const usage = payload.usage || {};

  _serverState = {
    planId: expired ? 'free' : validPlanId,
    activatedAt: expired ? null : (sub.activatedAt || null),
    expiresAt: expired ? null : (sub.expiresAt || null),
    orderCode: expired ? null : (sub.orderCode || null),
    week: usage.week || getCurrentWeekKey(),
    chatUsed: Number(usage.chat) || 0,
    analysisUsed: Number(usage.analysis) || 0,
    orders: Array.isArray(payload.orders) ? payload.orders : [],
    coupons: Array.isArray(payload.coupons) ? payload.coupons : Object.values(COUPONS),
    synced: Boolean(payload.usage)
  };
  notifyChange();
}

export function applyServerQuotaUpdate(quotaObj) {
  if (!quotaObj || typeof quotaObj !== 'object') return;
  if (quotaObj.planId && PLANS[quotaObj.planId]) {
    _serverState.planId = quotaObj.planId;
  }
  if (quotaObj.week) _serverState.week = quotaObj.week;
  if (typeof quotaObj.chatUsed === 'number') _serverState.chatUsed = quotaObj.chatUsed;
  if (typeof quotaObj.analysisUsed === 'number') _serverState.analysisUsed = quotaObj.analysisUsed;
  _serverState.synced = true;
  notifyChange();
}

export function resetClientBillingState() {
  _serverState = {
    planId: 'free',
    activatedAt: null,
    expiresAt: null,
    orderCode: null,
    week: getCurrentWeekKey(),
    chatUsed: 0,
    analysisUsed: 0,
    orders: [],
    coupons: Object.values(COUPONS),
    synced: false
  };
  notifyChange();
}

export function getSubscription() {
  return {
    planId: _serverState.planId,
    activatedAt: _serverState.activatedAt,
    expiresAt: _serverState.expiresAt,
    orderCode: _serverState.orderCode
  };
}

export function getActivePlan() {
  return PLANS[_serverState.planId] || PLANS.free;
}

export function getOrderHistory() {
  return _serverState.orders || [];
}

export function getActiveCoupons() {
  const now = Date.now();
  return (_serverState.coupons || Object.values(COUPONS)).filter(function (c) {
    return !c.expiresAt || new Date(c.expiresAt).getTime() >= now;
  });
}

export function getQuotaStatus() {
  const plan = getActivePlan();
  const chatUsed = _serverState.chatUsed || 0;
  const analysisUsed = _serverState.analysisUsed || 0;
  return {
    plan: plan,
    synced: _serverState.synced,
    week: _serverState.week || getCurrentWeekKey(),
    expiresAt: _serverState.expiresAt,
    chatUsed: chatUsed,
    chatLimit: plan.aiChatWeekly,
    chatRemaining: Math.max(0, plan.aiChatWeekly - chatUsed),
    analysisUsed: analysisUsed,
    analysisLimit: plan.aiAnalysisWeekly,
    analysisRemaining: Math.max(0, plan.aiAnalysisWeekly - analysisUsed),
    jlptLimit: plan.jlptLimit
  };
}

export function canAccessJlptExam(examIndex) {
  const plan = getActivePlan();
  return examIndex < plan.jlptLimit;
}

export function validateCouponCode(rawCode) {
  const clean = String(rawCode || '').trim().toUpperCase();
  if (!clean) return { valid: false, message: 'Vui lòng nhập mã giảm giá.' };
  const found = COUPONS[clean];
  if (!found) return { valid: false, message: 'Mã giảm giá không tồn tại.' };
  if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
    return { valid: false, expired: true, message: 'Mã giảm giá ' + found.code + ' đã hết hạn sử dụng.' };
  }
  return { valid: true, coupon: found };
}

export function formatVnd(amount) {
  return Number(amount || 0).toLocaleString('vi-VN') + 'đ';
}

export function subscribePlanChanges(callback) {
  window.addEventListener(CHANGE_EVENT, callback);
  return function () { window.removeEventListener(CHANGE_EVENT, callback); };
}
