const nodemailer = require('nodemailer');

function createPasswordResetMailer(env = process.env) {
  const apiKey = env.RESEND_API_KEY?.trim();
  const sender = env.OTP_FROM_EMAIL?.trim();
  const user = (env.SMTP_USER || env.EMAIL_USER)?.trim();
  const password = env.SMTP_PASS || env.EMAIL_PASS;
  let deliver;

  if (apiKey && sender) {
    deliver = async message => {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
        signal: AbortSignal.timeout(6500)
      });
      const result = await response.json();
      if (!response.ok || !result.id) throw new Error('Mail API rejected the message');
    };
  } else if (user && password) {
    const secure = Number(env.SMTP_PORT || 465) === 465;
    const transport = nodemailer.createTransport({
      host: env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(env.SMTP_PORT || 465),
      secure,
      requireTLS: !secure,
      auth: { user, pass: env.SMTP_PASS ? password : password.replace(/\s/g, '') },
      connectionTimeout: 4500,
      greetingTimeout: 4500,
      socketTimeout: 6500
    });
    deliver = async message => {
      const result = await transport.sendMail(message);
      if (!result.accepted?.length) throw new Error('SMTP rejected the recipient');
    };
  }

  if (!deliver) return null;
  return (to, otp) => deliver({
    from: sender || `HYPER JP <${user}>`,
    to,
    subject: 'HYPER JP | Mã đặt lại mật khẩu',
    text: `Mã đặt lại mật khẩu HYPER JP: ${otp}\nMã dùng một lần và có hiệu lực trong 15 phút. Nếu bạn không gửi yêu cầu, hãy bỏ qua email này. Không chia sẻ mã với bất kỳ ai.`,
    html: `<!doctype html><html lang="vi"><meta charset="utf-8"><body style="margin:0;background:#f4f5f7;font:16px/1.55 Arial,sans-serif;color:#182230;padding:24px 12px">
<div style="max-width:520px;margin:auto;background:#fff;border:1px solid #e2e6eb;border-radius:10px;padding:28px">
<p style="margin:0;color:#465569;font-size:13px;font-weight:bold">HYPER JP</p>
<h1 style="font-size:23px;margin:12px 0">Đặt lại mật khẩu</h1>
<p>Nhập mã dưới đây trên trang đặt lại mật khẩu.</p>
<p style="background:#f4f5f7;border-radius:6px;padding:14px;text-align:center;font:bold 30px monospace;letter-spacing:5px">${otp}</p>
<p>Mã dùng một lần và có hiệu lực trong <strong>15 phút</strong>. Không chia sẻ mã với bất kỳ ai.</p>
<p style="margin-bottom:0;color:#465569;font-size:14px">Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
</div></body></html>`
  });
}

module.exports = { createPasswordResetMailer };
