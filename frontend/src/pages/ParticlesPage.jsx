import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { particlesService, speakJapanese } from '../services/api';
import { FuriganaSentence } from '../components/FuriganaWord';
import { sounds } from '../services/sounds';
import {
  Volume2,
  Sparkles,
  Search,
  RotateCcw,
  AlertCircle,
  BookOpen,
  Scale
} from 'lucide-react';

// Bảng so sánh 6 cặp trợ từ dễ nhầm nhất trong JLPT (bổ sung nội dung học sâu)
const CONFUSING_PAIRS = [
  {
    id: 'wa-ga',
    left: 'は (wa)',
    right: 'が (ga)',
    summary: 'Chủ đề chung của câu đối lập với chủ thể cụ thể hoặc thông tin mới cần nhấn mạnh.',
    leftRule: 'Đặt chủ đề chính đã biết lên trước để giải thích phần phía sau. Dùng khi so sánh 2 vế.',
    rightRule: 'Nhấn mạnh chính chủ ngữ (ai/cái gì), đứng sau từ để hỏi (だれが, なにが) và trước tính từ thích/ghét/giỏi.',
    leftEx: { jp: '私は学生です。', vi: 'Tôi là học sinh (giới thiệu thông tin về chủ đề "tôi").' },
    rightEx: { jp: '私が田中です。', vi: 'Chính tôi là Tanaka (nhấn mạnh người là Tanaka).' },
    tip: 'Mẹo nhanh: Trọng tâm nằm sau は, còn trọng tâm nằm ngay trước が.'
  },
  {
    id: 'ni-de',
    left: 'に (ni)',
    right: 'で (de)',
    summary: 'Trạng thái tồn tại hoặc điểm đích đối lập với nơi diễn ra hành động cụ thể.',
    leftRule: 'Đi với động từ tồn tại (います, あります, すんでいます), thời điểm cụ thể (7時に) và hướng tới đích (学校に行きます).',
    rightRule: 'Chỉ địa điểm diễn ra hành động (図書館で勉強します), phương tiện đi lại (バスで) hoặc công cụ (はしで).',
    leftEx: { jp: '東京に住んでいます。', vi: 'Tôi đang sống ở Tokyo (trạng thái cư trú).' },
    rightEx: { jp: '図書館で本を読みます。', vi: 'Tôi đọc sách tại thư viện (hành động diễn ra tại nơi đó).' },
    tip: 'Mẹo nhanh: Đứng yên/tồn tại dùng に; có hành động cụ thể xảy ra dùng で.'
  },
  {
    id: 'ni-e',
    left: 'に (ni)',
    right: 'へ (e)',
    summary: 'Điểm đến chính xác đối lập với phương hướng di chuyển.',
    leftRule: 'Nhấn mạnh điểm đích cuối cùng (駅に着きます - đến nhà ga). Dùng được với nhiều động từ hơn.',
    rightRule: 'Nhấn mạnh phương hướng tiến về phía nào đó, chỉ đi với động từ di chuyển (行きます, 来ます, 帰ります).',
    leftEx: { jp: '日本に行きます。', vi: 'Tôi đi đến Nhật Bản (nhấn vào đích đến Nhật Bản).' },
    rightEx: { jp: '日本へ行きます。', vi: 'Tôi đi về hướng Nhật Bản (nhấn vào hành trình hướng tới).' },
    tip: 'Mẹo nhanh: Viết thư/bưu thiếp cho ai thường dùng へ (母へ - Gửi mẹ).'
  },
  {
    id: 'wo-ga',
    left: 'を (o)',
    right: 'が (ga)',
    summary: 'Tân ngữ của tha động từ (có tác động) đối lập với đối tượng của năng lực/cảm xúc/tự động từ.',
    leftRule: 'Dùng với tha động từ (chủ ngữ chủ động tác động lên vật: りんごを食べます, ドアを開けます).',
    rightRule: 'Dùng với tự động từ (ドアが開きます), thể khả năng (日本語が話せます) và tính từ sở thích (猫が好きです).',
    leftEx: { jp: '窓を開けました。', vi: 'Tôi đã mở cửa sổ (hành động chủ động).' },
    rightEx: { jp: '窓が開きました。', vi: 'Cửa sổ đã mở ra (trạng thái tự diễn ra).' },
    tip: 'Mẹo nhanh: Ai đó làm gì lên vật dùng を; vật tự biến đổi hoặc năng lực/sở thích dùng が.'
  },
  {
    id: 'made-madeni',
    left: 'まで (made)',
    right: 'までに (madeni)',
    summary: 'Hành động kéo dài liên tục đến mốc thời gian đối lập với hạn chót phải hoàn thành.',
    leftRule: 'Diễn tả hành động làm liên tục không ngừng cho tới thời điểm đó (5時まで働きます).',
    rightRule: 'Diễn tả hạn chót (deadline): hoàn thành xong việc trước hoặc đúng thời điểm đó (5時までに帰ります).',
    leftEx: { jp: '夕方まで勉強します。', vi: 'Tôi học liên tục cho đến chiều tối.' },
    rightEx: { jp: '金曜日までにレポートを出します。', vi: 'Tôi nộp báo cáo trước hạn thứ Sáu.' },
    tip: 'Mẹo nhanh: Kéo dài liên tục dùng まで; hạn chót hoàn thành 1 việc dùng までに.'
  },
  {
    id: 'kara-node',
    left: 'から (kara)',
    right: 'ので (node)',
    summary: 'Lý do mang sắc thái chủ quan/nhấn mạnh đối lập với lý do khách quan, lịch sự.',
    leftRule: 'Dùng nhiều trong hội thoại thân mật, nêu ý kiến cá nhân, lời mời gọi hoặc mệnh lệnh (危ないからやめて).',
    rightRule: 'Nghe mềm mại, khách quan và lịch sự hơn, thường dùng khi xin phép, giải thích hay xin lỗi.',
    leftEx: { jp: '時間がないから、急ぎましょう。', vi: 'Vì không có thời gian nên hãy nhanh lên nào.' },
    rightEx: { jp: '電車が遅れたので、遅刻しました。', vi: 'Do tàu bị trễ nên tôi đã đến muộn.' },
    tip: 'Mẹo nhanh: Xin phép/xin lỗi lịch sự nên chọn ので; rủ rê/khuyên nhủ chọn から.'
  }
];

export default function ParticlesPage() {
  const { currentLevel, askAi } = useApp();
  const [particles, setParticles] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedChip, setSelectedChip] = useState('ALL');
  const [activeView, setActiveView] = useState('list'); // 'list' | 'compare'
  const [loading, setLoading] = useState(true);

  const activeLevel = currentLevel || 'N5';

  useEffect(function () {
    let isMounted = true;
    async function fetchParticles() {
      setLoading(true);
      try {
        const res = await particlesService.getParticles({ level: activeLevel });
        const list = Array.isArray(res.data) ? res.data : [];
        if (isMounted) {
          setParticles(list);
          setSelectedChip('ALL');
        }
      } catch (err) {
        console.error('Fetch particles error:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchParticles();
    return function () { isMounted = false; };
  }, [activeLevel]);

  const normalizedParticles = useMemo(function () {
    const rawList = Array.isArray(particles) ? particles : [];
    return rawList.map(function (p) {
      if (!p) return null;
      const pStr = p.particle || '';
      const withoutDash = pStr.split(/\s*[-–—]\s*/)[0].trim();
      const cleanChar = withoutDash.replace(/\s*\(.*?\)/g, '').trim() || withoutDash;
      const badgeChar = cleanChar.includes('/') ? cleanChar.split('/')[0].trim() : cleanChar;
      const romMatch = withoutDash.match(/\((.*?)\)/);
      const romajiFromParen = romMatch ? romMatch[1].trim() : '';
      const cleanTitle = (p.role || p.title || p.meaning || cleanChar).split(/\s*[-–—]\s*/)[0].trim();

      return {
        ...p,
        cleanChar,
        badgeChar,
        title: cleanTitle,
        usage: p.meaning || p.usage || '',
        formula: p.formula || (typeof p.notes === 'string' && p.notes.includes('Công thức') ? p.notes : ''),
        examples: Array.isArray(p.examples) && p.examples.length > 0
          ? p.examples
          : (p.example ? [{ jp: p.example, vi: p.translation || '' }] : []),
        romaji: p.romaji || romajiFromParen
      };
    }).filter(Boolean);
  }, [particles]);

  const quickChips = useMemo(function () {
    const seen = new Set();
    const list = [];
    normalizedParticles.forEach(function (p) {
      if (p.badgeChar && !seen.has(p.badgeChar)) {
        seen.add(p.badgeChar);
        list.push(p.badgeChar);
      }
    });
    return list.slice(0, 14);
  }, [normalizedParticles]);

  const filtered = useMemo(function () {
    return normalizedParticles.filter(function (p) {
      if (selectedChip !== 'ALL' && p.badgeChar !== selectedChip) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      return (
        (p.particle && p.particle.toLowerCase().includes(q)) ||
        (p.cleanChar && p.cleanChar.toLowerCase().includes(q)) ||
        (p.badgeChar && p.badgeChar.toLowerCase().includes(q)) ||
        (p.romaji && p.romaji.toLowerCase().includes(q)) ||
        (p.title && p.title.toLowerCase().includes(q)) ||
        (p.usage && p.usage.toLowerCase().includes(q))
      );
    });
  }, [normalizedParticles, selectedChip, search]);

  return (
    <div className="space-y-4 sm:space-y-5 max-w-5xl mx-auto pb-16 page-reveal">
      {/* HEADER GỌN SẠCH ĐỒNG BỘ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-0">
            Trợ từ tiếng Nhật {activeLevel}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 mb-0">
            {normalizedParticles.length} trợ từ trọng tâm | Công thức, ví dụ và bảng phân biệt cặp dễ nhầm
          </p>
        </div>

        <div className="ui-seg-group self-start sm:self-auto">
          <button
            type="button"
            onClick={function () { sounds.playFlip(); setActiveView('list'); }}
            className={activeView === 'list' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
          >
            <BookOpen size={13} />
            <span>Bảng trợ từ</span>
          </button>
          <button
            type="button"
            onClick={function () { sounds.playFlip(); setActiveView('compare'); }}
            className={activeView === 'compare' ? 'ui-seg-btn-active' : 'ui-seg-btn'}
          >
            <Scale size={13} />
            <span>Phân biệt dễ nhầm ({CONFUSING_PAIRS.length})</span>
          </button>
        </div>
      </div>

      {activeView === 'compare' ? (
        /* TAB 2: PHÂN BIỆT CÁC CẶP TRỢ TỪ DỄ NHẦM */
        <div className="space-y-4">
          {CONFUSING_PAIRS.map(function (pair) {
            return (
              <article key={pair.id} className="rounded-3xl bg-white border border-pink-100/90 shadow-sm p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-jp font-bold text-sm">
                      {pair.left}
                    </span>
                    <span className="text-xs font-extrabold text-slate-400">và</span>
                    <span className="px-3 py-1 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 font-jp font-bold text-sm">
                      {pair.right}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 font-medium mb-0">{pair.summary}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-rose-50/40 border border-rose-100 space-y-2.5">
                    <div className="text-xs font-extrabold text-rose-700 font-jp">{pair.left}</div>
                    <p className="text-xs text-slate-700 leading-relaxed mb-0">{pair.leftRule}</p>
                    <div className="p-3 rounded-xl bg-white border border-rose-100/90 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-jp text-sm font-semibold text-slate-900">{pair.leftEx.jp}</span>
                        <button
                          type="button"
                          onClick={function () { speakJapanese(pair.leftEx.jp); }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          aria-label="Nghe ví dụ"
                        >
                          <Volume2 size={14} />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 mb-0">{pair.leftEx.vi}</p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-sky-50/40 border border-sky-100 space-y-2.5">
                    <div className="text-xs font-extrabold text-sky-700 font-jp">{pair.right}</div>
                    <p className="text-xs text-slate-700 leading-relaxed mb-0">{pair.rightRule}</p>
                    <div className="p-3 rounded-xl bg-white border border-sky-100/90 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-jp text-sm font-semibold text-slate-900">{pair.rightEx.jp}</span>
                        <button
                          type="button"
                          onClick={function () { speakJapanese(pair.rightEx.jp); }}
                          className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 cursor-pointer shrink-0"
                          aria-label="Nghe ví dụ"
                        >
                          <Volume2 size={14} />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 mb-0">{pair.rightEx.vi}</p>
                    </div>
                  </div>
                </div>

                <div className="px-3.5 py-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 text-xs font-semibold text-amber-900">
                  {pair.tip}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* TAB 1: BẢNG TRỢ TỪ DỄ NHÌN, THOÁNG MẮT */
        <>
          <div className="ui-card p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 max-w-sm">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Tìm trợ từ (wa, ga, de, ni, nghĩa)..."
                  value={search}
                  onChange={function (e) { setSearch(e.target.value); }}
                  className="w-full min-h-[38px] pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50/60 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Đang hiển thị <strong className="text-slate-900">{filtered.length}</strong> trợ từ
              </span>
            </div>

            {quickChips.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={function () { setSelectedChip('ALL'); }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    selectedChip === 'ALL'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-pink-50 hover:text-pink-700'
                  }`}
                >
                  Tất cả
                </button>
                {quickChips.map(function (ch) {
                  const active = selectedChip === ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={function () { setSelectedChip(active ? 'ALL' : ch); }}
                      className={`px-2.5 py-1 rounded-lg font-jp text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-rose-600 text-white shadow-2xs'
                          : 'bg-slate-50 text-slate-700 border border-slate-200/80 hover:border-pink-300 hover:text-rose-700'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {loading ? (
            <div className="py-20 text-center bg-white rounded-3xl border border-pink-100 shadow-sm space-y-3">
              <div className="w-10 h-10 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold text-slate-400">Đang tải bảng trợ từ {activeLevel}...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-pink-100 shadow-sm text-center space-y-3">
              <AlertCircle size={36} className="mx-auto text-pink-400" />
              <h3 className="text-base font-bold text-slate-700">Không tìm thấy trợ từ phù hợp</h3>
              <p className="text-xs text-slate-400">
                {search ? `Không có trợ từ nào khớp với "${search}".` : `Hiện chưa có trợ từ nào cho cấp độ ${activeLevel}.`}
              </p>
              <button
                type="button"
                onClick={function () { setSearch(''); setSelectedChip('ALL'); }}
                className="px-4 py-2 rounded-xl bg-pink-50 text-pink-600 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-pink-100 transition-colors cursor-pointer"
              >
                <RotateCcw size={14} />
                <span>Xem lại tất cả</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map(function (item, idx) {
                return (
                  <div
                    key={item.id || idx}
                    className="p-5 rounded-3xl bg-white border border-slate-200/80 hover:border-pink-300 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3.5">
                      {/* Header thẻ gọn rõ ràng */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className={`w-12 h-12 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-700 flex items-center justify-center font-jp font-bold shrink-0 select-none leading-none ${
                              item.badgeChar.length > 4
                                ? 'text-xs px-1 text-center leading-tight'
                                : item.badgeChar.length > 2
                                ? 'text-sm'
                                : item.badgeChar.length > 1
                                ? 'text-lg'
                                : 'text-2xl'
                            }`}
                            title={item.cleanChar}
                          >
                            {item.badgeChar}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              {item.romaji && (
                                <span className="text-xs font-mono font-bold text-slate-500">{item.romaji}</span>
                              )}
                              {item.cleanChar.includes('/') && (
                                <span className="text-[11px] font-jp text-rose-600 font-semibold">
                                  ({item.cleanChar})
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold text-[10px]">
                                {item.level || activeLevel}
                              </span>
                            </div>
                            <h3 className="text-sm sm:text-[15px] font-extrabold text-slate-900 tracking-tight mt-0.5 break-words mb-0">
                              {item.title}
                            </h3>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={function () { speakJapanese(item.badgeChar || item.cleanChar); }}
                          className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200/80 transition-colors cursor-pointer shrink-0"
                          title="Nghe phát âm"
                        >
                          <Volume2 size={16} />
                        </button>
                      </div>

                      {/* Giải thích ngắn gọn dễ đọc */}
                      <p className="text-[13px] text-slate-600 leading-relaxed mb-0">
                        {item.usage}
                      </p>

                      {/* Công thức */}
                      {item.formula && (
                        <div className="px-3.5 py-2.5 rounded-xl bg-rose-50/50 border border-rose-100 text-xs text-rose-950 font-mono font-semibold">
                          <span className="text-rose-600 font-sans font-bold mr-1.5">Công thức:</span>
                          {item.formula}
                        </div>
                      )}

                      {/* Các ví dụ thực tế (hiển thị tối đa 2 ví dụ rõ ràng) */}
                      {item.examples && item.examples.length > 0 && item.examples[0]?.jp && (
                        <div className="space-y-2">
                          {item.examples.slice(0, 2).map(function (ex, exIdx) {
                            if (!ex || !ex.jp) return null;
                            return (
                              <div key={exIdx} className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/70 space-y-1">
                                <div className="flex justify-between items-start gap-2">
                                  <div className="min-w-0 flex-1">
                                    <FuriganaSentence
                                      text={ex.jp}
                                      level={activeLevel}
                                      size="sm"
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={function () { speakJapanese(ex.jp); }}
                                    className="p-1.5 rounded-lg text-rose-600 hover:bg-white cursor-pointer shrink-0"
                                    aria-label="Nghe câu ví dụ"
                                  >
                                    <Volume2 size={13} />
                                  </button>
                                </div>
                                {ex.vi && (
                                  <div className="text-xs text-slate-600 font-medium">
                                    {ex.vi}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Footer gọn */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 font-medium truncate">
                        {item.notes ? item.notes : `Trọng tâm kỳ thi JLPT ${activeLevel}`}
                      </span>
                      <button
                        type="button"
                        onClick={function () {
                          askAi('explain_particle', item, `AI Phân Tích: Trợ Từ 「${item.cleanChar || item.particle}」 (${activeLevel})`);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white border border-pink-200 text-pink-700 hover:bg-pink-50 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        <Sparkles size={13} className="text-pink-600" />
                        <span>AI gỡ rối</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
