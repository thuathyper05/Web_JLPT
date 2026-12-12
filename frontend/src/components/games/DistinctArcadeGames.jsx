import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Archive, AudioLines, BriefcaseBusiness, Fingerprint, FolderClosed, Heart, LampDesk, Volume2 } from 'lucide-react';
import { speakBilingualText, stopSpeaking } from '../../services/api';
import { sounds } from '../../services/sounds';
import { buildMovingRounds } from './VocabularyChallenge';
import GameArt from './GameArt';
import './distinctArcade.css';

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const pick = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[pick]] = [copy[pick], copy[i]];
  }
  return copy;
}

function choicesFor(round) {
  const correct = round.sequence[0];
  return shuffle([correct, ...shuffle([...new Set(round.candidates)].filter(value => value && value !== correct)).slice(0, 3)]);
}

function SpaceDefense({ round, stage, paused, locked, resolve }) {
  const choices = useMemo(() => choicesFor(round), [round]);
  const [shot, setShot] = useState(null);
  const [passed, setPassed] = useState([]);
  const field = useRef(null);
  const seconds = Math.max(4.8, 8 - stage * .28);
  function intercept(event, value) {
    if (paused || locked) return;
    const fieldRect = field.current.getBoundingClientRect();
    const target = event.currentTarget.getBoundingClientRect();
    setShot({ x: target.left + target.width / 2 - fieldRect.left, y: target.top + target.height / 2 - fieldRect.top });
    resolve(value === round.sequence[0], value);
  }
  return <div className="space-defense distinct-field" ref={field} data-paused={paused || locked}>
    <div className="space-nebula" aria-hidden="true" />
    <div className="space-planet" aria-hidden="true" />
    <div className="space-moon" aria-hidden="true" />
    <div className="space-defense-line" aria-hidden="true" />
    <div className="space-cannon" aria-hidden="true" />
    {choices.map((value, i) => <button type="button" key={value} aria-label={'Bắn thiên thạch: ' + value}
      disabled={paused || locked || passed.includes(i)} className={'space-rock ' + (passed.includes(i) ? 'space-rock-passed' : '')}
      style={{ '--track': (13 + (i + .5) * 74 / choices.length) + '%', '--drift': (i % 2 ? 26 : -26) + 'px', '--fall': seconds + 's', '--delay': i * .28 + 's' }}
      onAnimationEnd={() => {
        if (paused || locked) return;
        setPassed(current => [...current, i]);
        if (i === choices.length - 1) resolve(false, 'Thiên thạch vượt tuyến phòng thủ');
      }}
      onClick={event => intercept(event, value)}>
      <span>{value}</span>
    </button>)}
    {shot && <div className="space-impact" style={{ left: shot.x, top: shot.y }} aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => <i key={i} style={{
        '--spark-x': Math.cos(i * Math.PI / 5) * (18 + (i % 3) * 8) + 'px',
        '--spark-y': Math.sin(i * Math.PI / 5) * (18 + (i % 3) * 8) + 'px'
      }} />)}
    </div>}
    {shot && <svg className="space-shot" aria-hidden="true">
      <line x1="50%" y1="93%" x2={shot.x} y2={shot.y} />
      <circle cx={shot.x} cy={shot.y} r="14" />
    </svg>}
  </div>;
}

const PAD_NOTES = [261.63, 329.63, 392, 523.25];

function KanaMusic({ round, paused, locked, resolve }) {
  const pads = useMemo(() => shuffle([...new Set(round.sequence)]), [round]);
  const [status, setStatus] = useState('listen');
  const [played, setPlayed] = useState([]);
  const [beat, setBeat] = useState(null);
  const context = useRef(null);
  const versions = useRef(0);
  const padList = useRef(null);
  useEffect(() => { if (status === 'compose' && !paused) padList.current?.querySelector('button')?.focus({ preventScroll: true }); }, [status, paused]);

  useEffect(() => {
    if (!paused) return;
    versions.current += 1;
    stopSpeaking();
    context.current?.suspend().catch(() => {});
    setStatus(current => current === 'playing' ? 'listen' : current);
  }, [paused]);

  useEffect(() => () => {
    versions.current += 1;
    stopSpeaking();
    context.current?.close().catch(() => {});
  }, []);

  function listen() {
    if (paused || locked || status === 'playing') return;
    const version = ++versions.current;
    setStatus('playing');
    speakBilingualText(round.audio, () => {
      if (version === versions.current) setStatus('compose');
    });
  }

  function strike(pad, index) {
    if (paused || locked || status !== 'compose') return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!context.current && Audio) context.current = new Audio();
      const audio = context.current;
      if (audio) {
        audio.resume().catch(() => {});
        const note = audio.createOscillator(), gain = audio.createGain();
        note.type = 'triangle';
        note.frequency.value = PAD_NOTES[index];
        gain.gain.setValueAtTime(.11, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .26);
        note.connect(gain).connect(audio.destination);
        note.start();
        note.stop(audio.currentTime + .27);
      }
    } catch {}
    setBeat({ index, hit: (beat?.hit || 0) + 1 });
    const next = [...played, pad];
    setPlayed(next);
    if (pad !== round.sequence[played.length]) resolve(false, next.join(' · '));
    else if (next.length === round.sequence.length) resolve(true);
  }

  return <div className="kana-studio distinct-field" data-paused={paused || locked}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <button type="button" className="study-action" onClick={listen} disabled={paused || locked || status === 'playing'}>
        <Volume2 size={17} /> {status === 'playing' ? 'Đang phát…' : status === 'compose' ? 'Nghe lại' : 'Nghe bản mẫu'}
      </button>
      <div className="flex gap-2" aria-label="Tiến độ bản nhạc">
        {round.sequence.map((_, i) => <span key={i} className={'studio-meter ' + (i < played.length ? 'studio-meter-filled' : '')} aria-hidden="true" />)}
      </div>
    </div>
    <div className="studio-display" aria-hidden="true">
      <span className="studio-speaker" />
      <div className="studio-wave">
      {Array.from({ length: 36 }, (_, i) => <i key={i} style={{ '--height': (12 + (i * 31) % 62) + '%', '--delay': -i * .07 + 's' }} className={status === 'playing' ? 'studio-wave-live' : ''} />)}
    </div>
      <span className="studio-speaker" />
    </div>
    <div ref={padList} className="studio-pads" onKeyDown={event => {
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && pads[index]) { event.preventDefault(); strike(pads[index], index); }
    }}>
      {pads.map((pad, index) => <button key={pad} type="button" disabled={paused || locked || status !== 'compose'}
        className="studio-pad" onClick={() => strike(pad, index)}>
        {beat?.index === index && <span className="studio-hit" key={beat.hit} aria-hidden="true" />}
        <kbd>{index + 1}</kbd><span>{pad}</span>
      </button>)}
    </div>
    <p className="text-xs text-slate-300">{played.length ? played.join(' · ') : 'Nghe rồi tái hiện chuỗi bằng các pad hoặc phím số.'}</p>
  </div>;
}

function KanaAssembly({ round, paused, locked, resolve }) {
  const tiles = useMemo(() => shuffle(round.sequence.map((text, id) => ({ text, id }))), [round]);
  const [slots, setSlots] = useState(() => Array(round.sequence.length).fill(null));
  const drag = useRef(null);
  const [hoverSlot, setHoverSlot] = useState(-1);
  const [ghost, setGhost] = useState(null);
  const used = new Set(slots.filter(Boolean).map(tile => tile.id));

  function place(tile, index) {
    if (paused || locked || used.has(tile.id) || slots[index]) return;
    setSlots(slots.map((value, i) => i === index ? tile : value));
    sounds.playFlip();
  }

  function slotAt(event) {
    const slot = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-kana-slot]');
    const arena = event.currentTarget.closest('[data-kana-assembly]');
    return slot && arena?.contains(slot) ? Number(slot.dataset.kanaSlot) : -1;
  }

  function endDrag(event, tile, cancelled) {
    const current = drag.current;
    if (!current || current.pointer !== event.pointerId) return;
    drag.current = null;
    setHoverSlot(-1);
    setGhost(null);
    replaySuppressed.current = Boolean(current.moved || cancelled);
    if (!cancelled && current.moved) {
      const index = slotAt(event);
      if (index >= 0) place(tile, index);
    }
  }
  const replaySuppressed = useRef(false);
  useEffect(() => {
    if (paused || locked) { drag.current = null; setHoverSlot(-1); setGhost(null); }
  }, [paused, locked]);

  return <div className="kana-workbench distinct-field" data-kana-assembly>
    <div className="kana-slots" aria-label="Các ô ghép chữ">
      {slots.map((tile, index) => <button type="button" key={index} data-kana-slot={index}
        className={'kana-slot ' + (hoverSlot === index ? 'kana-slot-target' : '')} disabled={!tile || paused || locked}
        aria-label={tile ? 'Lấy ra chữ ' + tile.text + ' khỏi ô ' + (index + 1) : 'Ô trống ' + (index + 1)}
        onClick={() => setSlots(slots.map((value, i) => i === index ? null : value))}>
        {tile?.text || <small>{index + 1}</small>}
      </button>)}
    </div>
    {ghost && <span aria-hidden="true" className="kana-piece kana-drag-ghost" style={{ left: ghost.x, top: ghost.y }}>{ghost.text}</span>}
    <div className="kana-tray" aria-label="Khay chữ Kana">
      {tiles.map(tile => <button type="button" key={tile.id} className="kana-piece"
        disabled={used.has(tile.id) || paused || locked}
        onPointerDown={event => {
          replaySuppressed.current = false;
          drag.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const current = drag.current;
          if (current?.pointer !== event.pointerId) return;
          if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 6) current.moved = true;
          if (current.moved) {
            setHoverSlot(slotAt(event));
            setGhost({ x: event.clientX, y: event.clientY, text: tile.text });
          }
        }}
        onPointerUp={event => endDrag(event, tile, false)}
        onPointerCancel={event => endDrag(event, tile, true)}
        onClick={event => {
          if (event.detail > 0 && replaySuppressed.current) { replaySuppressed.current = false; return; }
          const index = slots.findIndex(value => !value);
          if (index >= 0) place(tile, index);
        }}>{tile.text}</button>)}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-slate-600">Kéo chữ vào ô hoặc chạm để đặt vào ô trống tiếp theo.</p>
      <button type="button" className="study-action study-action-primary" disabled={paused || locked || slots.some(tile => !tile)}
        onClick={() => {
          const result = slots.map(tile => tile.text).join('');
          resolve(result === round.sequence.join(''), result);
        }}>Chốt từ</button>
    </div>
  </div>;
}

function LanternConnect({ round, paused, locked, resolve }) {
  const lanterns = useMemo(() => shuffle(round.sequence.map((text, id) => ({ text, id }))), [round]);
  const [path, setPath] = useState([]);
  const selected = useRef([]);
  const tracing = useRef(null);
  const section = useRef(null);

  function trace(id) {
    const previous = selected.current;
    if (paused || locked || previous.includes(id) || previous.length === lanterns.length) return;
    const next = [...previous, id];
    selected.current = next;
    setPath(next);
    sounds.playFlip();
  }
  function undo() {
    selected.current = selected.current.slice(0, -1);
    setPath(selected.current);
  }
  useEffect(() => {
    if (paused || locked) tracing.current = null;
  }, [paused, locked]);

  const positions = lanterns.map((tile, i) => ({
    ...tile, x: 13 + (i % 3) * 36, y: 23 + Math.floor(i / 3) * 42 + (i % 2 ? 8 : 0)
  }));
  const nodes = path.map(id => positions.find(item => item.id === id));
  return <div className="lantern-festival distinct-field" data-paused={paused || locked}>
    <div className="lantern-yard" ref={section}
      onPointerMove={event => {
        if (tracing.current !== event.pointerId) return;
        const node = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-lantern]');
        if (node && section.current.contains(node)) trace(Number(node.dataset.lantern));
      }}
      onPointerUp={() => { tracing.current = null; }}
      onPointerCancel={() => { tracing.current = null; }}>
      <div className="festival-backdrop" aria-hidden="true">
        <span className="festival-moon" /><span className="festival-roof festival-roof-left" /><span className="festival-roof festival-roof-right" />
      </div>
      <svg className="lantern-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points={nodes.map(node => node.x + ',' + node.y).join(' ')} vectorEffect="non-scaling-stroke" />
      </svg>
      {positions.map(node => <button key={node.id} type="button" data-lantern={node.id}
        className={'festival-lantern ' + (path.includes(node.id) ? 'festival-lantern-lit' : '')}
        style={{ left: node.x + '%', top: node.y + '%' }} aria-pressed={path.includes(node.id)}
        disabled={paused || locked}
        onPointerDown={event => {
          tracing.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          trace(node.id);
        }}
        onClick={() => trace(node.id)}>
        {node.text}{path.includes(node.id) && <small>{path.indexOf(node.id) + 1}</small>}
      </button>)}
    </div>
    <p className="min-h-6 break-words text-center text-sm text-amber-50">{path.map(id => round.sequence[id]).join(' ') || 'Lướt qua đèn để nối câu, hoặc chạm từng đèn.'}</p>
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" className="study-action" disabled={paused || locked || !path.length} onClick={undo}>Gỡ đèn cuối</button>
      <button type="button" className="study-action study-action-primary" disabled={paused || locked || path.length !== lanterns.length}
        onClick={() => {
          const text = path.map(id => round.sequence[id]).join(' ');
          resolve(text === round.sequence.join(' '), text);
        }}>Thắp dãy đèn</button>
    </div>
  </div>;
}

const CASE_ROOMS = [['Bàn làm việc', LampDesk], ['Tủ hồ sơ', FolderClosed], ['Kệ lưu trữ', Archive], ['Hộp tang vật', BriefcaseBusiness]];

function KanjiInvestigation({ round, paused, locked, resolve }) {
  const choices = useMemo(() => choicesFor(round), [round]);
  const [opened, setOpened] = useState([]);
  const [selected, setSelected] = useState(null);
  const [inspect, setInspect] = useState(null);
  const required = Math.min(2, choices.length);
  function look(index) {
    if (paused || locked) return;
    setInspect(index);
    if (!opened.includes(index)) {
      setOpened([...opened, index]);
      sounds.playFlip();
    }
  }
  return <div className="kanji-office distinct-field">
    <div className="detective-desk">
      {choices.map((value, i) => {
        const [label, Icon] = CASE_ROOMS[i];
        return <button type="button" key={value} className={'case-object case-object-' + i}
        aria-label={label + (opened.includes(i) ? ': ' + value : ': chưa khám xét')}
        aria-pressed={inspect === i} disabled={paused || locked} onClick={() => look(i)}>
        <span className="case-object-icon" aria-hidden="true"><Icon size={25} strokeWidth={1.5} /></span><span>{label}</span>
        {opened.includes(i) && <strong className="font-jp">{value}</strong>}
      </button>; })}
    </div>
    <div className="case-dossier">
      <p className="font-bold"><Fingerprint size={17} className="mr-1 inline" /> Biên bản tang vật</p>
      <p className="mt-1 text-xs text-slate-600">Khám ít nhất {required} vị trí. Đối chiếu dấu Kanji đã thấy với âm Hán Việt của vụ án.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {opened.map(index => <button type="button" key={index} disabled={paused || locked}
          aria-pressed={selected === index} className={'case-evidence ' + (selected === index ? 'case-evidence-selected' : '')}
          onClick={() => setSelected(index)}>{choices[index]}</button>)}
      </div>
      <button type="button" className="study-action study-action-primary mt-3" disabled={paused || locked || opened.length < required || selected === null}
        onClick={() => resolve(choices[selected] === round.sequence[0], choices[selected])}>Đóng dấu kết luận</button>
    </div>
  </div>;
}

const modes = {
  space: { Scene: SpaceDefense, hint: 'Chạm hoặc bấm vào thiên thạch mang đúng nghĩa trước khi nó vượt tuyến phòng thủ.' },
  sound_sequence: { Scene: KanaMusic, hint: 'Nghe bản mẫu và chơi lại chuỗi trên bàn pad.' },
  scramble: { Scene: KanaAssembly, hint: 'Sắp các miếng Kana trên bàn để tạo từ theo nghĩa cho sẵn.' },
  grammar_lantern: { Scene: LanternConnect, hint: 'Nối các đèn theo thứ tự câu tiếng Nhật.' },
  detective: { Scene: KanjiInvestigation, hint: 'Khám hiện trường, thu dấu Kanji rồi đối chiếu với âm Hán Việt.' }
};

export default function DistinctArcadeGames({ gameId, level, stage, vocabPool, kanjiPool, paused, onPlayingChange, onFinish }) {
  const rounds = useMemo(() => buildMovingRounds(gameId, vocabPool, kanjiPool, level, stage), [gameId, vocabPool, kanjiPool, level, stage]);
  const { Scene, hint } = modes[gameId];
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [lives, setLives] = useState(3);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [mistakes, setMistakes] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const feedbackLock = useRef(false);
  const round = rounds[index];

  function resolve(correct, played) {
    if (paused || feedbackLock.current) return;
    feedbackLock.current = true;
    setFeedback({ correct, played });
    if (correct) {
      sounds.playCorrect();
      setScore(score + 100 + Math.min(combo, 6) * 15);
      setCombo(combo + 1);
      return;
    }
    sounds.playWrong();
    setLives(lives - 1);
    setCombo(0);
    setMistakes([...mistakes, { prompt: round.prompt, correct: round.sequence.join(gameId === 'scramble' ? '' : ' · '), detail: played || round.detail }]);
  }

  function next() {
    if (paused || !feedback) return;
    if (!lives || (feedback.correct && index + 1 === rounds.length)) {
      if (lives) sounds.playLevelUp();
      onFinish(stage, lives, score, mistakes);
      return;
    }
    if (feedback.correct) setIndex(index + 1);
    else setAttempt(attempt + 1);
    feedbackLock.current = false;
    setFeedback(null);
  }

  return <section className="distinct-arcade mx-auto max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white">
    <header className="flex flex-wrap justify-between gap-2 border-b border-slate-200 px-4 py-3 text-sm font-bold">
      <span>Vòng {running ? index + 1 : 0}/{rounds.length}</span>
      <span className="inline-flex items-center gap-1.5"><Heart size={16} className="text-rose-600" aria-hidden="true" /> {lives} mạng</span>
      <span className="tabular-nums">{score} điểm{combo > 1 && ' · Combo ' + combo}</span>
    </header>
    {!round ? <p className="p-6 text-center">Chưa đủ học liệu để mở màn.</p> : !running ? (
      <div className={'distinct-intro distinct-intro-' + gameId}>
        <div className="distinct-intro-art" aria-hidden="true"><GameArt id={gameId} /></div>
        <p>{hint}</p>
        <button type="button" className="study-action study-action-primary" onClick={() => { setRunning(true); onPlayingChange(true); }}>Bắt đầu màn {stage}</button>
      </div>
    ) : <>
      <div className="px-4 py-3 text-center font-bold">{gameId === 'sound_sequence' ? <span className="inline-flex items-center gap-2"><AudioLines size={18} /> Tái hiện bản mẫu</span> : round.prompt}</div>
      <Scene key={index + '-' + attempt} round={round} stage={stage} paused={paused} locked={Boolean(feedback)} resolve={resolve} />
      {feedback && <div className={'arcade-feedback p-4 text-center ' + (feedback.correct ? 'is-correct' : 'is-incorrect')} role="status">
        <strong>{feedback.correct ? 'Hoàn thành!' : 'Mất một mạng'}</strong>
        <p className="mt-1 text-sm">{(feedback.correct ? '' : 'Đáp án: ') + round.sequence.join(gameId === 'scramble' ? '' : ' · ')}</p>
        {round.detail && <p className="mt-1 text-xs">{round.detail}</p>}
        <button type="button" className="study-action mt-2" disabled={paused} onClick={next}>
          {!lives || (feedback.correct && index + 1 === rounds.length) ? 'Xem kết quả' : feedback.correct ? 'Vòng tiếp theo' : 'Thử lại vòng'}
        </button>
      </div>}
    </>}
  </section>;
}
