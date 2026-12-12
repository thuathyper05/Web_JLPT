import React, { useState, useRef, useEffect } from 'react';
import AiReply from './AiReply';
import { useApp } from '../context/AppContext';
import { aiService, billingService } from '../services/api';
import { sounds } from '../services/sounds';
import { getQuotaStatus, subscribePlanChanges } from '../services/subscription';
import { X, Send, Crown } from 'lucide-react';

// Bong bóng Trợ lý AI Robot Anime HYPER góc dưới phải: chỉ hiển thị hình linh vật không chữ + hiệu ứng chuyển động cao cấp
// ZERO ARROWS RULE: Tuyệt đối không dùng ký tự mũi tên

function RobotMascotFallback() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="botBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fdf2f8" />
          <stop offset="100%" stopColor="#fbcfe8" />
        </linearGradient>
        <linearGradient id="botHead" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#f1f5f9" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill="url(#botBg)" />
      {/* Vai & thân trên robot */}
      <path d="M22 96 C22 72 34 66 50 66 C66 66 78 72 78 96 Z" fill="#ec4899" />
      <path d="M34 96 C34 78 40 73 50 73 C60 73 66 78 66 96 Z" fill="#ffffff" />
      {/* Tai nghe công nghệ */}
      <rect x="16" y="34" width="9" height="22" rx="4" fill="#db2777" />
      <rect x="75" y="34" width="9" height="22" rx="4" fill="#db2777" />
      {/* Đầu robot anime */}
      <rect x="22" y="20" width="56" height="46" rx="20" fill="url(#botHead)" stroke="#f472b6" strokeWidth="2.5" />
      {/* Băng đô Nhật Bản + Hoa anh đào */}
      <path d="M24 31 Q50 24 76 31" fill="none" stroke="#db2777" strokeWidth="4" strokeLinecap="round" />
      <circle cx="67" cy="25" r="5" fill="#f472b6" />
      <circle cx="67" cy="25" r="2" fill="#fef08a" />
      {/* Kính mặt robot anime + đôi mắt phát sáng */}
      <rect x="29" y="35" width="42" height="22" rx="10" fill="#0f172a" />
      <ellipse cx="41" cy="45" rx="4.2" ry="5.5" fill="#38bdf8" />
      <ellipse cx="59" cy="45" rx="4.2" ry="5.5" fill="#38bdf8" />
      <circle cx="42.5" cy="43" r="1.5" fill="#ffffff" />
      <circle cx="60.5" cy="43" r="1.5" fill="#ffffff" />
      <path d="M46 52 Q50 55 54 52" fill="none" stroke="#f472b6" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function AiChatBubble() {
  const appCtx = useApp();
  const setActiveTab = appCtx ? appCtx.setActiveTab : function () {};
  const [quota, setQuota] = useState(getQuotaStatus);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen) billingService.getStatus().catch(() => {});
  }, [isOpen]);

  useEffect(function () {
    return subscribePlanChanges(function () {
      setQuota(getQuotaStatus());
    });
  }, []);
  const [imgError, setImgError] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: 'Konnichiwa! (こんにちは!) Tôi là AI Sensei của HYPER Japanese. Bạn có câu hỏi nào về từ vựng, ngữ pháp, kanji hay bài tập hôm nay không?'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(function () {
    if (isOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  async function handleSend(textToSend) {
    const q = textToSend || input;
    if (!q.trim() || loading) return;

    sounds.playFlip();
    const userMsg = { sender: 'user', text: q };
    setMessages(function (prev) { return prev.concat([userMsg]); });
    setInput('');
    setLoading(true);

    try {
      const res = await aiService.query({ action: 'chat', prompt: q });
      const d = res && res.data && res.data.data;
      const aiReply = d && (d.explanation || d.reply || d.nuance || d.answer);
      if (res && res.data && res.data.success && aiReply) {
        sounds.playCorrect();
        setQuota(getQuotaStatus());
        setMessages(function (prev) {
          return prev.concat([{
            sender: 'ai',
            text: aiReply,
            suggestions: d.suggestions,
            quotaExceeded: Boolean(res.data.quotaExceeded)
          }]);
        });
      } else {
        throw new Error('empty');
      }
    } catch (e) {
      setMessages(function (prev) {
        return prev.concat([{
          sender: 'ai',
          text: e.response?.data?.message || 'Chưa kết nối được với Sensei. Bạn có thể gửi lại câu hỏi.'
        }]);
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Bong bóng Trợ lý AI tách nền trong suốt: KHÔNG viền tròn, chuyển động bay nổi + phát sáng liên tục không cần rê chuột */}
      <div className="fixed right-3 sm:right-5 bottom-[calc(env(safe-area-inset-bottom,0px)+82px)] lg:bottom-5 z-40">
        <button
          type="button"
          onClick={function () {
            sounds.playFlip();
            setIsOpen(!isOpen);
          }}
          aria-label="Mở Trợ lý AI Sensei"
          title="AI Sensei HYPER"
          aria-expanded={isOpen}
          className="ai-bubble-round ai-mascot-alive relative grid size-16 place-items-center border-0 bg-transparent p-0 shadow-none transition-transform duration-300 hover:scale-110 active:scale-95 sm:size-20"
        >
          {imgError ? <RobotMascotFallback /> : <img src="/ai-sensei-mascot-nobg.png" alt="" onError={() => setImgError(true)} className="pointer-events-none size-full select-none object-contain" />}
        </button>
      </div>

      {/* Khung chat mở rộng */}
      {isOpen && (
        <div
          className="learner-chat-panel fixed right-3 sm:right-6 z-50 bg-white rounded-2xl shadow-2xl border border-pink-100 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4"
        >
          {/* Header */}
          <div className="bg-rose-700 px-4 py-3 text-white flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full overflow-hidden ring-2 ring-white/80 bg-pink-50 shrink-0">
                {!imgError ? (
                  <img
                    src="/ai-sensei-mascot.jpg"
                    alt="AI Sensei"
                    onError={function () { setImgError(true); }}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <RobotMascotFallback />
                )}
              </span>
              <div>
                <h5 className="font-extrabold text-sm mb-0 text-white">AI Sensei HYPER</h5>
                <span className="text-[10.5px] text-pink-100 block -mt-0.5">
                  {quota.synced ? `Còn ${quota.chatRemaining}/${quota.chatLimit} lượt chat tuần này (${quota.plan.name})` : 'Đang xác minh số lượt chat'}
                </span>
              </div>
            </div>
            <button
              type="button"
              aria-label="Đóng khung chat"
              onClick={function () { setIsOpen(false); }}
              className="text-white/80 hover:text-white p-1.5 hover:bg-white/10 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 min-h-0 p-3.5 overflow-y-auto space-y-3 bg-pink-50/20">
            {messages.map(function (m, idx) {
              return (
                <div
                  key={idx}
                  className={'flex gap-2 ' + (m.sender === 'user' ? 'justify-end' : 'justify-start')}
                >
                  {m.sender === 'ai' && (
                    <span className="w-6 h-6 rounded-full overflow-hidden bg-pink-100 ring-1 ring-pink-200 shrink-0 mt-0.5">
                      {!imgError ? (
                        <img src="/ai-sensei-mascot.jpg" alt="AI" className="w-full h-full object-cover object-top" />
                      ) : (
                        <RobotMascotFallback />
                      )}
                    </span>
                  )}
                  <div
                    className={
                      'min-w-0 max-w-[82%] break-words px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ' +
                      (m.sender === 'user'
                        ? 'bg-rose-700 text-white rounded-tr-sm shadow-sm'
                        : 'bg-white text-slate-800 border border-pink-100/80 rounded-tl-sm shadow-sm')
                    }
                  >
                    {m.sender === 'ai' ? <AiReply text={m.text} /> : <p className="mb-0 whitespace-pre-line break-words">{m.text}</p>}
                    {m.quotaExceeded && (
                      <button
                        type="button"
                        onClick={function () { setIsOpen(false); setActiveTab('pricing'); }}
                        className="mt-2.5 w-full min-h-[34px] px-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Crown size={13} />
                        <span>Nâng cấp gói ngay</span>
                      </button>
                    )}
                    {m.suggestions && m.suggestions.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-pink-50 flex flex-wrap gap-1.5">
                        {m.suggestions.map(function (sug, sIdx) {
                          return (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={function () { handleSend(sug); }}
                              className="px-2 py-1 bg-pink-50 hover:bg-pink-100 text-pink-700 text-[10.5px] font-semibold border border-pink-200/50 transition-colors text-left cursor-pointer"
                            >
                              {sug}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {loading && (
              <div className="flex gap-2 items-center">
                <div className="bg-white border border-pink-100 px-3 py-2 rounded-2xl shadow-sm text-xs text-pink-600 font-semibold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={function (e) { e.preventDefault(); handleSend(); }}
            className="p-2.5 border-t border-pink-100 bg-white flex items-center gap-2"
          >
            <input
              type="text"
              maxLength={2400}
              placeholder="Hỏi về từ vựng, ngữ pháp, kanji..."
              value={input}
              onChange={function (e) { setInput(e.target.value); }}
              className="flex-1 px-3.5 py-2 rounded-lg bg-pink-50/50 border border-pink-200 text-xs focus:outline-none focus:ring-2 focus:ring-pink-500 focus:bg-white transition-all"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="w-9 h-9 bg-rose-700 text-white flex items-center justify-center shadow-lotus-sm disabled:opacity-40 transition-transform active:scale-95 cursor-pointer"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
