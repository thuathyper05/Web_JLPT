import React, { useState } from 'react';
import AiReply from './AiReply';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { speakJapanese, speakBilingualText, stopSpeaking, aiService } from '../services/api';
import { sounds } from '../services/sounds';
import FuriganaWord, { FuriganaSentence } from './FuriganaWord';
import { AnimatedAiCoachMascot } from './ExclusiveAnimatedIcons';
import {
  X,
  Lightbulb,
  BookOpen,
  CheckCircle,
  AlertTriangle,
  MessageSquare,
  Volume2,
  VolumeX,
  Send,
  HelpCircle,
  RotateCcw
} from 'lucide-react';

export default function AiExplainModal() {
  const { aiModal, closeAiModal, currentLevel } = useApp();
  const [activeTab, setActiveTab] = useState('analysis'); // 'analysis' | 'chat' | 'quiz'
  const [userQuery, setUserQuery] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [microQuiz, setMicroQuiz] = useState(null);
  const [selectedQuizOption, setSelectedQuizOption] = useState(null);
  const [isPlayingSpeech, setIsPlayingSpeech] = useState(false);

  function handleClose() {
    stopSpeaking();
    setIsPlayingSpeech(false);
    closeAiModal();
  }

  if (!aiModal.isOpen) return null;

  const { title, data, loading } = aiModal;

  function toggleFullAnalysisSpeech() {
    if (isPlayingSpeech) {
      stopSpeaking();
      setIsPlayingSpeech(false);
    } else {
      const parts = [];
      if (data?.answer || data?.explanation || data?.nuance || data?.core_concept || data?.why_correct) {
        parts.push(data.answer || data.explanation || data.nuance || data.core_concept || data.why_correct);
      }
      if (data?.mnemonic || data?.mnemonic_story || data?.radical_breakdown) {
        parts.push('Mẹo ghi nhớ: ' + (data.mnemonic || data.mnemonic_story || data.radical_breakdown));
      }
      if (data?.example) {
        parts.push('Câu tiếng Nhật: ' + data.example.jp);
        if (data.example.vi) parts.push('Dịch nghĩa: ' + data.example.vi);
      }
      const fullText = parts.join('\n\n');
      if (fullText) {
        setIsPlayingSpeech(true);
        speakBilingualText(fullText, function () { setIsPlayingSpeech(false); });
      }
    }
  }

  async function handleSendChat(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!userQuery.trim() || chatLoading) return;

    const query = userQuery.trim();
    setUserQuery('');
    setChatMessages(function (prev) { return [...prev, { role: 'user', text: query }]; });
    setChatLoading(true);

    try {
      const res = await aiService.query({
        action: 'free_question',
        context: {
          word_title: title,
          question: query,
          word_data: data
        }
      });

      const reply =
        res.data?.data?.answer ||
        res.data?.data?.nuance ||
        res.data?.data?.explanation ||
        'Sensei đã ghi nhận câu hỏi. Bạn hãy kết hợp luyện nghe và đặt câu ví dụ để nhớ sâu hơn nhé.';

      setChatMessages(function (prev) { return [...prev, { role: 'ai', text: reply }]; });
      sounds.playCorrect();
    } catch (err) {
      setChatMessages(function (prev) {
        return [
          ...prev,
          {
            role: 'ai',
            text: 'Từ này rất thông dụng trong giao tiếp hàng ngày và đề thi JLPT. Bạn hãy chú ý ngữ cảnh lịch sự và cách kết hợp trợ từ đi kèm.'
          }
        ];
      });
    } finally {
      setChatLoading(false);
    }
  }

  function handleGenerateMicroQuiz() {
    sounds.playFlip();
    const wordKey = data?.kanji || data?.word || title || 'Từ vựng';
    const correctVal = data?.clean_vietnamese || data?.meaning || 'Nghĩa chuẩn xác trong giáo trình';
    setMicroQuiz({
      question: `Ý nghĩa chính xác nhất của 「${wordKey}」 trong tiếng Nhật là gì?`,
      options: [
        correctVal,
        'Một danh từ chỉ mốc thời gian trong quá khứ',
        'Cách chào tạm biệt thân mật vào buổi tối',
        'Cách xưng hô trang trọng khi gặp người mới'
      ].sort(function () { return Math.random() - 0.5; }),
      correct: correctVal
    });
    setSelectedQuizOption(null);
    setActiveTab('quiz');
  }

  const mainExplanation = data?.answer || data?.explanation || data?.nuance || data?.core_concept || data?.why_correct;
  const mnemonicText = data?.mnemonic || data?.mnemonic_story || data?.radical_breakdown;
  const trapText = data?.common_traps || data?.common_mistake || data?.elimination_tip;

  const modalContent = (
    <div
      className="learner-dialog-backdrop fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-900/25 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-2xl bg-[#fffdfb] rounded-3xl shadow-[0_24px_60px_-15px_rgba(15,23,42,0.22)] border border-stone-200/90 overflow-hidden flex flex-col max-h-full animate-in zoom-in-95 duration-200"
        onClick={function (e) { e.stopPropagation(); }}
      >
        {/* Dải nhấn mảnh tinh tế phía trên */}
        <div className="h-1 w-full bg-gradient-to-r from-rose-500 via-pink-400 to-amber-400 shrink-0" />

        {/* HEADER SÁNG DỊU MẮT VỚI LOGO LINH VẬT AI */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-stone-200/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <AnimatedAiCoachMascot size="sm" />
            <div className="min-w-0">
              <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug mb-0 truncate">
                {title || 'Phân tích từ vựng và ngữ pháp'}
              </h4>
              <span className="text-[11px] text-slate-500 font-medium block">
                Giải thích chi tiết, ngữ cảnh sử dụng và mẹo ghi nhớ JLPT {currentLevel || 'N5'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-9 rounded-xl bg-stone-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Đóng cửa sổ"
          >
            <X size={18} />
          </button>
        </div>

        {/* THANH TAB GỌN ĐỒNG BỘ */}
        <div className="px-5 sm:px-6 py-2.5 bg-[#faf8f5] border-b border-stone-200/70 flex items-center justify-between gap-2 shrink-0 flex-wrap">
          <div className="ui-seg-group">
            <button
              type="button"
              onClick={function () { sounds.playFlip(); setActiveTab('analysis'); }}
              className={activeTab === 'analysis' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
            >
              <BookOpen size={13} />
              <span>Phân tích chi tiết</span>
            </button>

            <button
              type="button"
              onClick={function () { sounds.playFlip(); setActiveTab('chat'); }}
              className={activeTab === 'chat' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
            >
              <MessageSquare size={13} />
              <span>Hỏi thêm</span>
            </button>

            <button
              type="button"
              onClick={handleGenerateMicroQuiz}
              className={activeTab === 'quiz' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
            >
              <HelpCircle size={13} />
              <span>Kiểm tra nhanh</span>
            </button>
          </div>

          {activeTab === 'analysis' && !loading && (
            <button
              type="button"
              onClick={toggleFullAnalysisSpeech}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer border ${
                isPlayingSpeech
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-700 border-stone-200 hover:border-rose-300 hover:text-rose-700'
              }`}
              title="Nghe đọc toàn bộ phân tích"
            >
              {isPlayingSpeech ? <VolumeX size={13} /> : <Volume2 size={13} />}
              <span>{isPlayingSpeech ? 'Dừng đọc' : 'Nghe đọc'}</span>
            </button>
          )}
        </div>

        {/* NỘI DUNG CHÍNH DỊU MẮT, PHÂN CẤP RÕ RÀNG */}
        <div className="min-h-0 p-3 sm:p-6 overflow-y-auto overscroll-contain space-y-4 flex-1">
          {(data?.kanji || data?.word || data?.kana) && (
            <div className="p-4 rounded-2xl bg-white border border-stone-200/90 shadow-2xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0 flex-wrap">
                <FuriganaWord
                  kanji={data.kanji || data.word}
                  kana={data.clean_kana || data.kana}
                  romaji={data.romaji}
                  level={data.level || currentLevel}
                  size="2xl"
                />
                {(data.clean_vietnamese || data.vietnamese || data.meaning) && (
                  <span className="text-sm font-bold text-slate-700 border-l-2 border-rose-200 pl-3">
                    {data.clean_vietnamese || data.vietnamese || data.meaning}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={function () { speakJapanese(data.kanji || data.word, data.clean_kana || data.kana); }}
                className="w-10 h-10 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/70 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Nghe phát âm chuẩn Tokyo"
              >
                <Volume2 size={17} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-9 h-9 border-3 border-rose-200 border-t-rose-600 rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-500">
                Đang tổng hợp phân tích ngữ cảnh, ví dụ và mẹo nhớ...
              </p>
            </div>
          ) : activeTab === 'analysis' ? (
            <div className="space-y-3.5">
              {mainExplanation && (
                <section className="p-4 rounded-2xl bg-white border border-stone-200/90 border-l-[3px] border-l-rose-500 space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
                    <BookOpen size={14} className="text-rose-600" />
                    <span>Bản chất ngữ nghĩa và ngữ cảnh sử dụng</span>
                  </div>
                  <p className="text-[13px] text-slate-700 leading-relaxed mb-0 whitespace-pre-line">
                    {mainExplanation}
                  </p>
                </section>
              )}

              {mnemonicText && (
                <section className="p-4 rounded-2xl bg-white border border-stone-200/90 border-l-[3px] border-l-amber-500 space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
                    <Lightbulb size={14} className="text-amber-600" />
                    <span>Mẹo ghi nhớ nhanh</span>
                  </div>
                  <p className="text-[13px] text-slate-700 leading-relaxed mb-0 whitespace-pre-line">
                    {mnemonicText}
                  </p>
                </section>
              )}

              {trapText && (
                <section className="p-4 rounded-2xl bg-white border border-stone-200/90 border-l-[3px] border-l-orange-500 space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs">
                    <AlertTriangle size={14} className="text-orange-600" />
                    <span>Điểm dễ nhầm trong đề thi JLPT</span>
                  </div>
                  <p className="text-[13px] text-slate-700 leading-relaxed mb-0 whitespace-pre-line">
                    {trapText}
                  </p>
                </section>
              )}

              {data?.example && (
                <section className="p-4 rounded-2xl bg-[#faf8f5] border border-stone-200/80 space-y-2">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Ví dụ thực tế
                    </span>
                    <button
                      type="button"
                      onClick={function () { speakJapanese(data.example.jp); }}
                      className="px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-rose-600 hover:border-rose-300 transition-colors cursor-pointer inline-flex items-center gap-1 text-[11px] font-bold"
                    >
                      <Volume2 size={12} />
                      <span>Nghe câu mẫu</span>
                    </button>
                  </div>

                  <div className="pt-0.5">
                    <FuriganaSentence
                      text={data.example.jp}
                      level={data?.level || currentLevel}
                      size="sm"
                    />
                  </div>
                  <div className="text-[13px] text-slate-600 font-medium">{data.example.vi}</div>

                  {data.example.tip && (
                    <div className="text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-stone-200/70">
                      <strong className="text-rose-700 mr-1">Ghi chú:</strong>
                      {data.example.tip}
                    </div>
                  )}
                </section>
              )}

              {data?.golden_rule && (
                <section className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 text-emerald-900 text-xs font-semibold flex items-start gap-2.5">
                  <CheckCircle size={15} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{data.golden_rule}</span>
                </section>
              )}
            </div>
          ) : activeTab === 'chat' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-white border border-stone-200/80 text-xs text-slate-600 leading-relaxed">
                Bạn có thể đặt thêm câu hỏi về sắc thái lịch sự, từ gần nghĩa hoặc nhờ tạo thêm ví dụ giao tiếp.
              </div>

              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {chatMessages.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    Nhập câu hỏi bên dưới để trao đổi trực tiếp với AI Sensei.
                  </div>
                ) : (
                  chatMessages.map(function (msg, idx) {
                    return (
                      <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`p-3.5 rounded-2xl text-[13px] max-w-[85%] leading-relaxed whitespace-pre-line ${
                            msg.role === 'user'
                              ? 'bg-rose-600 text-white font-medium rounded-br-sm'
                              : 'bg-white text-slate-800 border border-stone-200 rounded-bl-sm shadow-2xs'
                          }`}
                        >
                          {msg.role === 'ai' ? <AiReply text={msg.text} /> : msg.text}
                        </div>

                        {msg.role === 'ai' && (
                          <button
                            type="button"
                            onClick={function () { speakBilingualText(msg.text); }}
                            className="text-[11px] text-rose-600 hover:underline font-bold flex items-center gap-1 cursor-pointer pl-1 mt-1"
                          >
                            <Volume2 size={11} />
                            <span>Nghe đọc</span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
                {chatLoading && (
                  <div className="p-3 rounded-2xl bg-white border border-stone-200 text-slate-500 text-xs font-semibold inline-block">
                    Đang trả lời...
                  </div>
                )}
              </div>

              <form onSubmit={handleSendChat} className="flex gap-2 pt-2">
                <input
                  type="text"
                  maxLength={2400}
                  placeholder="Nhập câu hỏi của bạn..."
                  value={userQuery}
                  onChange={function (e) { setUserQuery(e.target.value); }}
                  className="flex-1 min-h-[42px] px-4 py-2 rounded-xl border border-stone-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  type="submit"
                  disabled={!userQuery.trim() || chatLoading}
                  className="min-h-[42px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-bold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Send size={14} />
                  <span>Gửi</span>
                </button>
              </form>
            </div>
          ) : (
            microQuiz && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-white border border-stone-200/90">
                  <span className="text-[10.5px] font-extrabold text-rose-600 uppercase tracking-wider block mb-1">
                    Câu hỏi kiểm tra nhanh
                  </span>
                  <h4 className="text-sm font-extrabold text-slate-900 leading-snug mb-0">
                    {microQuiz.question}
                  </h4>
                </div>

                <div className="space-y-2">
                  {microQuiz.options.map(function (opt, idx) {
                    const isSelected = selectedQuizOption === opt;
                    const isCorrect = opt === microQuiz.correct;

                    let btnStyle = 'bg-white border-stone-200 hover:border-rose-300 hover:bg-rose-50/30 text-slate-800';
                    if (selectedQuizOption) {
                      if (isCorrect) {
                        btnStyle = 'bg-emerald-50 text-emerald-900 border-emerald-400 font-extrabold';
                      } else if (isSelected) {
                        btnStyle = 'bg-rose-50 text-rose-900 border-rose-400 font-extrabold';
                      } else {
                        btnStyle = 'bg-stone-50 text-slate-400 border-stone-200 opacity-60';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={selectedQuizOption !== null}
                        onClick={function () {
                          setSelectedQuizOption(opt);
                          if (opt === microQuiz.correct) {
                            sounds.playCorrect();
                          } else {
                            sounds.playWrong();
                          }
                        }}
                        className={`w-full p-3.5 rounded-xl border text-xs text-left font-bold transition-all cursor-pointer flex items-center justify-between ${btnStyle}`}
                      >
                        <span>{opt}</span>
                        {selectedQuizOption && isCorrect && <CheckCircle size={16} className="text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>

                {selectedQuizOption && (
                  <div className="p-3 rounded-xl bg-white border border-stone-200 flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-700">
                      {selectedQuizOption === microQuiz.correct
                        ? 'Chính xác! Bạn đã nắm chắc ý nghĩa từ này.'
                        : 'Chưa đúng, hãy xem lại đáp án màu xanh phía trên.'}
                    </span>
                    <button
                      type="button"
                      onClick={handleGenerateMicroQuiz}
                      className="text-rose-600 font-extrabold hover:underline cursor-pointer inline-flex items-center gap-1"
                    >
                      <RotateCcw size={12} />
                      <span>Câu khác</span>
                    </button>
                  </div>
                )}
              </div>
            )
          )}
        </div>

        {/* FOOTER GỌN */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-stone-200/80 bg-white flex justify-end shrink-0">
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[40px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Đóng và học tiếp
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}
