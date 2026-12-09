import React, { useState } from 'react';
import { Download, FileText, RotateCcw, Edit3, Check } from 'lucide-react';

// CHỨNG CHỈ KẾT QUẢ HYPER JAPANESE TEST — KÍCH THƯỚC GỌN VỪA MẮT, TẢI ẢNH PNG SẮC NÉT
// ZERO ARROWS RULE: Không dùng ký tự mũi tên

const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatCertDates(dateObj) {
  const y = dateObj.getFullYear();
  const m = dateObj.getMonth() + 1;
  const d = dateObj.getDate();
  const mm = String(m).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  return {
    jp: y + '年' + mm + '月' + dd + '日',
    en: EN_MONTHS[m - 1] + ' ' + dd + ', ' + y
  };
}

function getSectionScoreColumns(exam, result) {
  const map = {};
  (result.breakdown || []).forEach(function (b) {
    map[b.id] = b;
  });

  if (exam.spec && exam.spec.scoringType === 'combined_120_60') {
    const lr = map.lang_read || { score: 0, max: 120 };
    const ls = map.listen || { score: 0, max: 60 };
    return [
      {
        id: 'lang_read',
        jp: '言語知識 (文字・語彙・文法)・読解',
        en: 'Language Knowledge & Reading',
        value: lr.score + '/' + lr.max
      },
      {
        id: 'listen',
        jp: '聴解',
        en: 'Listening',
        value: ls.score + '/' + ls.max
      },
      {
        id: 'total',
        jp: '総合得点',
        en: 'Total scores',
        value: result.totalScore + '/' + result.maxTotal,
        isTotal: true
      }
    ];
  }

  const lg = map.lang || { score: 0, max: 60 };
  const rd = map.read || { score: 0, max: 60 };
  const ls = map.listen || { score: 0, max: 60 };
  return [
    {
      id: 'lang',
      jp: '言語知識 (文字・語彙・文法)',
      en: 'Language Knowledge (Vocabulary ・ Grammar)',
      value: lg.score + '/' + lg.max
    },
    {
      id: 'read',
      jp: '読解',
      en: 'Reading',
      value: rd.score + '/' + rd.max
    },
    {
      id: 'listen',
      jp: '聴解',
      en: 'Listening',
      value: ls.score + '/' + ls.max
    },
    {
      id: 'total',
      jp: '総合得点',
      en: 'Total scores',
      value: result.totalScore + '/' + result.maxTotal,
      isTotal: true
    }
  ];
}

// Xuất trực tiếp chứng chỉ sang file ảnh PNG độ phân giải cao (1200 x 1650 px)
function exportCertificateAsPng(exam, result, certName, certDob, dates, columns) {
  const W = 1200;
  const H = 1650;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Nền giấy kem ấm
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.5, W * 0.85);
  bgGrad.addColorStop(0, '#fffdf5');
  bgGrad.addColorStop(0.7, '#f6eed9');
  bgGrad.addColorStop(1, '#ede0c2');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Vân sóng Guilloché mảnh trên nền giấy
  ctx.save();
  ctx.strokeStyle = 'rgba(201, 173, 112, 0.28)';
  ctx.lineWidth = 1;
  for (let y = 0; y < H; y += 54) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 20) {
      const yy = y + Math.sin(x * 0.03) * 10;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 2. 4 góc tam giác xanh navy + dải đỏ thẫm + đường vàng kim
  function drawCorner(fx, fy) {
    ctx.save();
    ctx.translate(fx ? W : 0, fy ? H : 0);
    ctx.scale(fx ? -1 : 1, fy ? -1 : 1);

    ctx.fillStyle = '#13254a';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(255, 0);
    ctx.lineTo(0, 255);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#b51f37';
    ctx.beginPath();
    ctx.moveTo(0, 255);
    ctx.lineTo(0, 315);
    ctx.lineTo(315, 0);
    ctx.lineTo(255, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#e2c37c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 255);
    ctx.lineTo(255, 0);
    ctx.stroke();
    ctx.restore();
  }
  drawCorner(false, false);
  drawCorner(true, false);
  drawCorner(false, true);
  drawCorner(true, true);

  // 3. Khung viền vàng kép
  ctx.strokeStyle = '#b9954c';
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, W - 112, H - 112);
  ctx.strokeStyle = '#cfb271';
  ctx.lineWidth = 2;
  ctx.strokeRect(72, 72, W - 144, H - 144);
  ctx.fillStyle = 'rgba(251, 247, 235, 0.72)';
  ctx.fillRect(74, 74, W - 148, H - 148);

  // 4. Logo HYPER + bong bóng đỏ chữ は
  ctx.textAlign = 'center';
  ctx.fillStyle = '#122444';
  ctx.font = '900 96px "Be Vietnam Pro", "Inter", sans-serif';
  ctx.fillText('HYPER', W / 2 - 6, 224);

  // Hạt đỏ trong chữ R
  ctx.fillStyle = '#b51f37';
  ctx.beginPath();
  ctx.arc(W / 2 + 122, 184, 8, 0, Math.PI * 2);
  ctx.fill();

  // Bong bóng đỏ chữ は phía trên chữ R
  ctx.fillStyle = '#b51f37';
  ctx.beginPath();
  ctx.ellipse(W / 2 + 128, 134, 34, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Noto Sans JP", sans-serif';
  ctx.fillText('は', W / 2 + 128, 145);

  // 5. Tiêu đề song ngữ
  ctx.fillStyle = '#141d2c';
  ctx.font = '800 36px "Noto Serif JP", "Yu Mincho", serif';
  ctx.fillText('HYPER日本語試験', W / 2, 300);
  ctx.font = '900 44px "Noto Serif JP", "Yu Mincho", serif';
  ctx.fillText('認定結果及び成績に関する証明書', W / 2, 358);

  ctx.fillStyle = '#1c2638';
  ctx.font = '800 24px "Inter", sans-serif';
  ctx.fillText('HYPER JAPANESE TEST', W / 2, 412);
  ctx.fillText('CERTIFICATE OF RESULT AND SCORES', W / 2, 446);

  // 6. Đoạn xác nhận
  ctx.fillStyle = '#253042';
  ctx.font = '500 20px "Noto Serif JP", serif';
  ctx.fillText('HYPER株式会社が ' + dates.jp + 'に実施した日本語試験に関し、', W / 2, 502);
  ctx.fillText('認定結果及び成績を次のとおり証明します。', W / 2, 534);
  ctx.font = '500 18px "Inter", sans-serif';
  ctx.fillText('This is to certify the result and the scores of Hyper Japanese Test given on ' + dates.en, W / 2, 574);
  ctx.fillText('administered by HYPER Joint Stock Company.', W / 2, 602);

  // Helper vẽ bảng viền đôi chuẩn mẫu
  function drawInfoTable(x, y, w, rows) {
    const rowH = 62;
    const totalH = rows.length * rowH;
    ctx.strokeStyle = '#1e2c42';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, totalH);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 4, y + 4, w - 8, totalH - 8);

    const splitX = x + Math.round(w * 0.44);
    rows.forEach(function (r, idx) {
      const ry = y + idx * rowH;
      ctx.fillStyle = '#f4ebd6';
      ctx.fillRect(x + 5, ry + 5, splitX - x - 5, rowH - (idx === rows.length - 1 ? 10 : 5));
      ctx.fillStyle = '#fffdf8';
      ctx.fillRect(splitX, ry + 5, x + w - splitX - 5, rowH - (idx === rows.length - 1 ? 10 : 5));

      if (idx > 0) {
        ctx.strokeStyle = '#8f8368';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 4, ry);
        ctx.lineTo(x + w - 4, ry);
        ctx.stroke();
      }
      ctx.strokeStyle = '#8f8368';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(splitX, ry + 4);
      ctx.lineTo(splitX, ry + rowH - 4);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#1a2436';
      ctx.font = '700 21px "Noto Serif JP", serif';
      ctx.fillText(r.jp, x + 22, ry + 39);
      ctx.fillStyle = '#364152';
      ctx.font = '500 19px "Inter", sans-serif';
      ctx.fillText(r.en, x + 132, ry + 39);

      ctx.fillStyle = r.color || '#121a28';
      ctx.font = (r.bold ? '800' : '700') + ' 22px "Inter", "Noto Sans JP", sans-serif';
      ctx.fillText(r.val, splitX + 24, ry + 39);
    });
    return y + totalH;
  }

  const tableX = 128;
  const tableW = W - 256;
  let curY = drawInfoTable(tableX, 646, tableW, [
    { jp: '氏名', en: 'Name', val: certName || 'Học viên HYPER' },
    { jp: '生年月日', en: 'Date of Birth (d/m/y)', val: certDob || '01-01-2005' }
  ]);

  curY = drawInfoTable(tableX, curY + 30, tableW, [
    { jp: 'レベル', en: 'Test level', val: exam.level, bold: true },
    {
      jp: '結果',
      en: 'Result',
      val: result.passed ? '合格 PASSED' : '不合格 NOT PASSED',
      bold: true,
      color: result.passed ? '#121a28' : '#b51f37'
    },
    { jp: '受験地', en: 'Test site', val: 'HTTPS://HYPER.COM' }
  ]);

  // 7. Bảng điểm thành phần
  curY += 46;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1a2436';
  ctx.font = '800 22px "Noto Serif JP", serif';
  ctx.fillText('得点区分別得点 (Scores by Scoring Section)', tableX, curY);

  curY += 14;
  const scoreHeadH = 92;
  const scoreValH = 74;
  const scoreTotalH = scoreHeadH + scoreValH;
  ctx.strokeStyle = '#1e2c42';
  ctx.lineWidth = 3;
  ctx.strokeRect(tableX, curY, tableW, scoreTotalH);
  ctx.lineWidth = 1;
  ctx.strokeRect(tableX + 4, curY + 4, tableW - 8, scoreTotalH - 8);

  const colW = tableW / columns.length;
  columns.forEach(function (col, idx) {
    const cx = tableX + idx * colW;
    ctx.fillStyle = '#f4ebd6';
    ctx.fillRect(cx + (idx === 0 ? 5 : 0), curY + 5, colW - (idx === 0 || idx === columns.length - 1 ? 5 : 0), scoreHeadH - 5);
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(cx + (idx === 0 ? 5 : 0), curY + scoreHeadH, colW - (idx === 0 || idx === columns.length - 1 ? 5 : 0), scoreValH - 5);

    if (idx > 0) {
      ctx.strokeStyle = '#8f8368';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, curY + 4);
      ctx.lineTo(cx, curY + scoreTotalH - 4);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#141d2c';
    ctx.font = '800 18px "Noto Serif JP", serif';
    ctx.fillText(col.jp, cx + colW / 2, curY + 40, colW - 18);
    ctx.fillStyle = '#3b4658';
    ctx.font = '500 15px "Inter", sans-serif';
    ctx.fillText(col.en, cx + colW / 2, curY + 68, colW - 18);

    ctx.fillStyle = '#121a28';
    ctx.font = (col.isTotal ? '900' : '700') + ' 28px "Inter", sans-serif';
    ctx.fillText(col.value, cx + colW / 2, curY + scoreHeadH + 46);
  });

  ctx.strokeStyle = '#8f8368';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(tableX + 4, curY + scoreHeadH);
  ctx.lineTo(tableX + tableW - 4, curY + scoreHeadH);
  ctx.stroke();

  // 8. Chân chứng chỉ: Administrator + Con dấu đỏ Hanko
  const footY = curY + scoreTotalH + 86;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1a2436';
  ctx.font = '800 22px "Noto Serif JP", serif';
  ctx.fillText('主催者', tableX, footY);
  ctx.fillStyle = '#475569';
  ctx.font = '500 17px "Inter", sans-serif';
  ctx.fillText('Administrator', tableX, footY + 24);
  ctx.fillStyle = '#141d2c';
  ctx.font = '900 24px "Noto Serif JP", serif';
  ctx.fillText('HYPER株式会社', tableX, footY + 64);
  ctx.fillStyle = '#475569';
  ctx.font = '500 17px "Inter", sans-serif';
  ctx.fillText('HYPER Joint Stock Company', tableX, footY + 88);

  // Khung con dấu đỏ
  const stampBoxW = 290;
  const stampBoxH = 128;
  const stampBoxX = tableX + tableW - stampBoxW;
  const stampBoxY = footY - 22;
  ctx.fillStyle = 'rgba(255, 253, 247, 0.85)';
  ctx.fillRect(stampBoxX, stampBoxY, stampBoxW, stampBoxH);
  ctx.strokeStyle = '#c8b282';
  ctx.lineWidth = 2;
  ctx.strokeRect(stampBoxX, stampBoxY, stampBoxW, stampBoxH);

  // Con dấu tròn đỏ
  const scx = stampBoxX + stampBoxW / 2;
  const scy = stampBoxY + stampBoxH / 2;
  ctx.save();
  ctx.translate(scx, scy);
  ctx.rotate(-0.1);
  ctx.strokeStyle = '#b52630';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 66, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#b52630';
  ctx.textAlign = 'center';
  ctx.font = '900 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText('HYPER', 0, -2);
  ctx.font = '800 18px "Noto Serif JP", serif';
  ctx.fillText('株式会社', 0, 22);
  ctx.font = '800 12px "Inter", sans-serif';
  ctx.fillText('HYPER JAPANESE TEST', 0, -52);
  ctx.font = '800 14px "Noto Serif JP", serif';
  ctx.fillText('認定試験印', 0, 60);
  ctx.restore();

  // 9. Huy hiệu tròn nổi vàng kim ở cạnh dưới
  const mx = W / 2;
  const my = H - 72;
  const mGrad = ctx.createRadialGradient(mx - 12, my - 12, 6, mx, my, 46);
  mGrad.addColorStop(0, '#fff0b8');
  mGrad.addColorStop(0.5, '#dcb24f');
  mGrad.addColorStop(1, '#9a7020');
  ctx.fillStyle = mGrad;
  ctx.beginPath();
  ctx.arc(mx, my, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff4cc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx, my, 34, 0, Math.PI * 2);
  ctx.stroke();

  // Tải xuống ảnh PNG
  const safeName = (certName || 'HYPER').replace(/[^a-zA-Z0-9_\-\u00C0-\u024F\u1E00-\u1EFF ]/g, '').trim().replace(/\s+/g, '_');
  const link = document.createElement('a');
  link.download = 'HYPER_JLPT_' + exam.level + '_' + (safeName || 'Certificate') + '.png';
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function HyperJlptCertificate({ exam, result, user, onViewAnswers, onRetake }) {
  const defaultName = (user && (user.name || user.displayName || user.username)) ? (user.name || user.displayName || user.username) : 'Học viên HYPER';
  const [certName, setCertName] = useState(function () {
    try {
      return localStorage.getItem('hyper_cert_name') || defaultName;
    } catch (e) {
      return defaultName;
    }
  });
  const [certDob, setCertDob] = useState(function () {
    try {
      return localStorage.getItem('hyper_cert_dob') || '01-01-2005';
    } catch (e) {
      return '01-01-2005';
    }
  });
  const [editingInfo, setEditingInfo] = useState(false);

  const dates = formatCertDates(new Date());
  const columns = getSectionScoreColumns(exam, result);

  function handleNameChange(e) {
    const val = e.target.value;
    setCertName(val);
    try { localStorage.setItem('hyper_cert_name', val); } catch (err) {}
  }

  function handleDobChange(e) {
    const val = e.target.value;
    setCertDob(val);
    try { localStorage.setItem('hyper_cert_dob', val); } catch (err) {}
  }

  function handleDownloadPng() {
    exportCertificateAsPng(exam, result, certName, certDob, dates, columns);
  }

  return (
    <div className="space-y-4 max-w-[540px] mx-auto">
      {/* BẢN CHỨNG CHỈ HYPER JAPANESE TEST — KÍCH THƯỚC GỌN ĐẸP VỪA KHUNG MÀN HÌNH */}
      <div
        id="hyper-jlpt-certificate-print"
        className="relative mx-auto w-full bg-[#fbf7eb] text-[#172030] shadow-lg overflow-hidden select-none border border-[#cbb077]"
        style={{
          fontFamily: "'Noto Serif JP', 'Yu Mincho', 'Times New Roman', serif",
          backgroundImage:
            'radial-gradient(circle at 50% 42%, rgba(255,253,245,0.92) 0%, rgba(246,238,218,0.88) 70%, rgba(238,225,196,0.95) 100%)'
        }}
      >
        {/* Nền vân giấy bảo mật Guilloché + 4 góc xanh navy & đỏ thẫm chuẩn mẫu */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 1100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          <defs>
            <pattern id="hyper-guilloche" width="76" height="76" patternUnits="userSpaceOnUse">
              <path d="M0 38 Q19 8 38 38 T76 38" fill="none" stroke="#c9ad70" strokeWidth="0.65" opacity="0.45" />
              <path d="M0 19 Q19 49 38 19 T76 19" fill="none" stroke="#d9c28c" strokeWidth="0.55" opacity="0.4" />
              <path d="M0 57 Q19 27 38 57 T76 57" fill="none" stroke="#d9c28c" strokeWidth="0.55" opacity="0.4" />
              <circle cx="38" cy="38" r="24" fill="none" stroke="#d5bc84" strokeWidth="0.45" opacity="0.35" />
            </pattern>
            <pattern id="hyper-asanoha" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M12 0 L24 12 L12 24 L0 12 Z M12 0 L12 24 M0 12 L24 12 M0 0 L24 24 M24 0 L0 24" fill="none" stroke="#dfbe74" strokeWidth="0.6" opacity="0.6" />
            </pattern>
            <pattern id="hyper-wave-ribbon" width="26" height="52" patternUnits="userSpaceOnUse">
              <path d="M13 0 C24 13 2 26 13 39 C20 46 20 50 13 52" fill="none" stroke="#b99244" strokeWidth="0.85" opacity="0.55" />
              <path d="M13 0 C2 13 24 26 13 39 C6 46 6 50 13 52" fill="none" stroke="#cba75b" strokeWidth="0.85" opacity="0.55" />
            </pattern>
          </defs>

          <rect x="0" y="0" width="800" height="1100" fill="url(#hyper-guilloche)" />
          <rect x="20" y="90" width="26" height="920" fill="url(#hyper-wave-ribbon)" />
          <rect x="754" y="90" width="26" height="920" fill="url(#hyper-wave-ribbon)" />

          <polygon points="0,0 175,0 0,175" fill="#13254a" />
          <polygon points="0,0 175,0 0,175" fill="url(#hyper-asanoha)" />
          <polygon points="0,175 0,218 218,0 175,0" fill="#b51f37" />
          <line x1="0" y1="175" x2="175" y2="0" stroke="#e2c37c" strokeWidth="2" />

          <polygon points="800,0 625,0 800,175" fill="#13254a" />
          <polygon points="800,0 625,0 800,175" fill="url(#hyper-asanoha)" />
          <polygon points="800,175 800,218 582,0 625,0" fill="#b51f37" />
          <line x1="800" y1="175" x2="625" y2="0" stroke="#e2c37c" strokeWidth="2" />

          <polygon points="0,1100 175,1100 0,925" fill="#13254a" />
          <polygon points="0,1100 175,1100 0,925" fill="url(#hyper-asanoha)" />
          <polygon points="0,925 0,882 218,1100 175,1100" fill="#b51f37" />
          <line x1="0" y1="925" x2="175" y2="1100" stroke="#e2c37c" strokeWidth="2" />

          <polygon points="800,1100 625,1100 800,925" fill="#13254a" />
          <polygon points="800,1100 625,1100 800,925" fill="url(#hyper-asanoha)" />
          <polygon points="800,925 800,882 582,1100 625,1100" fill="#b51f37" />
          <line x1="800" y1="925" x2="625" y2="1100" stroke="#e2c37c" strokeWidth="2" />
        </svg>

        {/* Khung viền vàng kép bao quanh */}
        <div className="relative z-10 m-3 sm:m-4 border-2 border-[#b9954c] p-1 bg-[#fbf7eb]/75">
          <div className="border border-[#cfb271] px-4 sm:px-7 pt-5 pb-8 relative">
            {/* Logo HYPER + biểu tượng は đỏ */}
            <div className="flex justify-center mb-2.5">
              <svg viewBox="0 0 280 92" className="h-10 sm:h-12 w-auto" aria-label="HYPER Logo">
                <text
                  x="136"
                  y="74"
                  textAnchor="middle"
                  fill="#122444"
                  fontSize="60"
                  fontWeight="900"
                  letterSpacing="2"
                  style={{ fontFamily: "'Be Vietnam Pro', 'Inter', sans-serif" }}
                >
                  HYPER
                </text>
                <circle cx="215" cy="49" r="5" fill="#b51f37" />
                <path
                  d="M214 6 C230 6 242 15 242 27 C242 36 236 43 227 46 L216 51 L219 43 C206 41 196 35 196 26 C196 14 204 6 214 6 Z"
                  fill="#b51f37"
                />
                <text
                  x="219"
                  y="33"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="19"
                  fontWeight="800"
                  style={{ fontFamily: "'Noto Sans JP', sans-serif" }}
                >
                  は
                </text>
              </svg>
            </div>

            {/* Tiêu đề chứng chỉ song ngữ */}
            <div className="text-center space-y-0.5 mb-3.5">
              <div className="font-jp text-sm sm:text-base font-extrabold tracking-wide text-[#141d2c]">
                HYPER日本語試験
              </div>
              <div className="font-jp text-base sm:text-lg font-black tracking-wider text-[#141d2c] leading-tight">
                認定結果及び成績に関する証明書
              </div>
              <div className="pt-1 text-[10px] sm:text-[11px] font-extrabold tracking-[0.12em] text-[#1c2638] uppercase">
                HYPER JAPANESE TEST
              </div>
              <div className="text-[10px] sm:text-[11px] font-extrabold tracking-[0.08em] text-[#1c2638] uppercase">
                CERTIFICATE OF RESULT AND SCORES
              </div>
            </div>

            {/* Đoạn xác nhận chính thức */}
            <div className="text-center text-[9.5px] sm:text-[10.5px] text-[#253042] leading-relaxed space-y-1 max-w-md mx-auto mb-4">
              <p className="font-jp mb-0">
                HYPER株式会社が {dates.jp}に実施した日本語試験に関し、
                <br />
                認定結果及び成績を次のとおり証明します。
              </p>
              <p className="mb-0" style={{ fontFamily: "'Inter', 'Times New Roman', serif" }}>
                This is to certify the result and the scores of Hyper Japanese Test given on {dates.en}
                <br />
                administered by HYPER Joint Stock Company.
              </p>
            </div>

            {/* BẢNG 1: THÔNG TIN THÍ SINH */}
            <div className="border-[1.5px] border-[#1e2c42] p-[1.5px] mb-2.5 bg-white/85">
              <table className="w-full border-collapse text-[10.5px] sm:text-[11.5px]">
                <tbody>
                  <tr className="border-b border-[#8f8368]">
                    <td className="w-[46%] bg-[#f4ebd6]/85 px-2.5 py-1.5 border-r border-[#8f8368]">
                      <div className="flex items-center gap-2">
                        <span className="font-jp font-bold text-[#1a2436] w-14 shrink-0">氏名</span>
                        <span className="text-[#364152] font-medium">Name</span>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 font-bold text-[#121a28] bg-[#fffdf8]">
                      {certName || 'Học viên HYPER'}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-[#f4ebd6]/85 px-2.5 py-1.5 border-r border-[#8f8368]">
                      <div className="flex items-center gap-2">
                        <span className="font-jp font-bold text-[#1a2436] w-14 shrink-0">生年月日</span>
                        <span className="text-[#364152] font-medium">Date of Birth (d/m/y)</span>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 font-bold text-[#121a28] bg-[#fffdf8]">
                      {certDob || '01-01-2005'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* BẢNG 2: CẤP ĐỘ, KẾT QUẢ & ĐỊA ĐIỂM */}
            <div className="border-[1.5px] border-[#1e2c42] p-[1.5px] mb-3.5 bg-white/85">
              <table className="w-full border-collapse text-[10.5px] sm:text-[11.5px]">
                <tbody>
                  <tr className="border-b border-[#8f8368]">
                    <td className="w-[46%] bg-[#f4ebd6]/85 px-2.5 py-1.5 border-r border-[#8f8368]">
                      <div className="flex items-center gap-2">
                        <span className="font-jp font-bold text-[#1a2436] w-14 shrink-0">レベル</span>
                        <span className="text-[#364152] font-medium">Test level</span>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 font-extrabold text-[#121a28] bg-[#fffdf8]">
                      {exam.level}
                    </td>
                  </tr>
                  <tr className="border-b border-[#8f8368]">
                    <td className="bg-[#f4ebd6]/85 px-2.5 py-1.5 border-r border-[#8f8368]">
                      <div className="flex items-center gap-2">
                        <span className="font-jp font-bold text-[#1a2436] w-14 shrink-0">結果</span>
                        <span className="text-[#364152] font-medium">Result</span>
                      </div>
                    </td>
                    <td className={'px-2.5 py-1.5 font-extrabold bg-[#fffdf8] ' + (result.passed ? 'text-[#121a28]' : 'text-[#b51f37]')}>
                      {result.passed ? '合格 PASSED' : '不合格 NOT PASSED'}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-[#f4ebd6]/85 px-2.5 py-1.5 border-r border-[#8f8368]">
                      <div className="flex items-center gap-2">
                        <span className="font-jp font-bold text-[#1a2436] w-14 shrink-0">受験地</span>
                        <span className="text-[#364152] font-medium">Test site</span>
                      </div>
                    </td>
                    <td className="px-2.5 py-1.5 font-bold text-[#121a28] bg-[#fffdf8] tracking-wide">
                      HTTPS://HYPER.COM
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* BẢNG 3: ĐIỂM THÀNH PHẦN */}
            <div className="mb-4">
              <div className="text-[10.5px] sm:text-[11px] font-extrabold text-[#1a2436] mb-1 font-jp">
                得点区分別得点 <span className="font-sans font-semibold text-[#364152]">(Scores by Scoring Section)</span>
              </div>
              <div className="border-[1.5px] border-[#1e2c42] p-[1.5px] bg-white/85">
                <table className="w-full border-collapse text-center">
                  <thead>
                    <tr className="bg-[#f4ebd6]/90 border-b border-[#8f8368]">
                      {columns.map(function (col, idx) {
                        return (
                          <th
                            key={col.id}
                            className={
                              'px-1.5 py-1.5 align-middle ' +
                              (idx < columns.length - 1 ? 'border-r border-[#8f8368]' : '')
                            }
                          >
                            <div className="font-jp text-[9.5px] sm:text-[10.5px] font-extrabold text-[#141d2c] leading-snug">
                              {col.jp}
                            </div>
                            <div className="text-[8.5px] sm:text-[9.5px] font-medium text-[#3b4658] leading-tight mt-0.5">
                              {col.en}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-[#fffdf8]">
                      {columns.map(function (col, idx) {
                        return (
                          <td
                            key={col.id}
                            className={
                              'px-1.5 py-2 text-xs sm:text-sm ' +
                              (col.isTotal ? 'font-black text-[#121a28]' : 'font-bold text-[#1e293b]') +
                              (idx < columns.length - 1 ? ' border-r border-[#8f8368]' : '')
                            }
                          >
                            {col.value}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* CHÂN CHỨNG CHỈ: ĐƠN VỊ TỔ CHỨC + CON DẤU ĐỎ NHẬT BẢN */}
            <div className="flex items-end justify-between gap-3 pt-1">
              <div className="space-y-0.5 text-left">
                <div className="font-jp text-[10.5px] font-extrabold text-[#1a2436]">主催者</div>
                <div className="text-[9.5px] text-[#475569]">Administrator</div>
                <div className="font-jp text-[11px] font-black text-[#141d2c] pt-0.5">HYPER株式会社</div>
                <div className="text-[9.5px] text-[#475569]">HYPER Joint Stock Company</div>
              </div>

              <div className="relative border border-[#c8b282] bg-[#fffdf7]/80 w-36 sm:w-40 h-16 flex items-center justify-center">
                <div className="w-28 h-[1px] bg-[#64748b]/45" />
                <svg
                  viewBox="0 0 120 120"
                  className="absolute w-20 h-20 -rotate-6 opacity-90"
                  aria-label="Con dấu xác nhận HYPER JAPANESE TEST"
                >
                  <defs>
                    <path id="stamp-top-arc" d="M 18,60 A 42,42 0 1,1 102,60" />
                    <path id="stamp-bot-arc" d="M 102,60 A 42,42 0 1,1 18,60" />
                  </defs>
                  <circle cx="60" cy="60" r="53" fill="none" stroke="#b52630" strokeWidth="2.8" />
                  <circle cx="60" cy="60" r="48" fill="none" stroke="#b52630" strokeWidth="1" />
                  <circle cx="60" cy="60" r="34" fill="none" stroke="#b52630" strokeWidth="1.2" />
                  <text fill="#b52630" fontSize="8.8" fontWeight="800" letterSpacing="1.2">
                    <textPath href="#stamp-top-arc" startOffset="50%" textAnchor="middle">
                      HYPER JAPANESE TEST
                    </textPath>
                  </text>
                  <text fill="#b52630" fontSize="9.5" fontWeight="800" letterSpacing="2.2" style={{ fontFamily: "'Noto Serif JP', serif" }}>
                    <textPath href="#stamp-bot-arc" startOffset="50%" textAnchor="middle">
                      認定試験印
                    </textPath>
                  </text>
                  <text
                    x="60"
                    y="55"
                    textAnchor="middle"
                    fill="#b52630"
                    fontSize="15"
                    fontWeight="900"
                    letterSpacing="0.8"
                    style={{ fontFamily: "'Be Vietnam Pro', sans-serif" }}
                  >
                    HYPER
                  </text>
                  <text
                    x="60"
                    y="71"
                    textAnchor="middle"
                    fill="#b52630"
                    fontSize="11.5"
                    fontWeight="800"
                    style={{ fontFamily: "'Noto Serif JP', serif" }}
                  >
                    株式会社
                  </text>
                </svg>
              </div>
            </div>

            {/* Huy hiệu răng cưa nổi màu vàng kim chính giữa cạnh dưới */}
            <div className="absolute left-1/2 -bottom-5 -translate-x-1/2">
              <svg viewBox="0 0 80 80" className="w-11 h-11 drop-shadow-md" aria-hidden="true">
                <defs>
                  <radialGradient id="gold-rosette" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="#fff0b8" />
                    <stop offset="48%" stopColor="#dcb24f" />
                    <stop offset="85%" stopColor="#b5862c" />
                    <stop offset="100%" stopColor="#8c6318" />
                  </radialGradient>
                </defs>
                <polygon
                  fill="url(#gold-rosette)"
                  stroke="#9a7020"
                  strokeWidth="1"
                  points="40,2 45,8 52,4 55,11 63,9 63,17 71,18 69,26 76,29 72,36 78,41 72,46 76,53 69,56 71,64 63,65 63,73 55,71 52,78 45,74 40,80 35,74 28,78 25,71 17,73 17,65 9,64 11,56 4,53 8,46 2,41 8,36 4,29 11,26 9,18 17,17 17,9 25,11 28,4 35,8"
                />
                <circle cx="40" cy="41" r="26" fill="none" stroke="#fff4cc" strokeWidth="1.2" opacity="0.85" />
                <circle cx="40" cy="41" r="21" fill="none" stroke="#9d7322" strokeWidth="0.9" opacity="0.7" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* BỘ 3 NÚT HÀNH ĐỘNG ĐẸP GỌN NGAY BÊN DƯỚI CHỨNG CHỈ */}
      <div className="print:hidden space-y-2.5 pt-1">
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="min-h-[42px] px-3 rounded-xl bg-[#14274e] hover:bg-[#1e3a6e] text-white text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-colors"
          >
            <Download size={15} />
            <span>Tải ảnh</span>
          </button>

          <button
            type="button"
            onClick={onViewAnswers}
            className="min-h-[42px] px-3 rounded-xl bg-white hover:bg-[#faf7f0] border border-[#14274e]/35 hover:border-[#14274e] text-[#14274e] text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileText size={15} />
            <span>Xem đáp án</span>
          </button>

          <button
            type="button"
            onClick={onRetake}
            className="min-h-[42px] px-3 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-slate-700 hover:text-slate-900 text-xs sm:text-[13px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <RotateCcw size={15} />
            <span>Thi lại</span>
          </button>
        </div>

        {/* Tùy chọn chỉnh tên / ngày sinh gọn gàng khi cần tải ảnh đúng thông tin */}
        <div className="text-center">
          {!editingInfo ? (
            <button
              type="button"
              onClick={function () { setEditingInfo(true); }}
              className="text-[11px] font-semibold text-stone-500 hover:text-[#14274e] inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Edit3 size={12} />
              <span>Chỉnh sửa họ tên & ngày sinh trên chứng chỉ</span>
            </button>
          ) : (
            <div className="p-2.5 rounded-xl bg-white border border-stone-200 flex flex-wrap items-center gap-2 text-left">
              <input
                type="text"
                value={certName}
                onChange={handleNameChange}
                placeholder="Họ và tên"
                aria-label="Họ và tên trên chứng chỉ"
                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-slate-800 outline-none focus:border-[#14274e]"
              />
              <input
                type="text"
                value={certDob}
                onChange={handleDobChange}
                placeholder="dd-mm-yyyy"
                aria-label="Ngày sinh trên chứng chỉ"
                className="w-32 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-bold text-slate-800 outline-none focus:border-[#14274e]"
              />
              <button
                type="button"
                onClick={function () { setEditingInfo(false); }}
                className="px-3 py-1.5 rounded-lg bg-[#14274e] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Check size={13} />
                <span>Xong</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
