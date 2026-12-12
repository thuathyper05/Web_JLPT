const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const db = require('./db');
const { generateAiResponse, generateStudyFallback } = require('./services/aiService');
const { normalizeAiRequest, isExplicitlyOffTopic } = require('./services/aiStudyPolicy');
const { readUsage, reserveUsage } = require('./services/aiUsageStore');
const { guestQuotaKeys } = require('./services/aiGuestIdentity');
const { withProgressTransaction, mergeVocabularyProgress } = require('./services/progressStore');
let activeAiRequests = 0;
const { registerResourceRoutes, registerExamRoutes } = require('./services/resourceService');
const { registerAnnouncementRoutes } = require('./services/announcementService');
const { logActivity, registerAdminRoutes, requireAdmin, isConfiguredAdminEmail, loginAdmin } = require('./services/adminService');

const app = express();
app.disable('x-powered-by');
app.disable('x-powered-by');
const PORT = process.env.PORT || 5050;
const JWT_SECRET = require('./services/authConfig');
const trustedProxies = (process.env.TRUST_PROXY || '').split(',').map(value => value.trim()).filter(Boolean);
if (trustedProxies.length) app.set('trust proxy', trustedProxies);
const SERVER_START_TIME = Date.now();

// Security Headers & Middleware
app.use(function (req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (req.path.startsWith('/api/')) {
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  }
  next();
});
const allowedOrigins = (process.env.CORS_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use('/api', (req, res, next) => {
  if (Object.values(req.query).some(value => typeof value !== 'string')) {
    return res.status(400).json({ success: false, message: 'Tham số yêu cầu không hợp lệ.' });
  }
  next();
});
const parseJson = express.json({ limit: '1mb' });
app.use((req, res, next) => {
  if (req.method === 'PUT' && /^\/api\/admin\/resources\/[^/]+$/.test(req.path)) return next();
  return parseJson(req, res, next);
});

// Bộ giới hạn tần suất (Rate Limiter) chống brute-force đăng nhập, spam OTP và spam AI
const rateBuckets = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateBuckets) {
    if (entry.resetAt <= now) rateBuckets.delete(key);
  }
}, 60_000).unref();
function createRateLimiter(bucketName, maxHits, windowMs) {
  return function (req, res, next) {
    const ip = req.ip || 'local';
    const key = bucketName + ':' + ip;
    const now = Date.now();
    let entry = rateBuckets.get(key);
    if (!entry && rateBuckets.size >= 10000) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({ success: false, message: 'Vui lòng thử lại sau một phút.' });
    }
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
    }
    entry.count += 1;
    rateBuckets.set(key, entry);

    if (entry.count > maxHits) {
      const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      return res.status(429).json({
        success: false,
        message: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ' + retrySec + ' giây.'
      });
    }
    next();
  };
}

const authRateLimit = createRateLimiter('auth', 20, 15 * 60 * 1000);
const aiRateLimit = createRateLimiter('ai', 40, 5 * 60 * 1000);
const ttsRateLimit = createRateLimiter('tts', 120, 60 * 1000);
let draining = false;
const writeRateLimit = createRateLimiter('write', 20, 10 * 60 * 1000);
const adminCouponRateLimit = createRateLimiter('admin-coupon', 60, 10 * 60 * 1000);

app.use('/api/auth/login', authRateLimit);
app.use('/api/auth/social-login', authRateLimit);
app.use('/api/admin/login', authRateLimit);
app.use('/api/auth/register', authRateLimit);
app.use('/api/auth/send-otp', authRateLimit);
app.use('/api/auth/reset-password-otp', authRateLimit);
app.use('/api/ai/query', aiRateLimit);
app.use('/forum', (req, res) => res.status(410).type('text').send('Trang diễn đàn đã đóng.'));
app.use('/api/forum', (req, res) => res.status(410).json({ message: 'Diễn đàn đã đóng.' }));
app.use('/api/support/feedback', writeRateLimit);

// Helper lọc thẻ HTML chống XSS cho dữ liệu người dùng nhập
function stripHtmlTags(str) {
  return String(str || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/on\w+\s*=/gi, '')
    .trim();
}

// In-Memory User and Progress Storage (Works out of the box when PostgreSQL is offline)
const inMemoryUsers = process.env.NODE_ENV === 'production' ? [] : [
  {
    id: 1,
    username: 'Demo User',
    email: 'demo@nihongohub.com',
    password_hash: bcrypt.hashSync('123456', 8),
    role: 'user',
    created_at: new Date().toISOString()
  }
];
let nextMemoryUserId = 2;

function rejectLockedAccount(res, user) {
  const reason = user.lock_reason;
  return res.status(403).json({
    success: false,
    code: 'ACCOUNT_LOCKED',
    message: reason ? 'Tài khoản đã bị khóa. Lý do: ' + reason : 'Tài khoản đã bị khóa. Vui lòng liên hệ hỗ trợ.'
  });
}

async function recordCustomerLogin(req, user, provider, action = 'Đăng nhập học viên') {
  if (db.isDbConnected()) {
    await logActivity(req, action, { provider }, user.id, user.email, user.username, { login: true });
  } else {
    user.last_login_at = new Date().toISOString();
  }
}

const inMemoryProgress = {};
const inMemoryGamification = {
  total_xp: 0,
  current_streak: 0,
  longest_streak: 0,
  today_words_count: 0,
  last_active_date: null,
  level_tier: 'Tân Thủ N5',
  badges: [
    { key: 'first_step', title: 'Bước đầu tiên', desc: 'Hoàn thành bài học đầu tiên', unlocked: false },
    { key: 'streak_3', title: 'Giữ lửa 3 ngày', desc: 'Học liên tục 3 ngày', unlocked: false },
    { key: 'streak_7', title: 'Chiến binh 7 ngày', desc: 'Duy trì học 1 tuần', unlocked: false },
    { key: 'streak_30', title: 'Kiên trì 30 ngày', desc: '30 ngày không nghỉ', unlocked: false },
    { key: 'kanji_master', title: 'Nhà Chữ Hán', desc: 'Thuộc 20 Kanji N5', unlocked: false },
    { key: 'speed_reflex', title: 'Tốc độ phản xạ', desc: 'Nối từ 10/10 dưới 40s', unlocked: false }
  ]
};

// ── Auth Middleware ──
async function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token || !req.path.startsWith('/api/') || req.path.startsWith('/api/admin/') ||
      (req.method === 'POST' && req.path.startsWith('/api/auth/'))) return next();
  let claims;
  try {
    claims = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next();
  }
  if (claims.aud === 'hyper-admin' || !claims.id) return next();
  if (!Number.isSafeInteger(Number(claims.id)) || Number(claims.id) < 1 || Number(claims.id) > 2147483647) {
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.' });
  }
  try {
    let account;
    if (db.isDbConnected()) {
      const result = await db.pool.query('SELECT status, lock_reason FROM users WHERE id = $1 AND LOWER(email) = LOWER($2)', [claims.id, claims.email]);
      account = result.rows[0];
    } else if (!db.pool && process.env.NODE_ENV !== 'production') {
      account = inMemoryUsers.find(user => user.id === claims.id && user.email === claims.email);
    } else if (!db.pool && process.env.NODE_ENV === 'production' && !req.path.startsWith('/api/auth/')) {
      // Preserve stateless service access when production is explicitly running without a database.
      req.user = claims;
      return next();
    } else {
      return res.status(503).json({ message: 'Dịch vụ tài khoản đang tạm gián đoạn.' });
    }
    if (!account) return res.status(401).json({ message: 'Phiên đăng nhập đã hết hiệu lực.' });
    if (account.status === 'banned') return rejectLockedAccount(res, account);
    req.user = claims;
    return next();
  } catch (error) {
    console.error('Account status check failed:', error.message);
    return res.status(503).json({ message: 'Chưa thể kiểm tra trạng thái tài khoản.' });
  }
}

app.use(authenticateToken);

// ── 1. AUTH ROUTES (PostgreSQL with In-Memory Resilient Fallback) ──
function formatAuthUser(u) {
  if (!u) return null;
  const username = u.username || (u.email ? u.email.split('@')[0] : 'Học viên');
  const avatar = u.avatar_url || u.avatar || '';
  return {
    id: u.id,
    username,
    name: username,
    email: u.email,
    role: u.role || 'user',
    avatar,
    avatar_url: avatar
  };
}

app.post('/api/auth/register', async (req, res) => {
  const { username, email, password, confirmPassword } = req.body;
  if (!username || !email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ thông tin.' });
  }

  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ success: false, message: 'Địa chỉ email không hợp lệ.' });
  }

  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu phải có tối thiểu 6 ký tự.' });
  }

  if (confirmPassword && password !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Mật khẩu xác nhận không trùng khớp.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const cleanUsername = stripHtmlTags(username).slice(0, 60) || cleanEmail.split('@')[0];
  const passwordHash = bcrypt.hashSync(password, 10);

  if (db.pool && db.isDbConnected()) {
    try {
      const checkRes = await db.pool.query('SELECT id FROM users WHERE LOWER(email) = $1', [cleanEmail]);
      if (checkRes.rows.length > 0) {
        return res.status(400).json({ success: false, message: 'Email này đã được đăng ký trong hệ thống.' });
      }

      const insertRes = await db.pool.query(
        'INSERT INTO users (username, email, password_hash, auth_provider, role, created_at) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING id, username, email, role',
        [cleanUsername, cleanEmail, passwordHash, 'local', 'user']
      );

      const newUser = insertRes.rows[0];
      await recordCustomerLogin(req, newUser, 'local', 'Đăng ký học viên');
      const token = jwt.sign({ id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role }, JWT_SECRET, { expiresIn: '30d' });

      return res.json({
        success: true,
        message: 'Đăng ký tài khoản thành công!',
        token,
        user: formatAuthUser(newUser)
      });
    } catch (err) {
      console.error('Database register error:', err);
    }
  }

  if (db.pool || process.env.NODE_ENV === 'production' || process.env.RENDER) {
    return res.status(503).json({ success: false, message: 'Dịch vụ tài khoản đang tạm gián đoạn.' });
  }

  // Fallback in-memory
  const existing = inMemoryUsers.find(u => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    return res.status(400).json({ success: false, message: 'Email này đã được đăng ký.' });
  }

  const newUser = {
    id: nextMemoryUserId++,
    username: cleanUsername,
    email: cleanEmail,
    password_hash: passwordHash,
    role: 'user',
    created_at: new Date().toISOString()
  };
  inMemoryUsers.push(newUser);
  await recordCustomerLogin(req, newUser, 'local', 'Đăng ký học viên');

  const token = jwt.sign({ id: newUser.id, username: newUser.username, email: newUser.email }, JWT_SECRET, { expiresIn: '30d' });
  return res.json({
    success: true,
    message: 'Đăng ký tài khoản thành công!',
    token,
    user: formatAuthUser(newUser)
  });
});

app.post('/api/auth/login', async (req, res) => {
  if (isConfiguredAdminEmail(req.body?.email)) return loginAdmin(req, res);
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập email và mật khẩu.' });
  }

  const cleanEmail = email.trim().toLowerCase();

  if (db.pool && db.isDbConnected()) {
    try {
      const userRes = await db.pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [cleanEmail]);
      if (userRes.rows.length > 0) {
        const user = userRes.rows[0];
        if (user.password_hash && bcrypt.compareSync(password, user.password_hash)) {
          if (user.status === 'banned') return rejectLockedAccount(res, user);
          await recordCustomerLogin(req, user, 'local');
          const token = jwt.sign({ id: user.id, username: user.username, email: user.email, role: user.role, avatar_url: user.avatar_url || '' }, JWT_SECRET, { expiresIn: '30d' });
          return res.json({
            success: true,
            message: 'Đăng nhập thành công!',
            token,
            user: formatAuthUser(user)
          });
        } else {
          return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
        }
      }
    } catch (err) {
      console.error('Database login error:', err);
    }
  }

  if (db.pool || process.env.NODE_ENV === 'production' || process.env.RENDER) {
    return res.status(503).json({ success: false, message: 'Dịch vụ tài khoản đang tạm gián đoạn.' });
  }

  // Fallback in-memory
  const user = inMemoryUsers.find(u => u.email.toLowerCase() === cleanEmail);
  if (!user?.password_hash || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ success: false, message: 'Email hoặc mật khẩu không chính xác.' });
  }

  if (user.status === 'banned') return rejectLockedAccount(res, user);
  await recordCustomerLogin(req, user, 'local');
  const token = jwt.sign({ id: user.id, username: user.username, email: user.email, avatar_url: user.avatar_url || '' }, JWT_SECRET, { expiresIn: '30d' });
  return res.json({
    success: true,
    message: 'Đăng nhập thành công!',
    token,
    user: formatAuthUser(user)
  });
});

const googleClientId = process.env.GOOGLE_CLIENT_ID ||
  '748237463632-r05r0anh0lksjqmcn7uijb2i7cv3r7m6.apps.googleusercontent.com';
const facebookAppId = process.env.FACEBOOK_APP_ID || '1293450782913049';

async function fetchProviderJson(url, params, bearer) {
  const endpoint = new URL(url);
  endpoint.search = new URLSearchParams(params);
  try {
    const response = await fetch(endpoint, {
      headers: bearer ? { Authorization: 'Bearer ' + bearer } : undefined,
      signal: AbortSignal.timeout(5000),
      redirect: 'error'
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

async function verifyGoogleIdentity(credential, accessToken) {
  const tokenInfoUrl = 'https://oauth2.googleapis.com/tokeninfo';
  const claims = await fetchProviderJson(tokenInfoUrl, credential ? { id_token: credential } : { access_token: accessToken });
  if (claims?.aud !== googleClientId || (claims.azp && claims.azp !== googleClientId)) return null;
  if (credential && !['accounts.google.com', 'https://accounts.google.com'].includes(claims.iss)) return null;
  const profile = credential ? claims : await fetchProviderJson('https://www.googleapis.com/oauth2/v3/userinfo', {}, accessToken);
  if (!profile?.sub || (claims.sub && claims.sub !== profile.sub) || typeof profile.email !== 'string' ||
      ![true, 'true'].includes(profile.email_verified)) return null;
  if (!profile.email.toLowerCase().endsWith('@gmail.com') && !claims.hd) return null;
  return { email: profile.email, name: profile.name, avatar: profile.picture };
}

async function verifyFacebookIdentity(accessToken) {
  const appSecret = process.env.FACEBOOK_APP_SECRET;
  if (!appSecret) return null;
  const result = await fetchProviderJson('https://graph.facebook.com/v21.0/debug_token',
    { input_token: accessToken }, facebookAppId + '|' + appSecret);
  const token = result?.data;
  if (!token?.is_valid || token.app_id !== facebookAppId || token.type !== 'USER' || !token.user_id) return null;
  const profile = await fetchProviderJson('https://graph.facebook.com/v21.0/me',
    { fields: 'id,name,picture.type(large)' }, accessToken);
  if (profile?.id !== token.user_id) return null;
  return { email: 'fb_' + profile.id + '@facebook.hyperjapan.vn', name: profile.name, avatar: profile.picture?.data?.url };
}

app.post('/api/auth/social-login', async (req, res) => {
  const { provider, credential, accessToken } = req.body || {};
  const safeProvider = typeof provider === 'string' ? provider.toLowerCase() : '';
  const validToken = value => typeof value === 'string' && value.length > 0 && value.length <= 8192;
  let identity;
  if (safeProvider === 'google' && (validToken(credential) || validToken(accessToken))) {
    identity = await verifyGoogleIdentity(validToken(credential) ? credential : null, accessToken);
  } else if (safeProvider === 'facebook' && validToken(accessToken)) {
    identity = await verifyFacebookIdentity(accessToken);
  }

  if (!identity || isConfiguredAdminEmail(identity.email)) {
    return res.status(401).json({
      success: false,
      message: 'Token xác thực ' + (provider || 'OAuth') + ' không hợp lệ hoặc đã hết hạn.'
    });
  }

  const cleanEmail = identity.email.trim().toLowerCase();
  const cleanUsername = identity.name || `Học viên ${provider || 'Google'}`;
  const cleanAvatar = identity.avatar || '';

  if (db.pool && db.isDbConnected()) {
    try {
      const checkRes = await db.pool.query('SELECT * FROM users WHERE LOWER(email) = $1', [cleanEmail]);
      let user;
      if (checkRes.rows.length > 0) {
        const existing = checkRes.rows[0];
        if (existing.status === 'banned') return rejectLockedAccount(res, existing);
        const updateRes = await db.pool.query(
          `UPDATE users 
           SET auth_provider = $1, 
               avatar_url = CASE WHEN $2 <> '' THEN $2 ELSE avatar_url END,
               username = CASE WHEN username IS NULL OR username = '' THEN $3 ELSE username END
           WHERE id = $4
           RETURNING id, username, email, role, avatar_url, status, lock_reason`,
          [safeProvider, cleanAvatar, cleanUsername, existing.id]
        );
        user = updateRes.rows[0];
      } else {
        const insertRes = await db.pool.query(
          `INSERT INTO users (username, email, password_hash, auth_provider, role, avatar_url, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, NOW())
           ON CONFLICT (email) DO UPDATE SET auth_provider = EXCLUDED.auth_provider,
             avatar_url = COALESCE(NULLIF(EXCLUDED.avatar_url, ''), users.avatar_url)
           RETURNING id, username, email, role, avatar_url, status, lock_reason`,
          [cleanUsername, cleanEmail, await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10), safeProvider, 'user', cleanAvatar]
        );
        user = insertRes.rows[0];
      }

      if (user.status === 'banned') return rejectLockedAccount(res, user);
      await recordCustomerLogin(req, user, safeProvider);
      const token = jwt.sign({ id: user.id, username: user.username, email: user.email, role: user.role, avatar_url: user.avatar_url || '' }, JWT_SECRET, { expiresIn: '30d' });
      return res.json({
        success: true,
        message: `Đăng nhập qua ${provider || 'tài khoản'} thành công!`,
        token,
        user: formatAuthUser(user)
      });
    } catch (err) {
      console.error('Social login db error:', err);
    }
  }

  if (db.pool || process.env.NODE_ENV === 'production' || process.env.RENDER) {
    return res.status(503).json({ success: false, message: 'Dịch vụ tài khoản đang tạm gián đoạn.' });
  }

  // Fallback in-memory
  let mockUser = inMemoryUsers.find(user => user.email === cleanEmail);
  if (mockUser?.status === 'banned') return rejectLockedAccount(res, mockUser);
  if (!mockUser) {
    mockUser = { id: nextMemoryUserId++, username: cleanUsername, email: cleanEmail, role: 'user', created_at: new Date().toISOString() };
    inMemoryUsers.push(mockUser);
  }
  mockUser.auth_provider = safeProvider;
  if (cleanAvatar) mockUser.avatar_url = cleanAvatar;
  await recordCustomerLogin(req, mockUser, safeProvider);
  const token = jwt.sign(formatAuthUser(mockUser), JWT_SECRET, { expiresIn: '30d' });
  return res.json({
    success: true,
    message: `Đăng nhập qua ${provider || 'tài khoản'} thành công!`,
    token,
    user: formatAuthUser(mockUser)
  });
});

// Helper function to send real OTP verification email via nodemailer
async function sendRealPasswordResetOtpEmail(toEmail, otpCode, username = 'Học viên') {
  const smtpUser = process.env.EMAIL_USER || process.env.SMTP_USER;
  const smtpPass = process.env.EMAIL_PASS || process.env.SMTP_PASS;

  const htmlContent = `
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Mã Xác Thực OTP Cấp Lại Mật Khẩu</title>
</head>
<body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; color: #1e293b; line-height: 1.6;">
  <div style="max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.06); border: 1px solid #e2e8f0;">
    
    <div style="background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #881337 100%); padding: 36px 28px; text-align: center; color: #ffffff;">
      <div style="display: inline-block; background: rgba(255,255,255,0.12); padding: 6px 16px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #fbcfe8; margin-bottom: 12px; border: 1px solid rgba(255,255,255,0.2);">
        HỆ THỐNG XÁC THỰC BẢO MẬT TÀI KHOẢN
      </div>
      <h1 style="margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; color: #ffffff;">
        Cấp Lại Mật Khẩu Tài Khoản
      </h1>
      <p style="margin: 8px 0 0; font-size: 13px; color: #cbd5e1;">
        Nền tảng học và ôn luyện thi năng lực tiếng Nhật thông minh
      </p>
    </div>

    <div style="padding: 32px 28px;">
      <p style="font-size: 15px; font-weight: 700; color: #0f172a; margin: 0 0 16px 0;">
        Xin chào ${username || 'Học viên'},
      </p>
      <p style="font-size: 14px; color: #475569; margin: 0 0 20px 0; line-height: 1.6;">
        Hệ thống nhận được yêu cầu cấp lại mật khẩu đăng nhập cho tài khoản liên kết với địa chỉ email: <strong style="color: #0f172a;">${toEmail}</strong>.
      </p>
      <p style="font-size: 14px; color: #475569; margin: 0 0 24px 0; line-height: 1.6;">
        Vui lòng sử dụng mã xác thực OTP gồm 6 chữ số dưới đây để tiến hành thiết lập mật khẩu mới:
      </p>

      <div style="background: #fff1f2; border: 2px dashed #f43f5e; border-radius: 16px; padding: 24px 16px; text-align: center; margin: 24px 0;">
        <div style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.5px; color: #be123c; margin-bottom: 10px;">
          MÃ XÁC THỰC OTP CỦA BẠN
        </div>
        <div style="font-size: 40px; font-weight: 900; letter-spacing: 10px; color: #9f1239; font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; padding-left: 10px;">
          ${otpCode}
        </div>
        <div style="display: inline-block; margin-top: 12px; font-size: 12px; font-weight: 700; color: #e11d48; background: #ffe4e6; padding: 4px 12px; border-radius: 9999px;">
          Thời gian hiệu lực: 15 phút
        </div>
      </div>

      <div style="background: #f8fafc; border-radius: 12px; border-left: 4px solid #f43f5e; padding: 14px 16px; margin: 24px 0; font-size: 12.5px; color: #64748b; line-height: 1.6;">
        <strong style="color: #0f172a; display: block; margin-bottom: 4px;">Nguyên tắc an toàn bảo mật:</strong>
        Mã OTP chỉ sử dụng một lần và có giá trị xác nhận quyền sở hữu tài khoản. Tuyệt đối không chia sẻ mã này cho bất kỳ ai, kể cả nhân viên hỗ trợ. Nếu bạn không gửi yêu cầu này, hãy yên tâm bỏ qua email, mật khẩu hiện tại của bạn vẫn được bảo vệ nguyên vẹn.
      </div>

      <div style="font-size: 13px; color: #64748b; margin-top: 24px;">
        Trân trọng,<br>
        <strong style="color: #0f172a;">Đội ngũ Kỹ thuật & Quản trị Hệ thống</strong>
      </div>
    </div>

    <div style="background: #f8fafc; padding: 20px 28px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #f1f5f9; line-height: 1.6;">
      <p style="margin: 0 0 4px 0;">
      </p>
      <p style="margin: 0; font-size: 11px; color: #cbd5e1;">
        Đây là thư tự động gửi từ hệ thống học tập. Vui lòng không phản hồi trực tiếp vào địa chỉ gửi tự động này.
      </p>
    </div>

  </div>
</body>
</html>
  `;

  // Dispatch email via Gmail SMTP
  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: smtpUser.trim(),
          pass: smtpPass.replace(/\s+/g, '').trim()
        }
      });

      await transporter.sendMail({
        from: `"HYPER JLPT" <${smtpUser.trim()}>`,
        to: toEmail,
        subject: `[HYPER JLPT] Mã xác thực OTP đặt lại mật khẩu: ${otpCode}`,
        html: htmlContent
      });
      return { success: true };
    } catch (err) {
      console.error(`[Email OTP Error] Không thể gửi thư qua Gmail SMTP:`, err.message);
      return { success: false, error: err.message };
    }
  } else {
    console.warn(`[Email OTP] Chưa cấu hình EMAIL_PASS trong backend/.env. Thư OTP thực tế đã được chuẩn bị và sẵn sàng gửi.`);
    return { success: false, reason: 'missing_credentials' };
  }
}

app.post('/api/auth/send-otp', async (req, res) => {
  const { email } = req.body;
  if (typeof email !== 'string' || email.length > 254 || !email.trim()) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp địa chỉ email.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const otp = crypto.randomInt(100000, 1000000).toString();

  let userFound = false;
  let username = 'Học viên';

  if (db.pool && db.isDbConnected()) {
    try {
      const userRes = await db.pool.query('SELECT id, username FROM users WHERE LOWER(email) = $1', [cleanEmail]);
      if (userRes.rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Địa chỉ email này chưa được đăng ký trong hệ thống.' });
      }

      userFound = true;
      username = userRes.rows[0].username || 'Học viên';

      await db.pool.query(
        "UPDATE users SET reset_token = $1, reset_token_expiry = NOW() + INTERVAL '15 minutes' WHERE id = $2",
        [otp, userRes.rows[0].id]
      );
    } catch (err) {
      console.error('Send OTP db error:', err);
    }
  }

  // Also update in-memory user if exists
  const memUser = inMemoryUsers.find(u => u.email.toLowerCase() === cleanEmail);
  if (memUser) {
    userFound = true;
    memUser.reset_token = otp;
    memUser.reset_token_expiry = Date.now() + 15 * 60 * 1000;
  }

  if (!userFound && (!db.pool || !db.isDbConnected())) {
    return res.status(404).json({ success: false, message: 'Địa chỉ email này chưa được đăng ký trong hệ thống.' });
  }

  // Dispatch real professional email to user's mailbox
  const emailResult = await sendRealPasswordResetOtpEmail(cleanEmail, otp, username);

  // Return clean production response without exposing OTP in JSON
  return res.json({
    success: true,
    emailSent: emailResult.success,
    message: `Mã OTP xác thực 6 chữ số đã được gửi trực tiếp đến email ${cleanEmail}. Vui lòng kiểm tra hộp thư đến (Inbox) hoặc thư mục Thư rác/Spam.`
  });
});

app.post('/api/auth/reset-password-otp', async (req, res) => {
  const { email, otp, newPassword, confirmPassword } = req.body;
  if (typeof email !== 'string' || email.length > 254 || typeof otp !== 'string' || !/^\d{6}$/.test(otp.trim()) || !newPassword) {
    return res.status(400).json({ success: false, message: 'Vui lòng điền đầy đủ mã OTP và mật khẩu mới.' });
  }

  if (typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'Mật khẩu mới phải có tối thiểu 6 ký tự.' });
  }

  if (confirmPassword && newPassword !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Mật khẩu xác nhận không trùng khớp.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(newPassword, 10);

  if (db.pool && db.isDbConnected()) {
    try {
      const userRes = await db.pool.query(
        'UPDATE users SET password_hash = $3, reset_token = NULL, reset_token_expiry = NULL WHERE LOWER(email) = $1 AND reset_token = $2 AND reset_token_expiry > NOW() RETURNING id',
        [cleanEmail, otp.trim(), passwordHash]
      );

      if (userRes.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Mã OTP không chính xác hoặc đã hết hiệu lực.' });
      }


      return res.json({
        success: true,
        message: 'Cấp mật khẩu mới thành công! Bạn có thể đăng nhập ngay bây giờ.'
      });
    } catch (err) {
      console.error('Reset password db error:', err);
      return res.status(500).json({ success: false, message: 'Lỗi xác thực mã OTP. Vui lòng thử lại.' });
    }
  }

  return res.status(400).json({
    success: false,
    message: 'Mã OTP không chính xác hoặc đã hết hiệu lực.'
  });
});

app.get('/api/auth/me', async (req, res) => {
  if (!req.user) {
    return res.json({ success: true, user: null });
  }
  if (db.pool && db.isDbConnected() && req.user.id) {
    try {
      const uRes = await db.pool.query('SELECT id, username, email, role, avatar_url FROM users WHERE id = $1', [req.user.id]);
      if (uRes.rows.length > 0) {
        return res.json({ success: true, user: formatAuthUser(uRes.rows[0]) });
      }
    } catch (e) {
      console.error('Fetch me error:', e);
      return res.status(503).json({ message: 'Chưa tải được hồ sơ tài khoản.' });
    }
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hiệu lực.' });
  }
  res.json({ success: true, user: formatAuthUser(req.user) });
});

app.put('/api/auth/profile', async function (req, res) {
  if (!req.user || !req.user.id) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để thực hiện.' });
  }
  const name = (req.body.name || req.body.username || '').trim();
  if (!name) {
    return res.status(400).json({ success: false, message: 'Tên không được để trống.' });
  }
  if (db.pool && db.isDbConnected()) {
    try {
      await db.pool.query('UPDATE users SET username = $1 WHERE id = $2', [name, req.user.id]);
    } catch (e) {
      console.error('Update profile error:', e);
    }
  }
  req.user.username = name;
  res.json({ success: true, user: formatAuthUser(req.user) });
});

// ── 2. LESSONS & VOCABULARIES (Multi-Level N5-N1) ──
app.get('/api/lessons', async (req, res) => {
  const level = (req.query.level || 'N5').toUpperCase();

  // Fallback in-memory
  let lessonList = (db.data.lessonList || []).filter(l => l.level === level);
  if (lessonList.length === 0) {
    const allVocabs = (db.data.lessons || []).filter(v => v.level === level);
    const lessonMap = {};
    allVocabs.forEach(v => {
      const lNum = v.lesson_number;
      if (!lessonMap[lNum]) {
        lessonMap[lNum] = {
          id: lNum,
          lesson_number: lNum,
          level: level,
          title: `Bài ${lNum}`,
          description: `Từ vựng cấp độ ${level} Bài ${lNum}`,
          vocab_count: 0
        };
      }
      lessonMap[lNum].vocab_count++;
    });
    lessonList = Object.values(lessonMap).sort((a, b) => a.lesson_number - b.lesson_number);
  }
  res.json(lessonList);
});

app.get('/api/lessons/:id', async (req, res) => {
  const lNum = parseInt(req.params.id);
  const level = (req.query.level || 'N5').toUpperCase();

  const vocabs = (db.data.lessons || []).filter(v => v.lesson_number === lNum && (v.level || 'N5').toUpperCase() === level);
  const lessonObj = (db.data.lessonList || []).find(l => l.lesson_number === lNum && (l.level || 'N5').toUpperCase() === level);

  res.json({
    id: lessonObj?.id || lNum,
    lesson_number: lNum,
    level: level,
    title: lessonObj?.title || `Bài ${lNum}`,
    description: lessonObj?.description || `Toàn bộ ${vocabs.length} từ vựng chuẩn JLPT ${level} Bài ${lNum}`,
    vocab_count: vocabs.length
  });
});

app.get('/api/vocabularies', async (req, res) => {
  const { search, level } = req.query;
  const lesson = req.query.lesson || req.query.lesson_number;
  const upperLevel = level ? level.toUpperCase() : (lesson ? 'N5' : 'ALL');

  // Fallback in-memory
  let result = db.data.lessons || [];
  if (upperLevel && upperLevel !== 'ALL') {
    result = result.filter(v => (v.level || 'N5').toUpperCase() === upperLevel);
  }
  if (lesson && lesson !== 'all') {
    const lNum = parseInt(lesson);
    result = result.filter(v => v.lesson_number === lNum);
  }

  if (search) {
    const q = search.toLowerCase().trim();
    result = result.filter(v => 
      (v.kanji && v.kanji.toLowerCase().includes(q)) ||
      (v.kana && v.kana.toLowerCase().includes(q)) ||
      (v.vietnamese && v.vietnamese.toLowerCase().includes(q)) ||
      (v.clean_vietnamese && v.clean_vietnamese.toLowerCase().includes(q)) ||
      (v.romaji && v.romaji.toLowerCase().includes(q))
    );
  }

  res.json({
    success: true,
    total: result.length,
    data: result
  });
});

// ── 2B. ADVANCED HIGH-GRADE DICTIONARY SEARCH (N5 - N1 Multi-domain Search) ──
app.get('/api/dictionary/search', async (req, res) => {
  const query = (req.query.q || req.query.search || '').trim();
  const level = (req.query.level || 'ALL').toUpperCase();
  const type = (req.query.type || 'all').toLowerCase(); // 'all', 'vocab', 'kanji', 'grammar'
  const limit = Math.min(parseInt(req.query.limit, 10) || 40, 100);

  if (!query) {
    return res.json({
      success: true,
      query: '',
      counts: { total: 0, vocab: 0, kanji: 0, grammar: 0 },
      vocabularies: [],
      kanji: [],
      grammar: []
    });
  }

  const cleanQ = query.toLowerCase();
  const stripVN = function (str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[đĐ]/g, 'd')
      .toLowerCase();
  };
  const plainQuery = stripVN(cleanQ);
  const matchesVietnamese = value => stripVN(value).includes(plainQuery);

  let vocabList = db.data.lessons || [];
  if (level !== 'ALL') {
    vocabList = vocabList.filter(v => (v.level || 'N5').toUpperCase() === level);
  }

  const matchedVocab = (type === 'all' || type === 'vocab') ? vocabList.map(v => {
    const k = (v.kanji || '').toLowerCase();
    const kana = (v.kana || '').toLowerCase();
    const cKana = (v.clean_kana || '').toLowerCase();
    const r = (v.romaji || '').toLowerCase();
    const vi = (v.vietnamese || '').toLowerCase();
    const cVi = (v.clean_vietnamese || '').toLowerCase();

    const isMatch = k.includes(cleanQ) || kana.includes(cleanQ) || cKana.includes(cleanQ) || r.includes(cleanQ) || matchesVietnamese(vi) || matchesVietnamese(cVi);
    if (!isMatch) return null;

    let relevance = 4;
    if (k === cleanQ || cKana === cleanQ || kana === cleanQ || r === cleanQ) relevance = 1;
    else if (k.startsWith(cleanQ) || cKana.startsWith(cleanQ) || kana.startsWith(cleanQ) || r.startsWith(cleanQ)) relevance = 2;
    else if (vi.startsWith(cleanQ) || cVi.startsWith(cleanQ)) relevance = 3;

    return { ...v, relevance };
  }).filter(Boolean).sort((a, b) => a.relevance - b.relevance || a.level.localeCompare(b.level)).slice(0, limit) : [];

  let kanjiList = db.data.kanji || [];
  if (level !== 'ALL') {
    kanjiList = kanjiList.filter(k => (k.level || 'N5').toUpperCase() === level);
  }
  const matchedKanji = (type === 'all' || type === 'kanji') ? kanjiList.filter(k => 
    (k.kanji && k.kanji.includes(query)) ||
    (k.han_viet && matchesVietnamese(k.han_viet)) ||
    (k.onyomi && k.onyomi.toLowerCase().includes(cleanQ)) ||
    (k.kunyomi && k.kunyomi.toLowerCase().includes(cleanQ)) ||
    (k.meaning && matchesVietnamese(k.meaning))
  ).slice(0, 20) : [];

  let grammarList = db.data.grammar || [];
  if (level !== 'ALL') {
    grammarList = grammarList.filter(g => (g.level || 'N5').toUpperCase() === level);
  }
  const matchedGrammar = (type === 'all' || type === 'grammar') ? grammarList.filter(g =>
    (g.title && g.title.toLowerCase().includes(cleanQ)) ||
    (g.structure && g.structure.toLowerCase().includes(cleanQ)) ||
    (g.meaning && matchesVietnamese(g.meaning))
  ).slice(0, 20) : [];

  return res.json({
    success: true,
    query,
    counts: {
      total: matchedVocab.length + matchedKanji.length + matchedGrammar.length,
      vocab: matchedVocab.length,
      kanji: matchedKanji.length,
      grammar: matchedGrammar.length
    },
    vocabularies: matchedVocab,
    kanji: matchedKanji,
    grammar: matchedGrammar
  });
});

// ── 3. KANJI (Multi-Level N5-N1) ──
const { indexKanjiExamples, getKanjiExamples } = require('./services/kanjiExamples');
let kanjiExampleIndex;

app.get('/api/kanji/:character/examples', (req, res) => {
  const { character } = req.params;
  const level = String(req.query.level || 'N5').toUpperCase();
  const entry = db.data.kanji.find(item => item.kanji === character && item.level === level);
  if (!entry) return res.status(404).json({ examples: [] });
  kanjiExampleIndex ||= indexKanjiExamples(db.data.lessons);
  res.json({ examples: getKanjiExamples(kanjiExampleIndex, character, level) });
});

app.get('/api/kanji', async (req, res) => {
  const { search, level = 'N5' } = req.query;
  const upperLevel = level.toUpperCase();

  let result = (db.data.kanji || []).filter(k => (k.level || 'N5').toUpperCase() === upperLevel);
  if (search) {
    const q = search.toLowerCase().trim();
    result = result.filter(k => 
      k.kanji.includes(q) ||
      (k.han_viet && k.han_viet.toLowerCase().includes(q)) ||
      (k.meaning && k.meaning.toLowerCase().includes(q)) ||
      (k.onyomi && k.onyomi.toLowerCase().includes(q)) ||
      (k.kunyomi && k.kunyomi.toLowerCase().includes(q))
    );
  }

  res.json(result);
});

// ── 4. GRAMMAR (Multi-Level N5-N1) ──
app.get('/api/grammar', async (req, res) => {
  const { lesson, level = 'N5' } = req.query;
  const upperLevel = level.toUpperCase();

  let list = (db.data.grammar || []).filter(g => (g.level || 'N5').toUpperCase() === upperLevel);
  if (lesson && lesson !== 'all') {
    const lNum = parseInt(lesson);
    list = list.filter(g => g.lesson_number === lNum);
  }

  res.json({
    success: true,
    total: list.length,
    data: list
  });
});

// ── 5. PARTICLES ──
app.get('/api/particles', async (req, res) => {
  const { level } = req.query;
  const upperLevel = level ? level.toUpperCase() : null;

  if (db.pool && db.isDbConnected()) {
    try {
      let query = 'SELECT * FROM particles';
      const params = [];
      if (upperLevel) {
        if (upperLevel === 'N1') {
          query += " WHERE level IN ('N2', 'N1')";
        } else {
          params.push(upperLevel);
          query += ' WHERE level = $1';
        }
      }
      query += ' ORDER BY id ASC';
      const r = await db.pool.query(query, params);
      if (r.rows.length > 0) {
        return res.json(r.rows);
      }
    } catch (err) {
      console.error('Database particles query error:', err);
    }
  }

  let list = db.data.particles || [];
  if (upperLevel) {
    if (upperLevel === 'N1') {
      list = list.filter(p => p.level === 'N1' || p.level === 'N2');
    } else {
      list = list.filter(p => p.level === upperLevel);
    }
  }
  res.json(list);
});

app.get('/api/particles/exercises', async (req, res) => {
  const { level } = req.query;
  const upperLevel = level ? level.toUpperCase() : null;

  if (db.pool && db.isDbConnected()) {
    try {
      let query = 'SELECT * FROM particle_exercises';
      const params = [];
      if (upperLevel) {
        params.push(upperLevel);
        query += ' WHERE level = $1';
      }
      query += ' ORDER BY id ASC';
      const r = await db.pool.query(query, params);
      if (r.rows.length > 0) {
        return res.json(r.rows);
      }
    } catch (err) {
      console.error('Database particle exercises query error:', err);
    }
  }

  let list = db.data.particleExercises || [];
  if (upperLevel) {
    list = list.filter(p => p.level === upperLevel);
  }
  res.json(list);
});

// ── 6. QUIZ GENERATOR (Multi-Level N5-N1) ──
app.get('/api/quiz/generate', async (req, res) => {
  const { lesson = 'all', count = 10, mode = 'mixed', level = 'N5' } = req.query;
  const numQuestions = Math.min(parseInt(count) || 10, 50);
  const upperLevel = level.toUpperCase();

  let pool = db.data.lessons.filter(v => v.level === upperLevel &&
    (lesson === 'all' || v.lesson_number === Number(lesson)));

  const fullLevelPool = (db.data.lessons || []).filter(v => (v.level || 'N5').toUpperCase() === upperLevel);
  if (pool.length < 4) {
    pool = fullLevelPool.length >= 4 ? fullLevelPool : (db.data.lessons || []);
  }

  const getSafeJpText = (w) => {
    if (!w) return '';
    if (w.kanji && w.kanji !== '-' && w.kanji !== '–' && /[\u4E00-\u9FAF\u3040-\u309F\u30A0-\u30FF]/.test(w.kanji)) {
      return w.kanji.trim();
    }
    return (w.clean_kana || w.kana || '').trim();
  };

  const getSafeViText = (w) => {
    if (!w) return '';
    return (w.clean_vietnamese || w.vietnamese || w.meaning || '').trim();
  };

  const hasRealKanji = (w) => Boolean(w && w.kanji && w.kanji !== '-' && w.kanji !== '–' && /[\u4E00-\u9FAF]/.test(w.kanji) && (w.clean_kana || w.kana));

  // Lọc sạch dữ liệu rỗng; nếu chế độ Kanji thì chỉ lấy từ thực sự có chữ Hán
  let validPool = pool.filter(w => getSafeJpText(w) && getSafeViText(w));
  if (mode === 'kanji_to_reading') {
    const kanjiOnly = validPool.filter(hasRealKanji);
    if (kanjiOnly.length >= Math.min(numQuestions, 4)) {
      validPool = kanjiOnly;
    } else {
      const levelKanji = fullLevelPool.filter(hasRealKanji);
      validPool = levelKanji.length >= 4 ? levelKanji : validPool;
    }
  }

  // Loại bỏ từ trùng lặp mặt chữ
  const dedupMap = new Map();
  for (const w of validPool) {
    const key = getSafeJpText(w) + '|' + getSafeViText(w);
    if (!dedupMap.has(key)) dedupMap.set(key, w);
  }
  const cleanPool = Array.from(dedupMap.values());
  const distractorPool = fullLevelPool.length >= 10 ? fullLevelPool : cleanPool;

  // Shuffle clean pool
  const shuffled = [...cleanPool].sort(() => Math.random() - 0.5);
  const selected = shuffled.slice(0, numQuestions);

  const questions = selected.map((item, idx) => {
    let qMode = mode;
    if (mode === 'mixed') {
      const modes = ['jp_to_vi', 'vi_to_jp'];
      if (hasRealKanji(item)) {
        modes.push('kanji_to_reading');
      }
      qMode = modes[Math.floor(Math.random() * modes.length)];
    } else if (mode === 'kanji_to_reading' && !hasRealKanji(item)) {
      qMode = 'jp_to_vi';
    }

    // Ưu tiên chọn đáp án nhiễu cùng độ dài / cùng cấp độ để đề hay và có tính phân loại cao
    const otherWords = distractorPool
      .filter(w => w.id !== item.id && getSafeJpText(w) !== getSafeJpText(item) && getSafeViText(w) !== getSafeViText(item))
      .sort(() => Math.random() - 0.5);

    let prompt = '';
    let questionText = '';
    let correctAnswer = '';
    let distractors = [];

    if (qMode === 'jp_to_vi') {
      prompt = 'Chọn nghĩa tiếng Việt đúng của từ sau:';
      questionText = getSafeJpText(item);
      correctAnswer = getSafeViText(item);
      distractors = otherWords.map(w => getSafeViText(w)).filter(t => t && t !== correctAnswer);
    } else if (qMode === 'vi_to_jp') {
      prompt = 'Chọn từ tiếng Nhật đúng với nghĩa sau:';
      questionText = getSafeViText(item);
      correctAnswer = getSafeJpText(item);
      distractors = otherWords.map(w => getSafeJpText(w)).filter(t => t && t !== correctAnswer);
    } else {
      prompt = 'Chọn cách đọc đúng của chữ Hán sau:';
      questionText = item.kanji.trim();
      correctAnswer = (item.clean_kana || item.kana || '').trim();
      distractors = otherWords
        .map(w => (w.clean_kana || w.kana || '').trim())
        .filter(t => t && t !== correctAnswer);
    }

    const uniqueDistractors = [...new Set(distractors)].slice(0, 3);
    const options = [correctAnswer, ...uniqueDistractors].sort(() => Math.random() - 0.5);

    const wordMap = new Map();
    wordMap.set(correctAnswer, {
      text: correctAnswer,
      kanji: item.kanji || '',
      kana: item.clean_kana || item.kana || '',
      romaji: item.romaji || ''
    });
    for (const w of otherWords) {
      const text = qMode === 'jp_to_vi' ? getSafeViText(w) : (qMode === 'vi_to_jp' ? getSafeJpText(w) : (w.clean_kana || w.kana));
      if (text && !wordMap.has(text)) {
        wordMap.set(text, {
          text,
          kanji: w.kanji || '',
          kana: w.clean_kana || w.kana || '',
          romaji: w.romaji || ''
        });
      }
    }
    const options_data = options.map(opt => wordMap.get(opt) || { text: opt, kanji: opt, kana: '', romaji: '' });

    const jpDisplay = getSafeJpText(item);
    const kanaDisplay = (item.clean_kana || item.kana || '').trim();
    return {
      id: idx + 1,
      lesson_number: item.lesson_number,
      mode: qMode,
      prompt,
      question: questionText,
      correct_answer: correctAnswer,
      options,
      options_data,
      kanji: item.kanji || '',
      kana: kanaDisplay,
      romaji: item.romaji || '',
      level: upperLevel,
      audio_text: kanaDisplay || jpDisplay,
      explanation: `「${jpDisplay}」 (${kanaDisplay}) nghĩa là "${getSafeViText(item)}".${item.usage_note ? ' ' + item.usage_note : ''}`
    };
  });

  res.json({
    success: true,
    total: questions.length,
    questions
  });
});

// ── 7. PROGRESS & GAMIFICATION (PostgreSQL Multi-Device Cloud Sync) ──
function getLocalDateString(d) {
  try {
    const date = d ? (d instanceof Date ? d : new Date(d)) : new Date();
    if (isNaN(date.getTime())) {
      return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
    }
    return date.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  } catch (err) {
    return new Date().toISOString().slice(0, 10);
  }
}

// Strict Daily Goal Streak Evaluator: chỉ tăng chuỗi khi học đủ target_per_day, bỏ ngày sẽ mất chuỗi
function computeGoalStreak(input, todayStr, yesterdayStr) {
  const safe = (input && typeof input === "object") ? input : {};
  const target = Math.max(1, Math.min(100, parseInt(safe.target_per_day, 10) || 10));
  const dailyCounts = (safe.daily_study_counts && typeof safe.daily_study_counts === "object")
    ? safe.daily_study_counts
    : {};
  const todayWords = parseInt(dailyCounts[todayStr], 10) || 0;
  const yesterdayWords = parseInt(dailyCounts[yesterdayStr], 10) || 0;
  const todayMet = todayWords >= target;
  const yesterdayMet = yesterdayWords >= target;
  const prevStreak = Math.max(0, parseInt(safe.current_streak, 10) || 0);

  let prevCompleted = safe.last_completed_date ? String(safe.last_completed_date).slice(0, 10) : null;
  if (!prevCompleted && safe.last_active_date) {
    const cleanLast = String(safe.last_active_date).slice(0, 10);
    const lastCount = parseInt(dailyCounts[cleanLast], 10) || 0;
    if (lastCount >= target) {
      prevCompleted = cleanLast;
    } else if (cleanLast === yesterdayStr && prevStreak > 0 && Object.keys(dailyCounts).length === 0) {
      prevCompleted = yesterdayStr;
    }
  }

  let nextStreak = prevStreak;
  let nextCompleted = prevCompleted;

  if (todayMet) {
    if (prevCompleted === todayStr) {
      nextStreak = Math.max(1, prevStreak);
      nextCompleted = todayStr;
    } else if (prevCompleted === yesterdayStr) {
      nextStreak = prevStreak + 1;
      nextCompleted = todayStr;
    } else if (yesterdayMet) {
      nextStreak = Math.max(1, prevStreak) + 1;
      nextCompleted = todayStr;
    } else {
      nextStreak = 1;
      nextCompleted = todayStr;
    }
  } else {
    if (prevCompleted === todayStr) {
      if (yesterdayMet) {
        nextStreak = Math.max(1, prevStreak - 1);
        nextCompleted = yesterdayStr;
      } else {
        nextStreak = 0;
        nextCompleted = null;
      }
    } else if (prevCompleted === yesterdayStr) {
      nextStreak = prevStreak;
      nextCompleted = yesterdayStr;
    } else {
      nextStreak = 0;
      nextCompleted = null;
    }
  }

  const nextLongest = Math.max(parseInt(safe.longest_streak, 10) || 0, nextStreak);
  const streakIncreased = todayMet && prevCompleted !== todayStr && nextStreak > prevStreak;

  return {
    current_streak: nextStreak,
    longest_streak: nextLongest,
    today_words_count: todayWords,
    target_per_day: target,
    last_completed_date: nextCompleted,
    last_active_date: nextCompleted,
    target_met: todayMet,
    streak_increased: streakIncreased,
    prev_streak: prevStreak
  };
}

app.get("/api/progress", async (req, res) => {
  if (req.user?.id && db.pool && !db.isDbConnected()) {
    return res.status(503).json({ success: false, message: 'Máy chủ chưa kết nối được dữ liệu tiến độ.' });
  }
  if (req.user && req.user.id && db.pool && db.isDbConnected()) {
    try {
      const statsRes = await db.pool.query(
        "SELECT " +
        "  COUNT(*) as total_studied, " +
        "  COUNT(*) FILTER (WHERE status = 'mastered') as mastered, " +
        "  COUNT(*) FILTER (WHERE status = 'needs_review') as needs_review " +
        "FROM user_progress " +
        "WHERE user_id = $1",
        [req.user.id]
      );
      const row = statsRes.rows[0];
      const studied = parseInt(row.total_studied, 10) || 0;
      const mastered = parseInt(row.mastered, 10) || 0;
      const needsReview = parseInt(row.needs_review, 10) || 0;

      // Fetch all individual word progress rows for account
      const progRes = await db.pool.query(
        'SELECT vocabulary_id, status, TO_CHAR(last_studied_at, \'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"\') as last_studied_at ' +
        "FROM user_progress WHERE user_id = $1",
        [req.user.id]
      );
      const wordProgress = {};
      const historyCounts = {};
      for (let i = 0; i < progRes.rows.length; i++) {
        const r = progRes.rows[i];
        wordProgress[r.vocabulary_id] = {
          status: r.status,
          updated_at: r.last_studied_at
        };
        if (r.last_studied_at) {
          const dStr = r.last_studied_at.slice(0, 10);
          historyCounts[dStr] = (historyCounts[dStr] || 0) + 1;
        }
      }

      // Fetch or init user gamification row
      let gamRes = await db.pool.query(
        "SELECT total_xp, current_streak, longest_streak, today_words_count, " +
        "       TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, " +
        "       level_tier, daily_study_counts, target_per_day " +
        "FROM user_gamification WHERE user_id = $1",
        [req.user.id]
      );
      let userGam = gamRes.rows[0];
      const todayStr = getLocalDateString(new Date());
      const yesterdayStr = getLocalDateString(new Date(Date.now() - 86400000));

      if (!userGam) {
        const initGam = await db.pool.query(
          "INSERT INTO user_gamification (user_id, total_xp, current_streak, longest_streak, today_words_count, last_active_date, level_tier, daily_study_counts, target_per_day) " +
          "VALUES ($1, 0, 0, 0, 0, CURRENT_DATE, 'Tân Thủ N5', $2::jsonb, 10) " +
          "RETURNING total_xp, current_streak, longest_streak, today_words_count, TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, level_tier, daily_study_counts, target_per_day",
          [req.user.id, JSON.stringify(historyCounts)]
        );
        userGam = initGam.rows[0];
      }

      // Merge saved daily_study_counts with historyCounts from user_progress
      const mergedDailyCounts = Object.assign({}, historyCounts);
      if (userGam.daily_study_counts && typeof userGam.daily_study_counts === "object") {
        for (const [k, v] of Object.entries(userGam.daily_study_counts)) {
          mergedDailyCounts[k] = Math.max(mergedDailyCounts[k] || 0, parseInt(v, 10) || 0);
        }
      }

      const evaluated = computeGoalStreak({
        current_streak: userGam.current_streak || 0,
        longest_streak: userGam.longest_streak || 0,
        target_per_day: userGam.target_per_day || 10,
        daily_study_counts: mergedDailyCounts,
        last_active_date: userGam.last_active_date_str
      }, todayStr, yesterdayStr);

      return res.json({
        success: true,
        overall: {
          total_vocabularies: db.data.lessons.length,
          studied_vocabularies: studied,
          mastered_count: mastered,
          needs_review_count: needsReview,
          accuracy_rate: studied > 0 ? Math.round((mastered / studied) * 100) : 0
        },
        gamification: {
          total_xp: userGam.total_xp || 0,
          current_streak: evaluated.current_streak,
          longest_streak: evaluated.longest_streak,
          today_words_count: evaluated.today_words_count,
          last_active_date: evaluated.last_active_date,
          last_completed_date: evaluated.last_completed_date,
          level_tier: userGam.level_tier || 'Tân Thủ N5',
          daily_study_counts: mergedDailyCounts,
          target_per_day: evaluated.target_per_day
        },
        progress: wordProgress
      });
    } catch (err) {
      console.error("Database progress stats error:", err);
      return res.status(503).json({ success: false, message: "Tạm thời không tải được dữ liệu tiến độ." });
    }
  }

  const todayStrMem = getLocalDateString(new Date());
  const yesterdayStrMem = getLocalDateString(new Date(Date.now() - 86400000));
  const evaluatedMem = computeGoalStreak(inMemoryGamification, todayStrMem, yesterdayStrMem);
  inMemoryGamification.current_streak = evaluatedMem.current_streak;
  inMemoryGamification.longest_streak = evaluatedMem.longest_streak;
  inMemoryGamification.today_words_count = evaluatedMem.today_words_count;
  inMemoryGamification.target_per_day = evaluatedMem.target_per_day;
  inMemoryGamification.last_completed_date = evaluatedMem.last_completed_date;
  inMemoryGamification.last_active_date = evaluatedMem.last_active_date;

  const studied = Object.keys(inMemoryProgress).length;
  const mastered = Object.values(inMemoryProgress).filter(function(p) { return p.status === "mastered"; }).length;
  const needsReview = Object.values(inMemoryProgress).filter(function(p) { return p.status === "needs_review"; }).length;

  res.json({
    success: true,
    overall: {
      total_vocabularies: db.data.lessons.length,
      studied_vocabularies: studied,
      mastered_count: mastered,
      needs_review_count: needsReview,
      accuracy_rate: studied > 0 ? Math.round((mastered / studied) * 100) : 0
    },
    gamification: inMemoryGamification,
    progress: inMemoryProgress
  });
});

app.post("/api/progress/tick", async (req, res) => {
  const { vocabId, status, xp = 10 } = req.body || {};
  const xpAmount = Math.max(0, Math.min(100, Number.parseInt(xp, 10) || 10));
  const todayStr = getLocalDateString(new Date());
  const yesterdayStr = getLocalDateString(new Date(Date.now() - 86400000));
  const idNum = parseInt(vocabId, 10);

  if (req.user && req.user.id && db.pool && db.isDbConnected()) {
    try {
      const result = await withProgressTransaction(req.user.id, async client => {
        if (idNum && status) {
          await client.query(
            "INSERT INTO user_progress (user_id, vocabulary_id, status, last_studied_at) " +
            "VALUES ($1, $2, $3, NOW()) " +
            "ON CONFLICT (user_id, vocabulary_id) " +
            "DO UPDATE SET status = EXCLUDED.status, last_studied_at = NOW()",
            [req.user.id, idNum, status]
          );
        }

        // Fetch or insert gamification row
        let gamRes = await client.query(
          "SELECT total_xp, current_streak, longest_streak, today_words_count, " +
          "       TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, " +
          "       level_tier, daily_study_counts, target_per_day " +
          "FROM user_gamification WHERE user_id = $1",
          [req.user.id]
        );
        let g = gamRes.rows[0];
        const dailyCounts = (g && g.daily_study_counts && typeof g.daily_study_counts === "object")
          ? Object.assign({}, g.daily_study_counts)
          : {};
        dailyCounts[todayStr] = (dailyCounts[todayStr] || 0) + 1;
        const todayWords = dailyCounts[todayStr];

        let streakIncreased = false;
        let prevStreakVal = 0;

        if (!g) {
          const evalInit = computeGoalStreak({
            current_streak: 0,
            longest_streak: 0,
            target_per_day: 10,
            daily_study_counts: dailyCounts,
            last_active_date: null
          }, todayStr, yesterdayStr);
          streakIncreased = evalInit.streak_increased;
          prevStreakVal = evalInit.prev_streak;
          const initXp = xpAmount + (streakIncreased ? 25 : 0);
          const init = await client.query(
            "INSERT INTO user_gamification (user_id, total_xp, current_streak, longest_streak, today_words_count, last_active_date, level_tier, daily_study_counts, target_per_day) " +
            "VALUES ($1, $2, $3, $4, $5, $6, 'Tân Thủ N5', $7::jsonb, 10) " +
            "RETURNING total_xp, current_streak, longest_streak, today_words_count, TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, level_tier, daily_study_counts, target_per_day",
            [req.user.id, initXp, evalInit.current_streak, evalInit.longest_streak, todayWords, evalInit.last_completed_date, JSON.stringify(dailyCounts)]
          );
          g = init.rows[0];
        } else {
          const evalDb = computeGoalStreak({
            current_streak: g.current_streak || 0,
            longest_streak: g.longest_streak || 0,
            target_per_day: g.target_per_day || 10,
            daily_study_counts: dailyCounts,
            last_active_date: g.last_active_date_str
          }, todayStr, yesterdayStr);
          streakIncreased = evalDb.streak_increased;
          prevStreakVal = evalDb.prev_streak;
          const newTotalXp = (g.total_xp || 0) + xpAmount + (streakIncreased ? 25 : 0);

          const updatedGam = await client.query(
            "UPDATE user_gamification " +
            "SET total_xp = $1, current_streak = $2, longest_streak = $3, today_words_count = $4, " +
            "    last_active_date = $5, daily_study_counts = $6::jsonb, updated_at = NOW() " +
            "WHERE user_id = $7 " +
            "RETURNING total_xp, current_streak, longest_streak, today_words_count, TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, level_tier, daily_study_counts, target_per_day",
            [newTotalXp, evalDb.current_streak, evalDb.longest_streak, todayWords, evalDb.last_completed_date, JSON.stringify(dailyCounts), req.user.id]
          );
          g = updatedGam.rows[0];
        }

        return {
          success: true,
          streak_increased: streakIncreased,
          prev_streak: prevStreakVal,
          gamification: {
            total_xp: g.total_xp,
            current_streak: g.current_streak,
            longest_streak: g.longest_streak,
            today_words_count: g.today_words_count,
            last_active_date: g.last_active_date_str || null,
            last_completed_date: g.last_active_date_str || null,
            level_tier: g.level_tier,
            daily_study_counts: dailyCounts,
            target_per_day: g.target_per_day || 10
          }
        };
      });
      return res.json(result);
    } catch (err) {
      console.error("Database tick progress error:", err);
    }
  }

  if (process.env.NODE_ENV === 'production' && req.user?.id) {
    return res.status(503).json({ success: false, message: 'Chưa lưu được tiến độ. Vui lòng thử lại.' });
  }

  if (vocabId) {
    inMemoryProgress[vocabId] = {
      status: status,
      updated_at: new Date().toISOString()
    };
  }

  inMemoryGamification.daily_study_counts = inMemoryGamification.daily_study_counts || {};
  inMemoryGamification.daily_study_counts[todayStr] = (inMemoryGamification.daily_study_counts[todayStr] || 0) + 1;
  const evalMemTick = computeGoalStreak(inMemoryGamification, todayStr, yesterdayStr);
  inMemoryGamification.total_xp = (inMemoryGamification.total_xp || 0) + xpAmount + (evalMemTick.streak_increased ? 25 : 0);
  inMemoryGamification.today_words_count = evalMemTick.today_words_count;
  inMemoryGamification.current_streak = evalMemTick.current_streak;
  inMemoryGamification.longest_streak = evalMemTick.longest_streak;
  inMemoryGamification.last_completed_date = evalMemTick.last_completed_date;
  inMemoryGamification.last_active_date = evalMemTick.last_active_date;
  inMemoryGamification.target_per_day = evalMemTick.target_per_day;

  res.json({
    success: true,
    streak_increased: evalMemTick.streak_increased,
    prev_streak: evalMemTick.prev_streak,
    gamification: inMemoryGamification
  });
});

// Target Per Day Update API
app.post("/api/progress/target", async function (req, res) {
  const target = Math.max(1, Math.min(100, parseInt(req.body?.target, 10) || 10));
  const todayStr = getLocalDateString(new Date());
  const yesterdayStr = getLocalDateString(new Date(Date.now() - 86400000));
  if (req.user && req.user.id && db.pool && db.isDbConnected()) {
    try {
      const result = await withProgressTransaction(req.user.id, async client => {
        const gamRes = await client.query(
          "SELECT total_xp, current_streak, longest_streak, today_words_count, " +
          "       TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, " +
          "       daily_study_counts, target_per_day " +
          "FROM user_gamification WHERE user_id = $1",
          [req.user.id]
        );
        const row = gamRes.rows[0] || {};
        const evalT = computeGoalStreak({
          current_streak: row.current_streak || 0,
          longest_streak: row.longest_streak || 0,
          target_per_day: target,
          daily_study_counts: row.daily_study_counts || {},
          last_active_date: row.last_active_date_str || null
        }, todayStr, yesterdayStr);
        await client.query(
          "INSERT INTO user_gamification (user_id, target_per_day, current_streak, longest_streak, last_active_date, updated_at) " +
          "VALUES ($1, $2, $3, $4, $5, NOW()) " +
          "ON CONFLICT (user_id) DO UPDATE SET target_per_day = EXCLUDED.target_per_day, current_streak = EXCLUDED.current_streak, longest_streak = EXCLUDED.longest_streak, last_active_date = EXCLUDED.last_active_date, updated_at = NOW()",
          [req.user.id, target, evalT.current_streak, evalT.longest_streak, evalT.last_completed_date]
        );
        return { success: true, target_per_day: target, gamification: { ...row, ...evalT, target_per_day: target } };
      });
      return res.json(result);
    } catch (err) {
      console.error("Update target error:", err);
    }
  }
  if (process.env.NODE_ENV === 'production' && req.user?.id) {
    return res.status(503).json({ success: false, message: 'Chưa lưu được mục tiêu học.' });
  }
  inMemoryGamification.target_per_day = target;
  const evalMemT = computeGoalStreak(inMemoryGamification, todayStr, yesterdayStr);
  inMemoryGamification.current_streak = evalMemT.current_streak;
  inMemoryGamification.longest_streak = evalMemT.longest_streak;
  inMemoryGamification.last_completed_date = evalMemT.last_completed_date;
  inMemoryGamification.last_active_date = evalMemT.last_active_date;
  res.json({ success: true, target_per_day: target, gamification: inMemoryGamification });
});

// Full Multi-Device Bidirectional Progress Synchronization API
app.post("/api/progress/sync", async (req, res) => {
  const { progress = {}, gamification = {} } = req.body || {};
  if (!progress || typeof progress !== 'object' || Array.isArray(progress) || !gamification || typeof gamification !== 'object' || Array.isArray(gamification)) {
    return res.status(400).json({ success: false, message: 'Tiến độ không đúng định dạng.' });
  }
  if (process.env.NODE_ENV === 'production' && req.user?.id && !db.isDbConnected()) {
    return res.status(503).json({ success: false, message: 'Chưa đồng bộ được tiến độ. Vui lòng thử lại.' });
  }
  if (!req.user || !req.user.id || !db.pool || !db.isDbConnected()) {
    return res.json({
      success: true,
      message: "Khách vãng lai lưu bộ nhớ cục bộ",
      progress: inMemoryProgress,
      gamification: inMemoryGamification
    });
  }

  const todayStr = getLocalDateString(new Date());

  try {
    const result = await withProgressTransaction(req.user.id, async client => {
      await mergeVocabularyProgress(client, req.user.id, progress);

      const clientXp = parseInt(gamification.total_xp, 10) || 0;
      const clientStreak = parseInt(gamification.current_streak, 10) || 0;
      const clientLongest = parseInt(gamification.longest_streak, 10) || 0;
      const clientDailyCounts = (gamification.daily_study_counts && typeof gamification.daily_study_counts === "object")
        ? gamification.daily_study_counts
        : {};

      // Get current cloud gamification
      const currentGamRes = await client.query(
        "SELECT total_xp, current_streak, longest_streak, today_words_count, " +
        "       TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, " +
        "       daily_study_counts, level_tier, target_per_day " +
        "FROM user_gamification WHERE user_id = $1",
        [req.user.id]
      );

      let existingGam = currentGamRes.rows[0];
      const serverDailyCounts = (existingGam && existingGam.daily_study_counts && typeof existingGam.daily_study_counts === "object")
        ? existingGam.daily_study_counts
        : {};

      // Merge daily counts
      const mergedDailyCounts = Object.assign({}, serverDailyCounts);
      for (const [d, count] of Object.entries(clientDailyCounts)) {
        mergedDailyCounts[d] = Math.max(mergedDailyCounts[d] || 0, parseInt(count, 10) || 0);
      }
      const todayWords = mergedDailyCounts[todayStr] || 0;

      const mergedXp = Math.max(existingGam ? (existingGam.total_xp || 0) : 0, clientXp);
      const mergedStreak = Math.max(existingGam ? (existingGam.current_streak || 0) : 0, clientStreak);
      const mergedLongest = Math.max(existingGam ? (existingGam.longest_streak || 0) : 0, clientLongest, mergedStreak);

      const clientTarget = Math.max(1, Math.min(100, parseInt(gamification.target_per_day, 10) || (existingGam && existingGam.target_per_day) || 10));
      const yesterdayStrSync = getLocalDateString(new Date(Date.now() - 86400000));
      const evalSync = computeGoalStreak({
        current_streak: mergedStreak,
        longest_streak: mergedLongest,
        target_per_day: clientTarget,
        daily_study_counts: mergedDailyCounts,
        last_completed_date: gamification.last_completed_date || (existingGam && existingGam.last_active_date_str) || null,
        last_active_date: (existingGam && existingGam.last_active_date_str) || gamification.last_active_date || null
      }, todayStr, yesterdayStrSync);

      await client.query(
        "INSERT INTO user_gamification (user_id, total_xp, current_streak, longest_streak, today_words_count, last_active_date, level_tier, daily_study_counts, target_per_day) " +
        "VALUES ($1, $2, $3, $4, $5, $6, 'Tân Thủ N5', $7::jsonb, $8) " +
        "ON CONFLICT (user_id) " +
        "DO UPDATE SET " +
        "  total_xp = GREATEST(user_gamification.total_xp, EXCLUDED.total_xp), " +
        "  current_streak = EXCLUDED.current_streak, " +
        "  longest_streak = GREATEST(user_gamification.longest_streak, EXCLUDED.longest_streak), " +
        "  today_words_count = EXCLUDED.today_words_count, " +
        "  daily_study_counts = EXCLUDED.daily_study_counts, " +
        "  target_per_day = EXCLUDED.target_per_day, " +
        "  last_active_date = EXCLUDED.last_active_date, " +
        "  updated_at = NOW()",
        [req.user.id, mergedXp, evalSync.current_streak, evalSync.longest_streak, todayWords, evalSync.last_completed_date, JSON.stringify(mergedDailyCounts), clientTarget]
      );

      // Retrieve final authoritative state
      const progRes = await client.query(
        'SELECT vocabulary_id, status, TO_CHAR(last_studied_at, \'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"\') as last_studied_at ' +
        "FROM user_progress WHERE user_id = $1",
        [req.user.id]
      );
      const unifiedProgress = {};
      for (let i = 0; i < progRes.rows.length; i++) {
        const r = progRes.rows[i];
        unifiedProgress[r.vocabulary_id] = { status: r.status, updated_at: r.last_studied_at };
      }

      const gamRes = await client.query(
        "SELECT total_xp, current_streak, longest_streak, today_words_count, " +
        "       TO_CHAR(last_active_date, 'YYYY-MM-DD') as last_active_date_str, " +
        "       level_tier, daily_study_counts, target_per_day " +
        "FROM user_gamification WHERE user_id = $1",
        [req.user.id]
      );
      const g = gamRes.rows[0] || {};

      const statsRes = await client.query(
        "SELECT " +
        "  COUNT(*) as total_studied, " +
        "  COUNT(*) FILTER (WHERE status = 'mastered') as mastered, " +
        "  COUNT(*) FILTER (WHERE status = 'needs_review') as needs_review " +
        "FROM user_progress WHERE user_id = $1",
        [req.user.id]
      );
      const stRow = statsRes.rows[0];

      return {
        success: true,
        message: "Đồng bộ tiến độ đám mây thành công",
        overall: {
          total_vocabularies: db.data.lessons.length,
          studied_vocabularies: parseInt(stRow.total_studied, 10) || 0,
          mastered_count: parseInt(stRow.mastered, 10) || 0,
          needs_review_count: parseInt(stRow.needs_review, 10) || 0,
          accuracy_rate: stRow.total_studied > 0 ? Math.round((stRow.mastered / stRow.total_studied) * 100) : 0
        },
        gamification: {
          total_xp: g.total_xp || 0,
          current_streak: g.current_streak || 0,
          longest_streak: g.longest_streak || 0,
          today_words_count: g.today_words_count || 0,
          last_active_date: g.last_active_date_str || todayStr,
          level_tier: g.level_tier || "Tân Thủ N5",
          daily_study_counts: g.daily_study_counts || mergedDailyCounts,
          target_per_day: g.target_per_day || 10
        },
        progress: unifiedProgress
      };
    });
    return res.json(result);
  } catch (err) {
    console.error("Sync progress db error:", err);
    return res.status(500).json({ success: false, message: "Lỗi đồng bộ đám mây" });
  }
});
// ── 8. SERVER-AUTHORITATIVE SUBSCRIPTION, AI QUOTA & SEPAY VIETQR BILLING ──
const inMemoryBillingOrders = [];
const inMemorySubscriptions = {};
const processedSepayTxIds = new Set();
const couponOverrides = Object.create(null);
const planOverrides = Object.create(null);
const billingStorageConfigured = process.env.NODE_ENV !== 'production' || Boolean(process.env.BILLING_SNAPSHOT_PATH?.trim());
const billingSnapshotPath = process.env.BILLING_SNAPSHOT_PATH?.trim() || path.join(__dirname, 'runtime', 'billing.json');

function billingSnapshot() {
  return { orders: inMemoryBillingOrders, subscriptions: inMemorySubscriptions, transactions: [...processedSepayTxIds], couponOverrides, planOverrides };
}

function restoreBillingSnapshot(snapshot) {
  if (!Array.isArray(snapshot.orders) || !Array.isArray(snapshot.transactions) || !snapshot.subscriptions ||
      Array.isArray(snapshot.subscriptions) || typeof snapshot.subscriptions !== 'object') throw Error('Invalid billing snapshot');
  inMemoryBillingOrders.splice(0, inMemoryBillingOrders.length, ...snapshot.orders);
  for (const key of Object.keys(inMemorySubscriptions)) delete inMemorySubscriptions[key];
  Object.assign(inMemorySubscriptions, snapshot.subscriptions);
  processedSepayTxIds.clear();
  snapshot.transactions.forEach(id => processedSepayTxIds.add(id));
  for (const key of Object.keys(couponOverrides)) delete couponOverrides[key];
  Object.assign(couponOverrides, snapshot.couponOverrides || {});
  for (const id of Object.keys(planOverrides)) delete planOverrides[id];
  for (const [id, plan] of Object.entries(DEFAULT_BILLING_PLANS)) {
    if (snapshot.planOverrides?.[id]) planOverrides[id] = snapshot.planOverrides[id];
    BILLING_PLANS[id] = { ...plan, ...planOverrides[id] };
  }
}


function persistBillingChange(change) {
  if (!billingStorageConfigured) return false;
  const before = JSON.parse(JSON.stringify(billingSnapshot()));
  const tempPath = billingSnapshotPath + '.tmp';
  try {
    change();
    fs.mkdirSync(path.dirname(billingSnapshotPath), { recursive: true });
    fs.writeFileSync(tempPath, JSON.stringify(billingSnapshot()), { mode: 0o600 });
    fs.renameSync(tempPath, billingSnapshotPath);
    return true;
  } catch (error) {
    restoreBillingSnapshot(before);
    console.error('[Billing storage]', error.code || error.name);
    return false;
  }
}


const DEFAULT_BILLING_PLANS = {
  free: { id: 'free', name: 'Miễn phí', price: 0, durationDays: null, aiAnalysisWeekly: 3, aiChatWeekly: 15, jlptLimit: 2 },
  plus_29k: { id: 'plus_29k', name: 'Cơ bản', price: 29000, durationDays: 30, aiAnalysisWeekly: 30, aiChatWeekly: 70, jlptLimit: 5 },
  pro_59k: { id: 'pro_59k', name: 'Pro', price: 59000, durationDays: 30, aiAnalysisWeekly: 80, aiChatWeekly: 135, jlptLimit: 999 },
  yearly: { id: 'yearly', name: 'Pro Năm', price: 499000, durationDays: 365, aiAnalysisWeekly: 80, aiChatWeekly: 135, jlptLimit: 999 },
  lifetime: { id: 'lifetime', name: 'Vĩnh viễn', price: 1190000, durationDays: null, aiAnalysisWeekly: 160, aiChatWeekly: 260, jlptLimit: 999 }
};
const BILLING_PLANS = { ...DEFAULT_BILLING_PLANS };
try {
  restoreBillingSnapshot(JSON.parse(fs.readFileSync(billingSnapshotPath, 'utf8')));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}


// Cấu hình mã giảm giá tập trung phía server — bắt buộc có ngày hết hạn, KHÔNG có mã miễn phí 100%
const BILLING_COUPONS = {
  HYPER10: { code: 'HYPER10', percent: 10, expiresAt: '2026-12-31T23:59:59+07:00', label: 'Giảm 10% chào mừng học viên HYPER' },
  JLPT20: { code: 'JLPT20', percent: 20, expiresAt: '2026-12-31T23:59:59+07:00', label: 'Giảm 20% mùa luyện thi JLPT' },
  SINHVIEN30: { code: 'SINHVIEN30', percent: 30, expiresAt: '2026-12-31T23:59:59+07:00', label: 'Ưu đãi 30% dành cho Học sinh & Sinh viên' },
  NEWYEAR25: { code: 'NEWYEAR25', percent: 25, expiresAt: '2026-12-25T23:59:59+07:00', label: 'Ưu đãi 25% đặc biệt cuối năm' }
};

function getServerWeekKey() {
  const now = new Date(Date.now() + 7 * 3600000);
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return d.getUTCFullYear() + '-W' + String(weekNo).padStart(2, '0');
}

function getCallerUserKey(req) {
  if (req.user && (req.user.id || req.user.email)) {
    return 'u:' + String(req.user.id || req.user.email).toLowerCase();
  }
  const ip = req.ip || 'guest';
  return 'ip:' + ip;
}

function getAiQuotaIdentity(req, res, userKey) {
  return userKey.startsWith('u:') ? userKey : guestQuotaKeys(req, res);
}

function getActiveServerSubscription(userKey) {
  if (!userKey || !userKey.startsWith('u:')) {
    return { planId: 'free', activatedAt: null, expiresAt: null, orderCode: null };
  }
  const sub = inMemorySubscriptions[userKey];
  if (!sub || !BILLING_PLANS[sub.planId]) {
    return { planId: 'free', activatedAt: null, expiresAt: null, orderCode: null };
  }
  if (sub.expiresAt && new Date(sub.expiresAt).getTime() < Date.now()) {
    delete inMemorySubscriptions[userKey];
    return { planId: 'free', activatedAt: null, expiresAt: null, orderCode: null };
  }
  return sub;
}

function getBillingCoupons() {
  return Object.assign(Object.create(null), BILLING_COUPONS, couponOverrides);
}

function couponUsage(code, replaceForUser, now = Date.now()) {
  let paid = 0;
  let held = 0;
  for (const order of inMemoryBillingOrders) {
    if (order.coupon !== code) continue;
    if (order.status === 'paid') paid += 1;
    else if (order.status === 'pending' && order.userKey !== replaceForUser &&
      Date.parse(order.expiresAt) >= now) held += 1;
  }
  return { paid, held };
}

function isPaidPlan(id) {
  return typeof id === 'string' && Object.hasOwn(BILLING_PLANS, id) && BILLING_PLANS[id].price > 0;
}

function validateServerCoupon(rawCode, replaceForUser, planId) {
  const clean = stripHtmlTags(rawCode || '').toUpperCase();
  if (!clean) return { valid: false, message: 'Vui lòng nhập mã giảm giá.' };
  const found = getBillingCoupons()[clean];
  if (!found) return { valid: false, message: 'Mã giảm giá không tồn tại.' };
  if (found.deleted || found.enabled === false) return { valid: false, message: 'Mã giảm giá đã được tắt.' };
  if (found.expiresAt && new Date(found.expiresAt).getTime() < Date.now()) {
    return { valid: false, expired: true, message: 'Mã giảm giá ' + found.code + ' đã hết hạn sử dụng.' };
  }
  if (planId !== undefined && (!isPaidPlan(planId) ||
      (found.planIds?.length && !found.planIds.includes(planId)))) {
    return { valid: false, message: 'Mã giảm giá không áp dụng cho gói này.' };
  }
  if (found.maxUses != null) {
    const { paid, held } = couponUsage(found.code, replaceForUser);
    if (paid + held >= found.maxUses) return { valid: false, message: 'Mã giảm giá đã hết lượt sử dụng.' };
  }
  return { valid: true, coupon: found };
}

function getSepayBankConfig() {
  return {
    bankCode: process.env.SEPAY_BANK_CODE || 'TPBank',
    accountNumber: process.env.SEPAY_ACCOUNT_NUMBER || '',
    accountName: process.env.SEPAY_ACCOUNT_NAME || ''
  };
}

function buildSepayQrUrl(amount, orderCode) {
  const cfg = getSepayBankConfig();
  return (
    'https://qr.sepay.vn/img?acc=' +
    encodeURIComponent(cfg.accountNumber) +
    '&bank=' +
    encodeURIComponent(cfg.bankCode) +
    '&amount=' +
    encodeURIComponent(String(amount)) +
    '&des=' +
    encodeURIComponent(orderCode) +
    '&template=compact'
  );
}

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const importedExamDir = path.join(__dirname, 'data', 'imported-exams');
const importedExamId = /^JLPT_N[1-5]_DE_(0[1-9]|10)$/;

function signExamMedia(id, expires) {
  return crypto.createHmac('sha256', JWT_SECRET).update(`imported-exam:${id}:${expires}`).digest('hex');
}

app.get('/api/imported-exams/:id', (req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const { id } = req.params;
  const match = importedExamId.exec(id);
  if (!match) return res.status(404).json({ success: false });
  const subscription = getActiveServerSubscription(getCallerUserKey(req));
  const plan = BILLING_PLANS[subscription.planId] || BILLING_PLANS.free;
  if (Number(match[1]) > plan.jlptLimit) return res.status(403).json({ success: false });
  fs.readFile(path.join(importedExamDir, id, 'exam.json'), 'utf8', (error, data) => {
    if (error?.code === 'ENOENT') return res.status(404).json({ success: false });
    if (error) return next(error);
    try {
      const expires = Math.floor(Date.now() / 1000) + 4 * 60 * 60;
      const mediaQuery = new URLSearchParams({ expires: String(expires), grant: signExamMedia(id, expires) });
      return res.json({ ...JSON.parse(data), mediaQuery: mediaQuery.toString() });
    } catch (parseError) {
      return next(parseError);
    }
  });
});

app.get('/api/imported-exams/:id/:kind/:file', (req, res, next) => {
  const { id, kind, file } = req.params;
  if (!importedExamId.test(id) ||
      !(kind === 'audio' && /^[a-z0-9_-]+\.mp3$/i.test(file) || kind === 'images' && /^[a-z0-9_-]+\.png$/i.test(file))) {
    return res.status(404).end();
  }
  const { expires, grant } = req.query;
  if (!/^\d{10}$/.test(expires || '') || !/^[a-f0-9]{64}$/.test(grant || '') ||
      Number(expires) <= Date.now() / 1000 || !timingSafeCompare(grant, signExamMedia(id, expires))) {
    return res.status(403).end();
  }
  res.setHeader('Cache-Control', 'private, no-store');
  res.sendFile(path.join(importedExamDir, id, kind, file), { cacheControl: false }, error => {
    if (error?.status === 404 && !res.headersSent) return res.status(404).end();
    if (error) next(error);
  });
});

// ── AI ASSISTANT ENDPOINT (BẮT BUỘC KIỂM TRA HẠN MỨC TUẦN PHÍA SERVER — CHỐNG BUFF LẬU) ──
app.post('/api/ai/query', async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const input = normalizeAiRequest(req.body);
  if (!input) return res.status(400).json({ success: false, message: 'Kiểm tra nội dung và độ dài câu hỏi.' });
  if (isExplicitlyOffTopic(input)) {
    const reply = 'Sensei hỗ trợ học tiếng Nhật và ôn JLPT. Bạn muốn hỏi về từ vựng, ngữ pháp hay một câu cụ thể?';
    return res.json({ success: true, data: { reply, explanation: reply, answer: reply, aiGenerated: false } });
  }
  if (activeAiRequests >= 8) {
    res.setHeader('Retry-After', '5');
    return res.status(503).json({ success: false, message: 'Sensei đang bận. Hãy thử lại sau vài giây.' });
  }

  activeAiRequests += 1;
  try {
    const userKey = getCallerUserKey(req);
    const plan = BILLING_PLANS[getActiveServerSubscription(userKey).planId] || BILLING_PLANS.free;
    const { kind } = input;
    const limit = kind === 'chat' ? plan.aiChatWeekly : plan.aiAnalysisWeekly;
    const week = getServerWeekKey();
    let reservation;
    try {
      reservation = await reserveUsage(getAiQuotaIdentity(req, res, userKey), week, kind, limit);
    } catch (error) {
      console.warn('[AI quota]', error.code || error.name);
      if (userKey.startsWith('u:')) return res.json(generateStudyFallback(input));
      return res.status(503).json({ success: false, message: 'Chưa xác minh được lượt AI. Vui lòng thử lại sau.' });
    }
    const { allowed, usage } = reservation;
    const quota = {
      planId: plan.id,
      week: usage.week,
      chatUsed: usage.chat,
      chatLimit: plan.aiChatWeekly,
      analysisUsed: usage.analysis,
      analysisLimit: plan.aiAnalysisWeekly
    };
    if (!allowed) {
      const message = 'Bạn đã dùng hết lượt ' + (kind === 'chat' ? 'chat' : 'phân tích') + ' AI trong tuần.';
      return res.json({
        success: true, quotaExceeded: true, quota,
        data: { reply: message, explanation: message, answer: message, aiGenerated: false }
      });
    }

    const response = await generateAiResponse(input);
    res.json({ ...response, quota });
  } catch (error) {
    console.error('[AI query]', error.code || error.name);
    res.status(503).json({ success: false, message: 'Sensei đang tạm gián đoạn. Hãy thử lại sau.' });
  } finally {
    activeAiRequests -= 1;
  }
});

// Lấy trạng thái gói, hạn mức tuần & lịch sử đơn hàng chuẩn từ server
function publicOrder(order) {
  const { userKey, sepayTxId, ...details } = order;
  return details;
}

function publicCoupon(coupon) {
  const { code, percent, label, expiresAt, planIds = [] } = coupon;
  return { code, percent, label, expiresAt, planIds };
}

app.get('/api/billing/status', async (req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-store');
  try {
    const userKey = getCallerUserKey(req);
    const subscription = getActiveServerSubscription(userKey);
    const plan = BILLING_PLANS[subscription.planId] || BILLING_PLANS.free;
    let usage = null;
    try {
      usage = await readUsage(getAiQuotaIdentity(req, res, userKey), getServerWeekKey());
    } catch (error) {
      console.warn('[Billing quota]', error.code || error.name);
    }
    const coupons = Object.keys(BILLING_COUPONS)
      .map(code => validateServerCoupon(code, userKey))
      .filter(check => check.valid)
      .map(({ coupon }) => publicCoupon(coupon));
    const authenticated = userKey.startsWith('u:');
    const orders = authenticated
      ? inMemoryBillingOrders.filter(order => order.userKey === userKey && order.status === 'paid').slice(0, 20)
        .map(publicOrder)
      : [];
    res.json({ success: true, authenticated, subscription, plan, plans: Object.values(BILLING_PLANS), usage, coupons, orders });
  } catch (error) {
    next(error);
  }
});

// Kiểm tra mã giảm giá phía server (có kiểm tra hạn dùng)
app.post('/api/billing/validate-coupon', writeRateLimit, (req, res) => {
  const { code, planId } = req.body || {};
  const check = validateServerCoupon(code, getCallerUserKey(req), planId);
  if (!check.valid) {
    return res.status(400).json({ success: false, message: check.message, expired: Boolean(check.expired) });
  }
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ success: true, coupon: publicCoupon(check.coupon) });
});

// Tạo đơn thanh toán VietQR TPBank — BẮT BUỘC ĐĂNG NHẬP TÀI KHOẢN
app.post('/api/billing/create-order', writeRateLimit, (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!req.user || (!req.user.id && !req.user.email)) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập tài khoản trước khi mua gói nâng cấp.' });
  }
  const { planId, coupon } = req.body || {};
  if (!isPaidPlan(planId)) {
    return res.status(400).json({ success: false, message: 'Gói nâng cấp không hợp lệ.' });
  }

  const bank = getSepayBankConfig();
  if (!billingStorageConfigured || !bank.accountNumber || !bank.accountName) {
    return res.status(503).json({ success: false, message: 'Thanh toán chuyển khoản tạm thời chưa khả dụng.' });
  }
  const plan = BILLING_PLANS[planId];
  let appliedCoupon = null;
  if (coupon && String(coupon).trim()) {
    const check = validateServerCoupon(coupon, getCallerUserKey(req), planId);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.message });
    }
    appliedCoupon = check.coupon;
  }

  const basePrice = plan.price;
  const discountAmount = appliedCoupon ? Math.round((basePrice * appliedCoupon.percent) / 100) : 0;
  // Bảo vệ tối thiểu 1.000đ để không bao giờ có đơn 0đ kích hoạt lậu
  const finalPrice = Math.max(1000, basePrice - discountAmount);

  const userKey = getCallerUserKey(req);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 15 * 60 * 1000); // Đơn QR có hiệu lực 15 phút
  let orderCode;
  do {
    orderCode = 'HYPER' + crypto.randomInt(10000000, 100000000);
  } while (inMemoryBillingOrders.some(order => order.orderCode === orderCode));

  // Hủy các đơn pending cũ cùng user để chống spam đơn rác
  const order = {
    orderCode,
    userKey,
    userEmail: req.user.email || '',
    planId: plan.id,
    planName: plan.name,
    basePrice,
    discountAmount,
    amount: finalPrice,
    coupon: appliedCoupon ? appliedCoupon.code : null,
    method: 'sepay_vietqr',
    status: 'pending',
    createdAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    paidAt: null
  };
  if (!persistBillingChange(() => {
    inMemoryBillingOrders.forEach((o) => {
      if (o.userKey === userKey && o.status === 'pending') {
        o.status = 'cancelled';
      }
    });
    inMemoryBillingOrders.unshift(order);
  })) return res.status(503).json({ success: false, message: 'Chưa lưu được đơn hàng. Vui lòng thử lại.' });

  res.json({
    success: true,
    order: publicOrder(order),
    bank,
    qrUrl: buildSepayQrUrl(finalPrice, orderCode)
  });
});

// Kiểm tra trạng thái đơn hàng (bắt buộc đăng nhập & đúng chủ đơn — chống IDOR)
app.get('/api/billing/order/:orderCode', (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!req.user || (!req.user.id && !req.user.email)) {
    return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập.' });
  }
  const userKey = getCallerUserKey(req);
  const code = stripHtmlTags(req.params.orderCode || '').toUpperCase();
  const order = inMemoryBillingOrders.find((o) => o.orderCode.toUpperCase() === code && o.userKey === userKey);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
  }
  if (order.status === 'pending' && order.expiresAt && new Date(order.expiresAt).getTime() < Date.now()) {
    order.status = 'expired';
  }
  res.json({
    success: true,
    order: publicOrder(order),
    paid: order.status === 'paid',
    expired: order.status === 'expired'
  });
});

// SePay Webhook chính thức — CỔNG DUY NHẤT ĐƯỢC PHÉP KÍCH HOẠT GÓI SAU KHI NHẬN TIỀN THẬT
app.post('/api/billing/sepay-webhook', (req, res) => {
  const expectedKey = process.env.SEPAY_WEBHOOK_API_KEY;
  if (!expectedKey) {
    return res.status(503).json({ success: false, message: 'Webhook secret not configured.' });
  }
  const authHeader = String(req.headers['authorization'] || req.headers['x-api-key'] || '').trim();
  const token = authHeader.replace(/^Apikey\s+/i, '').replace(/^Bearer\s+/i, '').trim();
  if (!token || !timingSafeCompare(token, expectedKey)) {
    return res.status(401).json({ success: false, message: 'Invalid SePay webhook API key.' });
  }

  const body = req.body || {};
  const txId = String(body.id || body.referenceCode || '').trim();
  if (txId && processedSepayTxIds.has(txId)) {
    return res.status(200).json({ success: true, duplicate: true });
  }

  const transferType = String(body.transferType || '').toLowerCase();
  const transferAmount = Number(body.transferAmount || 0);
  const contentText = (String(body.content || '') + ' ' + String(body.description || '') + ' ' + String(body.code || '')).toUpperCase();

  if (transferType !== 'in' || !Number.isFinite(transferAmount) || transferAmount <= 0) {
    return res.status(200).json({ success: true, ignored: true });
  }

  const now = new Date();
  const matched = inMemoryBillingOrders.find((o) => {
    if (o.status !== 'pending') return false;
    if (o.expiresAt && new Date(o.expiresAt).getTime() < now.getTime()) return false;
    return contentText.includes(o.orderCode.toUpperCase()) && transferAmount >= o.amount;
  });

  if (matched) {
    if (!persistBillingChange(() => {
      if (txId) processedSepayTxIds.add(txId);
      const plan = BILLING_PLANS[matched.planId];
      const subExpires = plan && plan.durationDays ? new Date(now.getTime() + plan.durationDays * 86400000).toISOString() : null;
      matched.status = 'paid';
      matched.paidAt = now.toISOString();
      matched.sepayTxId = txId || null;
      inMemorySubscriptions[matched.userKey] = {
        planId: matched.planId,
        activatedAt: now.toISOString(),
        expiresAt: subExpires,
        orderCode: matched.orderCode
      };
    })) return res.status(503).json({ success: false, message: 'Chưa lưu được giao dịch.' });
    return res.status(200).json({ success: true, activated: true, orderCode: matched.orderCode });
  }

  return res.status(200).json({ success: true, matched: false });
});

// Support feedback
const { prepareFeedbackTable, localFeedbackEnabled, saveLocalFeedback } = require('./services/supportFeedback');
app.post('/api/support/feedback', async (req, res) => {
  const input = req.body || {};
  const clean = key => typeof input[key] === 'string' ? input[key].trim() : '';
  const name = clean('name') || 'Học viên ẩn danh';
  const email = clean('email');
  const phone = clean('phone');
  const message = clean('message');
  const labels = new Map([
    ['bug', 'Báo lỗi'], ['feature', 'Đề xuất tính năng'],
    ['content', 'Góp ý nội dung JLPT'], ['general', 'Góp ý chung']
  ]);
  const category = labels.get(clean('category')) || labels.get('general');
  if (!message || message.length > 5000 || name.length > 100 || phone.length > 50 ||
      email.length > 150 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return res.status(400).json({ success: false, message: 'Vui lòng kiểm tra email và độ dài các trường phản hồi.' });
  }

  const accepted = () => res.json({ success: true, message: 'Phản hồi của bạn đã được tiếp nhận.' });
  let saved = false;
  if (db.pool && db.isDbConnected()) {
    try {
      await prepareFeedbackTable(db.pool);
      await db.pool.query(
        'INSERT INTO support_feedbacks (user_name, user_email, name, email, phone, category, message) VALUES ($1, $2, $1, $2, $3, $4, $5)',
        [name, email, phone, category, message]
      );
      saved = true;
    } catch (error) {
      console.warn('[Support Feedback] Database:', error.code || error.name);
    }
  }

  async function sendFeedbackEmail() {
    const recipient = process.env.SUPPORT_INBOX || process.env.ADMIN_EMAIL;
    const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
    const smtpPass = (process.env.SMTP_PASS || process.env.EMAIL_PASS || '').replace(/\s+/g, '');
    if (!smtpUser || !smtpPass || !recipient) return false;
    try {
      const transport = nodemailer.createTransport({
        service: 'gmail',
        auth: { user: smtpUser, pass: smtpPass },
        connectionTimeout: 5000,
        greetingTimeout: 5000,
        socketTimeout: 5000
      });
      const result = await transport.sendMail({
        from: { name: 'HYPER JLPT', address: smtpUser },
        to: recipient,
        replyTo: email || undefined,
        subject: '[HYPER JLPT] Phản hồi học viên',
        text: [category, name, email, phone, message].filter(Boolean).join('\n\n')
      });
      return Boolean(result.accepted.length);
    } catch (error) {
      console.warn('[Support Feedback] Email:', error.code || error.name);
      return false;
    }
  }
  if (saved) {
    void sendFeedbackEmail();
    return accepted();
  }
  if (await sendFeedbackEmail()) return accepted();

  if (localFeedbackEnabled()) {
    try {
      await saveLocalFeedback({ name, email, phone, category, message });
      return accepted();
    } catch (error) {
      console.warn('[Support Feedback] Local store:', error.code || error.name);
    }
  }

  return res.status(503).json({ success: false, message: 'Chưa thể tiếp nhận phản hồi. Nội dung của bạn vẫn còn trong biểu mẫu.' });
});

// Health check & Keep-alive endpoint
app.get('/api/health', (_req, res) => res.json({ status: 'online' }));
app.get('/api/ready', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (draining || !db.isDbConnected() || !billingStorageConfigured) return res.status(503).json({ status: 'unavailable' });
    await db.pool.query({ text: 'SELECT 1', query_timeout: 2000 });
    return res.json({ status: 'ready' });
  } catch {
    return res.status(503).json({ status: 'unavailable' });
  }
});

// App Version & Live Deploy Detection
const APP_VERSION = '1.3';
app.get('/api/version', (req, res) => {
  res.json({
    success: true,
    version: APP_VERSION,
    buildTime: SERVER_START_TIME,
    platform: 'HYPER JP',
    timestamp: Date.now()
  });
});

// Native Studio-Quality Tokyo Japanese & Bilingual Speech Synthesis Proxy
// Streams official Google TTS audio with native pitch accent, natural pronunciation and zero clipping
app.get('/api/tts', ttsRateLimit, (req, res) => {
  const rawText = (req.query.text || '').toString().trim();
  const lang = (req.query.lang || 'ja').toString().trim();
  if (!rawText) return res.status(400).send('Text is required');

  // Pre-clean text and enforce Google TTS 190-char safety limit per chunk
  const cleanText = rawText
    .replace(/[［\[］\]()（）\/／・·\-\*~_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 190);

  if (!cleanText) return res.status(400).send('Empty speakable text');

  const encoded = encodeURIComponent(cleanText);
  const googleTtsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}&client=tw-ob&q=${encoded}`;

  const ttsReq = https.get(
    googleTtsUrl,
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Referer': 'https://translate.google.com/',
        'Accept': 'audio/mpeg,audio/*;q=0.9,*/*;q=0.8'
      },
      timeout: 6500
    },
    (ttsRes) => {
      if (ttsRes.statusCode === 200) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
        ttsRes.pipe(res);
      } else {
        ttsRes.resume();
        if (!res.headersSent) res.status(ttsRes.statusCode || 502).send('TTS upstream error');
      }
    }
  );

  ttsReq.on('timeout', () => {
    ttsReq.destroy();
    if (!res.headersSent) res.status(504).send('TTS timeout');
  });

  ttsReq.on('error', (err) => {
    console.error('TTS upstream error:', err.message);
    if (!res.headersSent) res.status(502).json({ message: 'Dịch vụ phát âm tạm thời gián đoạn.' });
  });
});

// ── SEO Compliance: robots.txt & sitemap.xml ──
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send(`User-agent: *
Allow: /
Allow: /privacy
Allow: /terms
Allow: /data-deletion

Sitemap: https://hyper-jlpt.onrender.com/sitemap.xml`);
});

app.get('/sitemap.xml', (req, res) => res.sendFile(path.join(__dirname, '../frontend/public/sitemap.xml')));
app.use('/policies', express.static(path.join(__dirname, '../frontend/public/policies')));
app.get(['/privacy', '/terms', '/data-deletion', '/payment', '/complaints'], (req, res) => res.sendFile(path.join(__dirname, '../frontend/public/policies', path.basename(req.path) + '.html')));

// ── 11. INDEPENDENT HIGH-SECURITY ADMIN PORTAL & AUDIT LOGS ──
registerAdminRoutes(app, {
  getUsersInMemory: () => inMemoryUsers.map(({ id, username, email, role, auth_provider, avatar_url, status, lock_reason, last_login_at, created_at }) =>
    ({ id, username, email, role, auth_provider: auth_provider || 'local', avatar_url, status: status || 'active', lock_reason, last_login_at, created_at })),
  findMemoryUser: id => inMemoryUsers.find(user => user.id === id),
  getUserPlan: user => {
    const subscription = getActiveServerSubscription('u:' + String(user.id || user.email).toLowerCase());
    return { ...subscription, name: BILLING_PLANS[subscription.planId]?.name || 'Miễn phí' };
  }
});
app.get('/api/admin/billing/plans', requireAdmin, (_req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  res.json({ items: Object.values(BILLING_PLANS) });
});

app.put('/api/admin/billing/plans/:id', requireAdmin, adminCouponRateLimit, (req, res) => {
  const { id } = req.params;
  if (!Object.hasOwn(DEFAULT_BILLING_PLANS, id)) return res.sendStatus(404);
  const { price, aiChatWeekly, aiAnalysisWeekly, jlptLimit, features } = req.body || {};
  const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
  if (!(id === 'free' ? price === 0 : integer(price, 1000, 100000000)) ||
      !integer(aiChatWeekly, 0, 10000) || !integer(aiAnalysisWeekly, 0, 10000) ||
      !integer(jlptLimit, 0, 999) || !Array.isArray(features) || features.length > 10 ||
      features.some(item => typeof item !== 'string' || !item.trim() || item.length > 140)) {
    return res.status(400).json({ message: 'Kiểm tra giá, hạn mức và nội dung đặc quyền.' });
  }
  const overrides = { price, aiChatWeekly, aiAnalysisWeekly, jlptLimit, features: features.map(item => item.trim()) };
  if (!persistBillingChange(() => {
    planOverrides[id] = overrides;
    BILLING_PLANS[id] = { ...DEFAULT_BILLING_PLANS[id], ...overrides };
  })) return res.status(503).json({ message: 'Chưa lưu được cấu hình gói.' });
  return res.json({ item: BILLING_PLANS[id] });
});

app.get('/api/admin/billing/orders', requireAdmin, (_req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const now = Date.now();
  const orders = inMemoryBillingOrders.map(order => ({
    orderCode: order.orderCode,
    userEmail: order.userEmail,
    planId: order.planId,
    planName: order.planName,
    amount: order.amount,
    status: order.status === 'pending' && new Date(order.expiresAt).getTime() <= now ? 'expired' : order.status,
    createdAt: order.createdAt, paidAt: order.paidAt, basePrice: order.basePrice,
    discountAmount: order.discountAmount, coupon: order.coupon, expiresAt: order.expiresAt,
    transactionId: order.sepayTxId || null, method: order.method
  }));
  res.json({ orders, plans: Object.values(BILLING_PLANS).map(plan => ({
    ...plan,
    activeCount: Object.keys(inMemorySubscriptions).filter(key => getActiveServerSubscription(key).planId === plan.id).length
  })) });
});
app.post('/api/admin/billing/orders/:code/recover', requireAdmin, (req, res) => {
  const order = inMemoryBillingOrders.find(item => item.orderCode === req.params.code && item.status === 'paid');
  const plan = order && BILLING_PLANS[order.planId];
  const activated = order && Date.parse(order.paidAt);
  if (!plan || !Number.isFinite(activated)) return res.status(404).json({ message: 'Không tìm thấy đơn đã thanh toán hợp lệ.' });
  const current = inMemorySubscriptions[order.userKey];
  const newerPaid = inMemoryBillingOrders.some(item => item.userKey === order.userKey && item.status === 'paid' && Date.parse(item.paidAt) > activated);
  if (newerPaid || (current && Date.parse(current.activatedAt) > activated)) {
    return res.status(409).json({ message: 'Tài khoản có đơn mới hơn. Chọn đơn đã thanh toán gần nhất.' });
  }
  const expiry = plan.durationDays ? activated + plan.durationDays * 86400000 : null;
  if (expiry && expiry <= Date.now()) return res.status(409).json({ message: 'Thời hạn của gói theo đơn này đã kết thúc.' });
  if (!persistBillingChange(() => {
    inMemorySubscriptions[order.userKey] = {
      planId: order.planId, orderCode: order.orderCode, activatedAt: order.paidAt,
      expiresAt: expiry ? new Date(expiry).toISOString() : null
    };
  })) return res.status(503).json({ message: 'Chưa lưu được quyền gói.' });
  res.json({ success: true });
});

function summarizeBillingCoupon(coupon, now = Date.now()) {
  const { paid, held } = couponUsage(coupon.code, undefined, now);
  const remainingUses = coupon.maxUses == null ? null : Math.max(0, coupon.maxUses - paid - held);
  return {
    ...coupon,
    planIds: coupon.planIds || [],
    enabled: coupon.enabled !== false,
    status: coupon.enabled === false ? 'disabled' : Date.parse(coupon.expiresAt) < now ? 'expired' : remainingUses === 0 ? 'exhausted' : 'active',
    paidUses: paid, heldUses: held, remainingUses
  };
}

app.get('/api/admin/billing/coupons', requireAdmin, (_req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  const now = Date.now();
  const items = Object.values(getBillingCoupons()).filter(coupon => !coupon.deleted).map(coupon => summarizeBillingCoupon(coupon, now));
  const plans = Object.values(BILLING_PLANS).filter(plan => plan.price > 0).map(({ id, name }) => ({ id, name }));
  res.json({ items, plans });
});

app.put('/api/admin/billing/coupons/:code', requireAdmin, adminCouponRateLimit, (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const { label, percent, expiryDate, enabled, create } = req.body || {};
  const date = typeof expiryDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(expiryDate)
    ? new Date(expiryDate + 'T23:59:59.999+07:00') : null;
  const validDate = date && Number.isFinite(date.getTime()) &&
    new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 10) === expiryDate;
  if (!/^[A-Z0-9_-]{3,30}$/.test(code) || typeof label !== 'string' || !label.trim() || label.length > 100 ||
      !Number.isInteger(percent) || percent < 1 || percent > 99 || !validDate || typeof enabled !== 'boolean' || typeof create !== 'boolean') {
    return res.status(400).json({ message: 'Kiểm tra mã, tên chương trình, mức giảm từ 1–99% và ngày hết hạn.' });
  }
  const existing = getBillingCoupons()[code];
  if (create && existing) return res.status(409).json({ message: existing.deleted ? 'Mã này đã được dùng trước đây. Chọn mã khác để giữ đúng lịch sử đơn hàng.' : 'Mã này đã tồn tại.' });
  if (!create && (!existing || existing.deleted)) return res.status(404).json({ message: 'Không tìm thấy mã giảm giá.' });
  const maxUses = req.body?.maxUses ?? existing?.maxUses ?? null;
  const requestedLimit = req.body?.maxUses === null ? null : maxUses;
  if (requestedLimit !== null && (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 1000000)) {
    return res.status(400).json({ message: 'Số lượt tối đa phải là số nguyên từ 1 đến 1.000.000, hoặc để trống.' });
  }
  if (requestedLimit !== null) {
    const { paid, held } = couponUsage(code);
    if (requestedLimit < paid + held) {
      return res.status(409).json({ message: 'Số lượt tối đa không thể thấp hơn số lượt đã dùng và đang giữ.' });
    }
  }
  const planIds = req.body.planIds === undefined ? existing?.planIds || [] : req.body.planIds;
  if (!Array.isArray(planIds) || planIds.length > Object.keys(BILLING_PLANS).length - 1 || !planIds.every(isPaidPlan)) {
    return res.status(400).json({ message: 'Chọn các gói trả phí hợp lệ.' });
  }
  const coupon = { code, label: label.trim(), percent, expiresAt: date.toISOString(), enabled, maxUses: requestedLimit, planIds: [...new Set(planIds)] };
  if (!persistBillingChange(() => { couponOverrides[code] = coupon; })) {
    return res.status(503).json({ message: 'Chưa lưu được mã giảm giá.' });
  }
  res.json({ coupon: summarizeBillingCoupon(coupon) });
});

app.delete('/api/admin/billing/coupons/:code', requireAdmin, adminCouponRateLimit, (req, res) => {
  const code = req.params.code.trim().toUpperCase();
  const coupon = getBillingCoupons()[code];
  if (!coupon || coupon.deleted) return res.status(404).json({ message: 'Không tìm thấy mã giảm giá.' });
  if (!persistBillingChange(() => {
    couponOverrides[code] = { ...coupon, enabled: false, deleted: true };
  })) return res.status(503).json({ message: 'Chưa xóa được mã giảm giá.' });
  return res.sendStatus(204);
});

const hasPremiumAccess = req => getActiveServerSubscription(getCallerUserKey(req)).planId !== 'free';
registerResourceRoutes(app, requireAdmin, hasPremiumAccess);
registerExamRoutes(app, requireAdmin, hasPremiumAccess);
registerAnnouncementRoutes(app, requireAdmin, createRateLimiter('announcement-admin', 60, 600000), createRateLimiter('announcement-dismiss', 60, 600000));

app.use('/api', (error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Dữ liệu gửi lên không đúng định dạng.' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Dữ liệu gửi lên vượt quá giới hạn.' });
  }
  console.error('[API]', error.code || error.name);
  return res.status(500).json({ success: false, message: 'Yêu cầu tạm thời không xử lý được.' });
});

// ── Production Frontend Serving (Unified Full-Stack Deployment on Render) ──
const distPath = path.join(__dirname, '../frontend/dist');
if (fs.existsSync(distPath)) {
  console.log(`[Static Serving] Serving compiled frontend from ${distPath}`);
  app.use(express.static(distPath));

  // SPA Catch-All fallback for client routes
  app.get('*', (req, res, next) => {
    if (
      req.path.startsWith('/api') ||
      req.path.startsWith('/jlpt-import/') ||
      path.posix.extname(req.path) ||
      req.path === '/robots.txt' ||
      req.path === '/sitemap.xml' ||
      req.path === '/privacy' ||
      req.path === '/terms' ||
      req.path === '/data-deletion'
    ) {
      return next();
    }
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// ── Render 24/7 Keep-Alive Self-Ping Engine ──
// Render Free Web Services sleep after 15 minutes of inactivity.
// Pinging /api/health every 10 minutes keeps the webapp awake 24/7.
const RENDER_EXTERNAL_URL = process.env.RENDER_EXTERNAL_URL || process.env.KEEP_ALIVE_URL;
if (RENDER_EXTERNAL_URL) {
  const pingUrl = `${RENDER_EXTERNAL_URL.replace(/\/+$/, '')}/api/health`;
  console.log(`[Keep-Alive Engine] Active for ${pingUrl}. Pinging every 10 minutes.`);

  setInterval(() => {
    try {
      const client = pingUrl.startsWith('https') ? https : http;
      client.get(pingUrl, (res) => {
        console.log(`[Keep-Alive Ping] OK (${res.statusCode}) at ${new Date().toISOString()}`);
      }).on('error', (err) => {
        console.warn(`[Keep-Alive Ping] Warning: ${err.message}`);
      });
    } catch (e) {
      console.warn(`[Keep-Alive Ping] Error: ${e.message}`);
    }
  }, 10 * 60 * 1000); // 10 minutes
}

const server = app.listen(PORT, () => {
  console.log(`[NihongoHub API] Server running on port ${PORT} (http://localhost:${PORT})`);
});

server.headersTimeout = 15000;
server.requestTimeout = 60000;

function drainServer() {
  if (draining) return;
  draining = true;
  server.close(async error => {
    if (error) process.exitCode = 1;
    try {
      await db.pool?.end();
    } catch {
      process.exitCode = 1;
    }
    process.exit(process.exitCode || 0);
  });
  server.closeIdleConnections();
  setTimeout(() => {
    server.closeAllConnections();
    process.exit(1);
  }, 20000).unref();
}
process.once('SIGTERM', drainServer);
process.once('SIGINT', drainServer);
