import React, { useRef, useState, useEffect } from 'react';
import { RotateCcw, Eye, EyeOff, Palette, PenTool, Play, Square, Loader2 } from 'lucide-react';

// Bảng vẽ tương tác luyện viết nét chữ Hán chuẩn ô chữ điền (田字格)
// Tích hợp hoạt ảnh viết mẫu chuẩn thứ tự từng nét từ KanjiVG (Nhật Bản)
// ZERO ARROWS RULE: Sử dụng function truyền thống, tuyệt đối không dùng ký tự mũi tên

const kanjivgCache = new Map();

async function fetchKanjiStrokes(char) {
  if (!char) return null;
  const firstChar = Array.from(char.trim())[0];
  if (!firstChar) return null;
  const code = firstChar.codePointAt(0);
  if (!code) return null;
  const hex = code.toString(16).padStart(5, '0');
  if (kanjivgCache.has(hex)) {
    return kanjivgCache.get(hex);
  }
  try {
    const url = 'https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/' + hex + '.svg';
    const res = await fetch(url);
    if (!res.ok) return null;
    const svgText = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgText, 'image/svg+xml');
    const pathEls = Array.from(doc.querySelectorAll('path[d]'));
    const strokes = pathEls.map(function (el) {
      return el.getAttribute('d') || '';
    }).filter(Boolean);

    const numEls = Array.from(doc.querySelectorAll('text'));
    const numbers = numEls.map(function (el) {
      const tr = el.getAttribute('transform') || '';
      const m = tr.match(/matrix\([^)]*\s+([\d.]+)\s+([\d.]+)\)/);
      return {
        text: (el.textContent || '').trim(),
        x: m ? parseFloat(m[1]) : 0,
        y: m ? parseFloat(m[2]) : 0
      };
    }).filter(function (n) { return n.text && (n.x > 0 || n.y > 0); });

    const parsed = { strokes: strokes, numbers: numbers };
    kanjivgCache.set(hex, parsed);
    return parsed;
  } catch (e) {
    return null;
  }
}

export default function KanjiStrokeCanvas({ kanjiChar, strokeCount, strokeTip }) {
  const canvasRef = useRef(null);
  const animPathRef = useRef(null);
  const rafRef = useRef(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [showWatermark, setShowWatermark] = useState(true);
  const [brushColor, setBrushColor] = useState('#1e293b');
  const [brushWidth, setBrushWidth] = useState(6);

  // Trạng thái hoạt ảnh viết mẫu chuẩn nét (KanjiVG)
  const [vgData, setVgData] = useState(null);
  const [vgLoading, setVgLoading] = useState(false);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [demoStrokeIdx, setDemoStrokeIdx] = useState(-1);
  const [demoProgress, setDemoProgress] = useState(0); // 0..1 trong nét hiện tại
  const [brushTip, setBrushTip] = useState(null); // { x, y }
  const [demoSpeed, setDemoSpeed] = useState(1); // 0.7 | 1 | 1.4

  const CANVAS_SIZE = 260;

  function redrawGridAndWatermark() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    ctx.strokeStyle = '#fbcfe8';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.strokeRect(4, 4, CANVAS_SIZE - 8, CANVAS_SIZE - 8);

    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);

    ctx.beginPath();
    ctx.moveTo(CANVAS_SIZE / 2, 4);
    ctx.lineTo(CANVAS_SIZE / 2, CANVAS_SIZE - 4);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, CANVAS_SIZE / 2);
    ctx.lineTo(CANVAS_SIZE - 4, CANVAS_SIZE / 2);
    ctx.stroke();

    ctx.strokeStyle = '#fce7f3';
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(CANVAS_SIZE - 4, CANVAS_SIZE - 4);
    ctx.moveTo(CANVAS_SIZE - 4, 4);
    ctx.lineTo(4, CANVAS_SIZE - 4);
    ctx.stroke();

    ctx.setLineDash([]);

    if (showWatermark && kanjiChar && !isDemoPlaying) {
      ctx.save();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
      ctx.font = '500 164px "Zen Maru Gothic", "Noto Sans JP", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kanjiChar, CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 8);
      ctx.restore();
    }
  }

  // Nạp dữ liệu thứ tự nét chuẩn KanjiVG mỗi khi đổi chữ Hán
  useEffect(function () {
    let active = true;
    stopDemo();
    setVgData(null);
    if (!kanjiChar) return;
    setVgLoading(true);
    fetchKanjiStrokes(kanjiChar).then(function (data) {
      if (active) {
        setVgData(data);
        setVgLoading(false);
      }
    });
    return function () { active = false; };
  }, [kanjiChar]);

  useEffect(function () {
    redrawGridAndWatermark();
    setHasDrawn(false);
  }, [kanjiChar, showWatermark, isDemoPlaying]);

  function stopDemo() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsDemoPlaying(false);
    setDemoStrokeIdx(-1);
    setDemoProgress(0);
    setBrushTip(null);
  }

  useEffect(function () {
    return function () {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Vòng lặp hoạt ảnh vẽ từng nét mượt mà theo đúng thứ tự bút thuận
  useEffect(function () {
    if (!isDemoPlaying || !vgData || !vgData.strokes || vgData.strokes.length === 0) return;
    if (demoStrokeIdx < 0 || demoStrokeIdx >= vgData.strokes.length) return;

    let startTime = null;
    const strokeDuration = Math.round(780 / demoSpeed);
    const pauseBetween = Math.round(180 / demoSpeed);

    function step(ts) {
      if (!startTime) startTime = ts;
      const elapsed = ts - startTime;
      const t = Math.min(1, elapsed / strokeDuration);
      // Easing mượt tự nhiên như nét bút lông
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setDemoProgress(eased);

      if (animPathRef.current) {
        try {
          const totalLen = animPathRef.current.getTotalLength();
          const pt = animPathRef.current.getPointAtLength(totalLen * eased);
          setBrushTip({ x: pt.x, y: pt.y });
        } catch (err) {
          // Bỏ qua nếu path chưa đo được
        }
      }

      if (elapsed < strokeDuration + pauseBetween) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        if (demoStrokeIdx + 1 < vgData.strokes.length) {
          setDemoStrokeIdx(demoStrokeIdx + 1);
          setDemoProgress(0);
        } else {
          // Hoàn tất toàn bộ nét, giữ 1.2 giây rồi cho người dùng tập viết
          setBrushTip(null);
          setTimeout(function () {
            setIsDemoPlaying(false);
            setDemoStrokeIdx(-1);
            setDemoProgress(0);
          }, 1200);
        }
      }
    }

    rafRef.current = requestAnimationFrame(step);
    return function () {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isDemoPlaying, demoStrokeIdx, vgData, demoSpeed]);

  function handleToggleDemo() {
    if (isDemoPlaying) {
      stopDemo();
      return;
    }
    if (!vgData || !vgData.strokes || vgData.strokes.length === 0) return;
    setIsDemoPlaying(true);
    setDemoStrokeIdx(0);
    setDemoProgress(0);
  }

  function handleClear() {
    stopDemo();
    redrawGridAndWatermark();
    setHasDrawn(false);
  }

  function getCoordinates(event) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if (event.touches && event.touches.length > 0) {
      const touch = event.touches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY
      };
    }
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY
    };
  }

  function startDrawing(e) {
    if (isDemoPlaying) stopDemo();
    e.preventDefault();
    const coords = getCoordinates(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    setIsDrawing(true);
    setHasDrawn(true);
  }

  function draw(e) {
    if (!isDrawing) return;
    e.preventDefault();
    const coords = getCoordinates(e);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
  }

  function stopDrawing() {
    setIsDrawing(false);
  }

  const totalVgStrokes = vgData && vgData.strokes ? vgData.strokes.length : (strokeCount || 0);

  return (
    <div className="flex flex-col items-center bg-rose-50/35 p-4 rounded-2xl border border-pink-100">
      {/* Tiêu đề & Công cụ viết mẫu */}
      <div className="w-full flex items-center justify-between gap-2 mb-3 text-xs flex-wrap">
        <span className="font-extrabold text-slate-800 flex items-center gap-1.5">
          <PenTool size={14} className="text-rose-600" />
          <span>Tập viết: {kanjiChar}</span>
          {totalVgStrokes > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-100/80 text-rose-700 text-[10px] font-bold">
              {isDemoPlaying && demoStrokeIdx >= 0
                ? 'Nét ' + (demoStrokeIdx + 1) + '/' + totalVgStrokes
                : totalVgStrokes + ' nét'}
            </span>
          )}
        </span>

        <div className="flex items-center gap-1.5">
          {/* Nút Viết mẫu hoạt ảnh chuẩn nét */}
          <button
            type="button"
            disabled={vgLoading || !vgData || !vgData.strokes || vgData.strokes.length === 0}
            onClick={handleToggleDemo}
            className={
              'min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 transition-all cursor-pointer disabled:opacity-45 ' +
              (isDemoPlaying
                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                : 'bg-white border-rose-200 text-rose-700 hover:bg-rose-50')
            }
            title="Xem hoạt ảnh viết mẫu đúng thứ tự nét"
          >
            {vgLoading ? (
              <Loader2 size={12} className="animate-spin" />
            ) : isDemoPlaying ? (
              <Square size={11} fill="currentColor" />
            ) : (
              <Play size={11} fill="currentColor" />
            )}
            <span>{isDemoPlaying ? 'Dừng' : 'Viết mẫu'}</span>
          </button>

          <button
            type="button"
            onClick={function () { setShowWatermark(!showWatermark); }}
            title={showWatermark ? 'Tắt chữ mẫu mờ' : 'Bật chữ mẫu mờ'}
            className="p-1.5 rounded-lg bg-white border border-pink-200 text-slate-600 hover:text-rose-600 transition-colors shadow-2xs cursor-pointer"
          >
            {showWatermark ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>

          <button
            type="button"
            onClick={handleClear}
            title="Xóa làm lại"
            className="p-1.5 rounded-lg bg-white border border-pink-200 text-slate-600 hover:text-rose-600 transition-colors shadow-2xs cursor-pointer"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Ô giấy chữ điền Canvas + Lớp SVG hoạt ảnh viết mẫu chuẩn nét KanjiVG */}
      <div className="relative rounded-2xl overflow-hidden shadow-inner border-2 border-pink-200 touch-none select-none bg-white">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="cursor-crosshair block"
          style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}
        />

        {/* Lớp hoạt ảnh viết mẫu chuẩn nét từng nét một */}
        {isDemoPlaying && vgData && vgData.strokes && (
          <svg
            viewBox="0 0 109 109"
            className="pointer-events-none absolute inset-0 w-full h-full p-2.5"
            aria-hidden="true"
          >
            {/* Dáng chữ mờ định hướng toàn bộ các nét */}
            {vgData.strokes.map(function (d, idx) {
              return (
                <path
                  key={'guide-' + idx}
                  d={d}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {/* Các nét đã viết xong */}
            {vgData.strokes.map(function (d, idx) {
              if (idx >= demoStrokeIdx) return null;
              return (
                <path
                  key={'done-' + idx}
                  d={d}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}

            {/* Nét đang viết chạy mượt bằng strokeDashoffset */}
            {demoStrokeIdx >= 0 && demoStrokeIdx < vgData.strokes.length && (
              <path
                ref={animPathRef}
                d={vgData.strokes[demoStrokeIdx]}
                fill="none"
                stroke="#e11d48"
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 - demoProgress * 100}
              />
            )}

            {/* Số thứ tự các nét đã và đang viết */}
            {vgData.numbers && vgData.numbers.map(function (num, idx) {
              if (idx > demoStrokeIdx) return null;
              return (
                <text
                  key={'num-' + idx}
                  x={num.x}
                  y={num.y}
                  fontSize="6.5"
                  fontWeight="800"
                  fill={idx === demoStrokeIdx ? '#e11d48' : '#94a3b8'}
                >
                  {num.text}
                </text>
              );
            })}

            {/* Đầu bút đỏ phát sáng chạy theo nét đang viết */}
            {brushTip && (
              <g>
                <circle cx={brushTip.x} cy={brushTip.y} r="5.2" fill="#fda4af" opacity="0.55" />
                <circle cx={brushTip.x} cy={brushTip.y} r="2.8" fill="#e11d48" />
              </g>
            )}
          </svg>
        )}
      </div>

      {/* Tùy chỉnh màu mực, độ dày nét & tốc độ viết mẫu */}
      <div className="w-full flex items-center justify-between gap-2 mt-3 pt-3 border-t border-pink-100 flex-wrap">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 mr-0.5 flex items-center gap-1">
            <Palette size={12} className="text-slate-400" />
            <span>Mực:</span>
          </span>
          {[
            { col: '#1e293b', label: 'Đen' },
            { col: '#e11d48', label: 'Hồng' },
            { col: '#2563eb', label: 'Xanh' }
          ].map(function (c) {
            const isSelected = brushColor === c.col;
            return (
              <button
                key={c.col}
                type="button"
                onClick={function () { setBrushColor(c.col); }}
                className={'w-5 h-5 rounded-full border transition-transform cursor-pointer ' + (isSelected ? 'scale-125 ring-2 ring-rose-400 border-white' : 'border-slate-300 hover:scale-110')}
                style={{ backgroundColor: c.col }}
                title={'Mực ' + c.label}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[11px] font-bold text-slate-500 mr-0.5">Tốc độ:</span>
          {[
            { val: 0.7, label: 'Chậm' },
            { val: 1, label: 'Vừa' },
            { val: 1.4, label: 'Nhanh' }
          ].map(function (sp) {
            const isSelected = demoSpeed === sp.val;
            return (
              <button
                key={sp.val}
                type="button"
                onClick={function () { setDemoSpeed(sp.val); }}
                className={'px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer ' + (isSelected ? 'bg-rose-600 text-white' : 'bg-white text-slate-600 border border-pink-200 hover:bg-rose-50')}
              >
                {sp.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lời khuyên viết bút thuận */}
      <div className="w-full mt-2.5 text-[11px] text-slate-500 bg-white/90 p-2 rounded-xl border border-pink-100/80 leading-relaxed text-center">
        {strokeTip || 'Bấm "Viết mẫu" để xem hoạt ảnh bút thuận chuẩn Nhật Bản, sau đó tập viết trực tiếp lên ô lưới.'}
      </div>
    </div>
  );
}
