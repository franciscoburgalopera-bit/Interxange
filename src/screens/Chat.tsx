import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store';
import { tIn, useLocale, useT } from '../i18n';
import { Avatar, Empty, ExchangeMeter, Sheet, Switch } from '../components/ui';
import { Icon } from '../components/Icon';
import { ReportSheet } from '../components/sheets';
import { clock, dayLabel, diffWords, guessLang, langLabel, langName, maskContacts, openExternal, speak, translateUrl, wikipediaUrl, wiktionaryUrl } from '../lib';
import { balance, isSeen, Receipt } from './Messages';
import type { Lang, Message, Pin, PinKind, User } from '../data/types';

export default function Chat() {
  const { id } = useParams();
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const conv = s.conversations.find((c) => c.id === id);
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [aiOpen, setAiOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [correcting, setCorrecting] = useState<Message | null>(null);
  const [explain, setExplain] = useState<Message | null>(null);
  // Editing a pin: the message it came from and the pin itself.
  const [pinning, setPinning] = useState<{ message: Message; pin: Pin } | null>(null);
  const [pinsOpen, setPinsOpen] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  // Messages already in the chat when it opens stay still; only new ones animate in.
  const initialIds = useRef<Set<string> | null>(null);
  if (conv && !initialIds.current) initialIds.current = new Set(conv.messages.map((m) => m.id));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (conv?.unread) s.markRead(conv.id); }, [conv?.id, conv?.unread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [conv?.messages.length, s.typing[id ?? '']]);

  if (!conv) {
    return (
      <div className="screen" style={{ alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <p className="h3">{t('chatNotFound')}</p>
        <Link to="/messages" className="btn btn-outline btn-sm">{t('tabMessages')}</Link>
      </div>
    );
  }
  const user = s.user(conv.userId);
  // The partner's profile may still be loading (or the account was deleted): fall back to the language I practise.
  const target: Lang = user.native.includes(s.activeLang) ? s.activeLang : user.native[0] ?? s.activeLang;
  const share = balance(conv, target);
  const isNew = conv.messages.length < 12;
  // "Seen" label goes under my latest message only, like iMessage.
  const lastMine = [...conv.messages].reverse().find((m) => m.from === 'me' && (m.kind === 'text' || m.kind === 'voice'));
  const other = s.me.native[0];

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    const { masked, hit } = isNew ? maskContacts(text) : { masked: text, hit: false };
    s.sendText(conv.id, masked, guessLang(text, target));
    if (hit) s.showToast(t('contactHidden'));
    setDraft('');
  };

  let lastDay = '';

  return (
    <div className="screen">
      <header className="topbar" style={{ gap: 10 }}>
        <button className="icon-btn" aria-label={t('back')} onClick={() => navigate('/messages')}><Icon name="back" stroke={1.8} /></button>
        <Link to={`/u/${user.id}`} className="row gap-10 grow" style={{ color: 'var(--ink)', minWidth: 0 }}>
          <Avatar user={user} size={40} />
          <span className="grow">
            <span className="ellipsis" style={{ display: 'block', fontSize: 16, lineHeight: '22px', fontWeight: 600 }}>{user.name}</span>
            <span className="meta num ellipsis" style={{ display: 'block' }}>
              {s.typing[conv.id] ? <span className="accent">{t('typing')}</span> : <>{t('nativeLang', { lang: langName(user.native[0] ?? target, locale) })}{user.utcOffset !== undefined && <> · {t('localTime', { time: localClock(user.utcOffset, locale) })}</>}</>}
            </span>
          </span>
        </Link>
        <span className="row" style={{ flex: 'none' }}>
          <button className="icon-btn" aria-label={t('voiceCall')} onClick={() => navigate(`/call/${conv.id}`)} style={{ width: 40 }}><Icon name="phone" /></button>
          <button className="icon-btn" aria-label={t('videoCall')} onClick={() => navigate(`/call/${conv.id}?video=1`)} style={{ width: 40 }}><Icon name="video" /></button>
          <button className="icon-btn" aria-label={t('moreOptions')} onClick={() => setMenuOpen(true)} style={{ width: 36 }}><Icon name="more" /></button>
        </span>
      </header>

      <div style={{ flex: 'none', padding: '10px 16px 12px', borderBottom: '1px solid var(--line)' }}>
        <div className="row between num" style={{ fontSize: 12, lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)' }}>
          <span>{langLabel(target, locale)} <span className="strong">{share}%</span></span>
          <span className="meta" style={{ fontSize: 12 }}>{share >= 70 ? t('switchTo', { lang: langName(other, locale) }) : share <= 30 ? t('switchTo', { lang: langName(target, locale) }) : t('exchangeBalanced')}</span>
          <span>{langLabel(other, locale)} <span className="strong">{100 - share}%</span></span>
        </div>
        <div style={{ marginTop: 6 }}><ExchangeMeter a={share} aLabel={langName(target, locale)} bLabel={langName(other, locale)} fill /></div>
      </div>
      {(conv.pins?.length ?? 0) > 0 && (
        <button className="row gap-8 press" onClick={() => setPinsOpen(true)} style={{ flex: 'none', padding: '10px 16px', borderBottom: '1px solid var(--line)', fontSize: 14, fontWeight: 500, textAlign: 'left' }}>
          <Icon name="bookmark" size={16} color="var(--accent)" stroke={1.8} />
          <span className="grow">{t('convNotebook')}</span>
          <span className="meta num">{conv.pins!.length === 1 ? t('pinnedOne') : t('pinnedCount', { n: conv.pins!.length })}</span>
          <Icon name="chevron" size={16} color="var(--ink-3)" />
        </button>
      )}

      <div className="scroll" style={{ padding: '16px 16px 20px' }}>
        <div className="stack" style={{ gap: 14 }}>
          {isNew && (
            <p className="row gap-8 meta" style={{ margin: '0 auto', maxWidth: 300, fontSize: 12, lineHeight: '17px', textAlign: 'center', alignItems: 'flex-start' }}>
              <Icon name="shield" size={14} stroke={1.8} style={{ flex: 'none', marginTop: 1 }} />
              {t('safetyLine')}
            </p>
          )}
          {conv.scheduledCall && (
            <p className="meta num" style={{ textAlign: 'center' }}>{t('callScheduledFor', { when: new Intl.DateTimeFormat(locale, { weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(conv.scheduledCall.at) })}</p>
          )}
          {conv.messages.map((m) => {
            const day = dayLabel(m.at, locale);
            const showDay = day !== lastDay;
            lastDay = day;
            return (
              <Fragment key={m.id}>
                {showDay && <p className="label" style={{ textAlign: 'center', marginTop: 4 }}>{isToday(m.at) ? t('today') : day}</p>}
                <MessageView
                  pinned={!!conv.pins?.some((p) => p.messageId === m.id)}
                  onPin={() => {
                    setOpen(null);
                    const existing = conv.pins?.find((p) => p.messageId === m.id);
                    if (existing) { setPinning({ message: m, pin: existing }); return; }
                    // One tap pins the whole sentence as an expression; details can be added from the toast.
                    const context = sentenceOf(m);
                    const pin = s.pinMessage(conv.id, { messageId: m.id, kind: 'expression', text: context || t('voiceNote'), context, note: m.translation, lang: m.lang ?? target, voice: m.kind === 'voice' || undefined }, false);
                    s.showToast(t('pinSaved'), { label: t('edit'), run: () => setPinning({ message: m, pin }) });
                  }}
                  enter={!initialIds.current?.has(m.id)}
                  m={m}
                  user={user}
                  target={target}
                  open={open === m.id}
                  onToggle={() => setOpen(open === m.id ? null : m.id)}
                  onCorrect={() => { setOpen(null); setCorrecting(m); }}
                  onExplain={() => setExplain(m)}
                  seen={isSeen(conv, m, !!s.typing[conv.id])}
                  seenLabel={m.id === lastMine?.id}
                />
              </Fragment>
            );
          })}
          {s.typing[conv.id] && (
            <div className="msg-in msg-enter"><span className="bubble bubble-in" aria-live="polite"><span className="typing-dots" aria-hidden="true"><span /><span /><span /></span><span className="sr-only">{t('isTyping', { name: user.name.split(' ')[0] })}</span></span></div>
          )}
          <div ref={bottom} />
        </div>
      </div>

      <Composer
        draft={draft}
        setDraft={setDraft}
        inputRef={inputRef}
        onSend={send}
        onPlus={() => setPlusOpen(true)}
        onAi={() => setAiOpen(true)}
        placeholder={t('writeIn', { a: langName(target, locale), b: langName(other, locale) })}
        convId={conv.id}
      />

      <AiSheet open={aiOpen} onClose={() => setAiOpen(false)} target={target} user={user} onPick={(text) => { setDraft(text); setAiOpen(false); setTimeout(() => inputRef.current?.focus(), 50); }} />

      <Sheet open={plusOpen} onClose={() => setPlusOpen(false)} label={t('more')}>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16 }} onClick={() => { setPlusOpen(false); setScheduleOpen(true); }}>
          <Icon name="calendar" size={20} /> <span className="grow">{t('scheduleCall')}</span>
        </button>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16 }} disabled={isNew}>
          <Icon name="camera" size={20} />
          <span className="grow">{t('sendPhoto')}<span className="meta" style={{ display: 'block' }}>{isNew ? t('photosLocked') : ''}</span></span>
        </button>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', fontSize: 16 }} onClick={() => { setPlusOpen(false); navigate('/practice/notebook'); }}>
          <Icon name="bookmark" size={20} /> <span className="grow">{t('openNotebook')}</span>
        </button>
      </Sheet>

      <ScheduleSheet open={scheduleOpen} onClose={() => setScheduleOpen(false)} convId={conv.id} user={user} target={target} />

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} label={t('moreOptions')}>
        <Link to={`/u/${user.id}`} className="row gap-12" style={{ padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16, color: 'var(--ink)' }}><Icon name="profile" size={20} /> {t('viewProfile')}</Link>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16 }} onClick={() => { setMenuOpen(false); setPinsOpen(true); }}><Icon name="bookmark" size={20} /> {t('convNotebook')}</button>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16 }} onClick={() => { setMenuOpen(false); setScheduleOpen(true); }}><Icon name="calendar" size={20} /> {t('scheduleCall')}</button>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16 }} onClick={() => { setMenuOpen(false); setReportOpen(true); }}><Icon name="flag" size={20} /> {t('report')}</button>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', fontSize: 16, color: 'var(--error)' }} onClick={() => { s.block(user.id); s.showToast(t('blockedName', { name: user.name.split(' ')[0] })); navigate('/messages'); }}><Icon name="block" size={20} /> {t('block')}</button>
      </Sheet>
      <ReportSheet user={user} open={reportOpen} onClose={() => setReportOpen(false)} onDone={() => navigate('/messages')} />

      {pinning && <PinSheet key={pinning.pin.id} message={pinning.message} pin={pinning.pin} convId={conv.id} user={user} onClose={() => setPinning(null)} />}
      <ConvNotebook open={pinsOpen} onClose={() => setPinsOpen(false)} pins={conv.pins ?? []} convId={conv.id} user={user} messages={conv.messages} />

      {correcting && <CorrectionSheet message={correcting} convId={conv.id} onClose={() => setCorrecting(null)} />}
      <Sheet open={!!explain} onClose={() => setExplain(null)} title={t('whyThisChange')}>
        {explain?.correction && (
          <>
            <CorrectionDiff original={explain.correction.original} corrected={explain.correction.corrected} />
            <p className="body" style={{ marginTop: 12 }}>{explain.correction.note}</p>
            <div className="row gap-8" style={{ marginTop: 14, flexWrap: 'wrap' }}>
              <button className="chip" onClick={() => openExternal(wiktionaryUrl(explain.correction!.corrected, s.settings.uiLang))}><Icon name="search" size={16} />{t('searchWiktionary')}</button>
              <button className="chip" onClick={() => openExternal(translateUrl(explain.correction!.corrected, target, s.settings.uiLang))}><Icon name="translate" size={16} />{t('translate')}</button>
            </div>
            <button className="btn btn-outline btn-block" style={{ marginTop: 14 }} onClick={() => { setDraft(tIn(target, 'askFollowUp', { text: explain.correction!.corrected })); setExplain(null); }}>
              {t('askName', { name: user.name.split(' ')[0] })}
            </button>
          </>
        )}
      </Sheet>
    </div>
  );
}

function isToday(at: number) {
  return new Date(at).toDateString() === new Date().toDateString();
}

function localClock(offset: number, locale: string) {
  const d = new Date();
  const utc = d.getTime() + d.getTimezoneOffset() * 60000;
  return clock(utc + offset * 3600000, locale);
}

export function CorrectionDiff({ original, corrected }: { original: string; corrected: string }) {
  const segs = useMemo(() => diffWords(original, corrected), [original, corrected]);
  return (
    <p style={{ fontSize: 16, lineHeight: '26px' }}>
      {segs.map((sg, i) =>
        sg.t === 'del' ? (
          <Fragment key={i}>
            <del className="strike">{sg.s}</del>
            {segs[i + 1]?.t === 'ins' && !/\s$/.test(sg.s) ? ' ' : null}
          </Fragment>
        ) : sg.t === 'ins' ? <ins key={i} className="fix">{sg.s}</ins> : <span key={i}>{sg.s}</span>,
      )}
    </p>
  );
}

function MessageView({ m, user, target, open, onToggle, onCorrect, onExplain, onPin, pinned = false, enter = false, seen = false, seenLabel = false }: { m: Message; user: User; target: Lang; open: boolean; onToggle: () => void; onCorrect: () => void; onExplain: () => void; onPin: () => void; pinned?: boolean; enter?: boolean; seen?: boolean; seenLabel?: boolean }) {
  const t = useT();
  const anim = enter ? (m.from === 'me' ? ' msg-enter out' : ' msg-enter') : '';
  const locale = useLocale();
  const s = useStore();
  const mine = m.from === 'me';
  const first = user.name.split(' ')[0];

  if (m.kind === 'correction' && m.correction) {
    const c = m.correction;
    const inNotebook = s.hasCard(c.original, c.corrected);
    return (
      <section className={`card${anim}`} style={{ maxWidth: '88%', alignSelf: mine ? 'flex-end' : 'flex-start', padding: '12px 14px 8px' }} aria-label={mine ? t('yourCorrectionFor', { name: first }) : t('correctionFrom', { name: first })}>
        <p className="row gap-6" style={{ fontSize: 12, lineHeight: '16px', fontWeight: 500, color: 'var(--ink-2)', marginBottom: 8 }}>
          {!mine && <Icon name="check" size={14} stroke={2} color="var(--success)" />}
          {mine ? t('youCorrectedName', { name: first }) : t('nameCorrectedYou', { name: first })}
        </p>
        <CorrectionDiff original={c.original} corrected={c.corrected} />
        {c.note && <p className="small" style={{ marginTop: 6 }}>{c.note}</p>}
        <div className="row between" style={{ marginTop: 4 }}>
          {!mine ? (
            <>
              <button className="btn-tool" style={{ color: 'var(--accent)', fontWeight: 600, paddingLeft: 0 }} onClick={onExplain}>{t('explainMore')}</button>
              <button className="btn-tool row gap-4" onClick={() => {
                if (inNotebook) return;
                s.saveCard({ lang: target, front: c.original, back: c.corrected, note: c.note, source: 'correction' });
                s.showToast(t('addedToNotebook'));
              }}>
                <Icon name="bookmark" size={14} stroke={1.8} />{inNotebook ? t('inNotebook') : t('addToNotebook')}
              </button>
            </>
          ) : (
            <p className="meta num" style={{ fontSize: 12, padding: '8px 0' }}>{clock(m.at, locale)}{c.helpful ? ` · ${t('foundHelpful', { name: first })}` : ''}</p>
          )}
        </div>
      </section>
    );
  }

  if (m.kind === 'call' && m.call) {
    return (
      <p className={`row gap-6 meta num${anim}`} style={{ alignSelf: 'center' }}>
        <Icon name={m.call.video ? 'video' : 'phone'} size={14} />
        {t('callEnded', { n: m.call.minutes })}
      </p>
    );
  }

  const textLang = m.lang ?? target;
  const translation = m.translation;
  return (
    <div id={`msg-${m.id}`} className={(mine ? 'msg-out' : 'msg-in') + anim}>
      {m.kind === 'voice' ? (
        <VoiceBubble m={m} mine={mine} footer={mine ? <span className="row gap-4 meta num" style={{ fontSize: 12 }}>{clock(m.at, locale)}<Receipt seen={seen} label={seen ? t('seen') : t('sent')} />{seenLabel && <span style={{ color: seen ? 'var(--accent)' : undefined, fontWeight: 500 }}>{seen ? t('seen') : t('sent')}</span>}</span> : null} />
      ) : (
        <button className={`bubble ${mine ? 'bubble-out' : 'bubble-in'}`} aria-expanded={open} onClick={onToggle} style={{ textAlign: 'left' }}>
          {m.text}
        </button>
      )}
      {open && m.kind === 'text' && (
        <div className="tools-in" style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start' }}>
          {!mine && translation && (
            <p className="small" style={{ padding: '8px 12px', border: '1px solid var(--line)', borderRadius: 8, width: '100%' }}>
              <span className="label" style={{ display: 'block', marginBottom: 2 }}>{t('translation')}</span>
              {translation}
            </p>
          )}
          <div className="row" style={{ gap: 2, marginTop: 4, flexWrap: 'wrap' }}>
            <button className="btn-tool" onClick={() => { if (!speak(m.text ?? '', textLang)) s.showToast(t('noSpeech')); }}>
              <span className="row gap-4"><Icon name="speaker" size={14} />{t('listen')}</span>
            </button>
            <button className="btn-tool" aria-pressed={pinned} onClick={onPin}>
              <span className="row gap-4"><Icon name="bookmark" size={14} stroke={1.8} />{pinned ? t('pinnedShort') : t('pin')}</span>
            </button>
            {!mine && !translation && (
              <button className="btn-tool" onClick={() => openExternal(translateUrl(m.text ?? '', textLang, s.settings.uiLang))}>
                <span className="row gap-4"><Icon name="translate" size={14} />{t('translate')}</span>
              </button>
            )}
            {!mine && <button className="btn-tool" style={{ color: 'var(--accent)', fontWeight: 600 }} onClick={onCorrect}>{t('correct')}</button>}
            {!mine && (
              <button className="btn-tool" onClick={() => {
                const ok = s.saveCard({ lang: textLang, front: m.text ?? '', back: translation ?? '—', note: t('savedFromChat', { name: first }), source: 'manual' });
                s.showToast(ok ? t('addedToNotebook') : t('alreadyInNotebook'));
              }}>{t('save')}</button>
            )}
            <button className="btn-tool" onClick={() => { navigator.clipboard?.writeText(m.text ?? ''); s.showToast(t('copied')); }}>{t('copy')}</button>
          </div>
        </div>
      )}
      {m.kind === 'voice' && !mine && open && translation && (
        <p className="small tools-in" style={{ padding: '8px 12px', border: '1px solid var(--line)', borderRadius: 8 }}><span className="label" style={{ display: 'block' }}>{t('translation')}</span>{translation}</p>
      )}
      {m.kind === 'voice' && (
        <span className="row" style={{ gap: 2 }}>
          {!mine && <button className="btn-tool" onClick={onToggle} style={{ paddingLeft: 2 }}>{open ? t('hideTranslation') : t('translate')}</button>}
          <button className="btn-tool" aria-pressed={pinned} onClick={onPin}>
            <span className="row gap-4"><Icon name="bookmark" size={14} stroke={1.8} />{pinned ? t('pinnedShort') : t('pin')}</span>
          </button>
        </span>
      )}
      {m.kind === 'text' && (
        <span className="row gap-4 meta num" style={{ fontSize: 12, padding: '0 2px' }}>
          {pinned && <Icon name="bookmark" size={12} stroke={2} color="var(--accent)" aria-label={t('pinnedShort')} />}
          {clock(m.at, locale)}
          {mine && <Receipt seen={seen} label={seen ? t('seen') : t('sent')} />}
          {mine && seenLabel && <span style={{ color: seen ? 'var(--accent)' : undefined, fontWeight: 500 }}>{seen ? t('seen') : t('sent')}</span>}
        </span>
      )}
    </div>
  );
}

function VoiceBubble({ m, mine, footer }: { m: Message; mine: boolean; footer?: React.ReactNode }) {
  const t = useT();
  const s = useStore();
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showTranscript, setShowTranscript] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seconds = m.voice?.seconds ?? 0;
  const bars = useMemo(() => Array.from({ length: 28 }, (_, i) => 6 + Math.round(Math.abs(Math.sin((i + seconds) * 1.7)) * 20)), [seconds]);
  useEffect(() => () => { window.clearInterval(timer.current); audioRef.current?.pause(); }, []);

  const stop = () => {
    window.clearInterval(timer.current);
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    setPlaying(false);
  };
  const play = () => {
    if (playing) return stop();
    setPlaying(true);
    const url = s.audioFor(m.id);
    if (url) {
      const a = new Audio(url);
      a.playbackRate = speed;
      audioRef.current = a;
      a.play();
    } else if (m.voice?.transcript) {
      speak(m.voice.transcript, m.lang ?? 'es', 0.95 * speed);
    }
    const start = Date.now();
    timer.current = window.setInterval(() => {
      const p = Math.min(1, ((Date.now() - start) / 1000) * speed / Math.max(1, seconds));
      setProgress(p);
      if (p >= 1) { stop(); setProgress(0); }
    }, 100);
  };
  const lit = Math.round(progress * bars.length);
  return (
    <>
      <div className={`row gap-10 ${mine ? 'bubble-out' : 'bubble-in'}`} style={{ padding: '8px 12px 8px 8px', width: 264, maxWidth: '100%' }}>
        <button className="press" aria-label={playing ? t('pause') : t('playVoiceNote', { n: seconds })} onClick={play} style={{ width: 36, height: 36, borderRadius: '50%', background: mine ? '#FFFFFF' : 'var(--ink)', color: mine ? 'var(--accent)' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
          <Icon name={playing ? 'pause' : 'play'} size={14} />
        </button>
        <div className="wave grow" aria-hidden="true">
          {bars.map((h, i) => <span key={i} className={i < lit ? 'on' : undefined} style={{ height: h }} />)}
        </div>
        <span className="num" style={{ fontSize: 12 }}>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</span>
      </div>
      <div className="row" style={{ gap: 2 }}>
        {m.voice?.transcript ? <button className="btn-tool" aria-pressed={showTranscript} onClick={() => setShowTranscript(!showTranscript)}>{t('transcript')}</button> : null}
        <button className="btn-tool num" onClick={() => setSpeed(speed === 1 ? 0.75 : speed === 0.75 ? 1.25 : 1)} aria-label={t('playbackSpeed')}>{speed}×</button>
        {footer}
      </div>
      {showTranscript && m.voice?.transcript && <p className="small tools-in" style={{ padding: '8px 12px', border: '1px solid var(--line)', borderRadius: 8 }}>{m.voice.transcript}</p>}
    </>
  );
}

function Composer({ draft, setDraft, inputRef, onSend, onPlus, onAi, placeholder, convId }: { draft: string; setDraft: (v: string) => void; inputRef: React.RefObject<HTMLInputElement>; onSend: () => void; onPlus: () => void; onAi: () => void; placeholder: string; convId: string }) {
  const t = useT();
  const s = useStore();
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const tick = useRef<number | undefined>(undefined);
  const cancelled = useRef(false);

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      cancelled.current = false;
      rec.ondataavailable = (e) => chunks.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const secs = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
        if (!cancelled.current) {
          const url = URL.createObjectURL(new Blob(chunks.current, { type: rec.mimeType }));
          s.sendVoice(convId, secs, url);
          if (secs >= 60) s.showToast(t('challengeVoiceDone'));
        }
      };
      rec.start();
      recRef.current = rec;
      startedAt.current = Date.now();
      setElapsed(0);
      setRecording(true);
      tick.current = window.setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 250);
    } catch {
      s.showToast(t('micDenied'));
    }
  };
  const stopRec = (cancel: boolean) => {
    cancelled.current = cancel;
    window.clearInterval(tick.current);
    recRef.current?.stop();
    setRecording(false);
  };

  if (recording) {
    return (
      <div className="row gap-8" style={{ flex: 'none', borderTop: '1px solid var(--line)', padding: '8px 8px calc(12px + env(safe-area-inset-bottom)) 16px', minHeight: 64 }}>
        <span className="rec-dot" aria-hidden="true" />
        <span className="grow num" style={{ fontSize: 15, fontWeight: 500 }} aria-live="polite">{t('recording')} {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</span>
        <button className="btn btn-ghost" style={{ color: 'var(--ink-2)' }} onClick={() => stopRec(true)}>{t('cancel')}</button>
        <button className="icon-btn filled" aria-label={t('sendVoiceNote')} onClick={() => stopRec(false)}><Icon name="send" size={20} stroke={1.8} /></button>
      </div>
    );
  }

  return (
    <form className="row" style={{ flex: 'none', gap: 4, borderTop: '1px solid var(--line)', padding: '8px 8px calc(12px + env(safe-area-inset-bottom))' }} onSubmit={(e) => { e.preventDefault(); onSend(); }}>
      <button type="button" className="icon-btn" aria-label={t('more')} onClick={onPlus}><Icon name="plus" /></button>
      <label htmlFor="composer" className="sr-only">{t('message')}</label>
      <input id="composer" ref={inputRef} className="field grow" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} autoComplete="off" />
      <button type="button" className="btn btn-ghost" onClick={onAi} style={{ fontSize: 14, gap: 6, padding: '0 8px' }}>
        <Icon name="pen" size={18} stroke={1.7} />{t('help')}
      </button>
      {draft.trim() ? (
        <button type="submit" className="icon-btn filled" aria-label={t('send')}><Icon name="send" size={20} stroke={1.8} /></button>
      ) : (
        <button type="button" className="icon-btn" aria-label={t('recordVoiceNote')} onClick={startRec}><Icon name="mic" /></button>
      )}
    </form>
  );
}

const GLOSSARY: Record<string, Partial<Record<Lang, string>>> = {
  'fed up': { es: 'harto/a', pt: 'farto/a', fr: 'en avoir marre', en: 'fed up' },
  'awesome': { es: 'genial', pt: 'incrível', fr: 'génial', en: 'awesome' },
  'to miss someone': { es: 'extrañar a alguien', pt: 'sentir saudade de alguém', fr: 'quelqu’un me manque', en: 'to miss someone' },
  'weekend': { es: 'fin de semana', pt: 'fim de semana', fr: 'week-end', en: 'weekend' },
  'to get along': { es: 'llevarse bien', pt: 'dar-se bem', fr: 's’entendre', en: 'to get along' },
  'film camera': { es: 'cámara analógica', pt: 'câmera analógica', fr: 'appareil argentique', en: 'film camera' },
  'by the way': { es: 'por cierto', pt: 'aliás', fr: 'au fait', en: 'by the way' },
  'hangover': { es: 'resaca / cruda (MX)', pt: 'ressaca', fr: 'gueule de bois', en: 'hangover' },
};

function AiSheet({ open, onClose, target, user, onPick }: { open: boolean; onClose: () => void; target: Lang; user: User; onPick: (t: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const { me } = useStore();
  const [word, setWord] = useState('');
  const level = me.learning.find((l) => l.lang === target)?.level ?? 'B1';
  const ideas = [1, 2, 3].map((n) => tIn(target, `aiIdea${n}` as 'aiIdea1', { name: user.name.split(' ')[0] }));
  const hit = Object.entries(GLOSSARY).find(([k]) => word.trim().length > 2 && k.includes(word.trim().toLowerCase()));
  return (
    <Sheet open={open} onClose={onClose} title={t('replyHelp')}>
      <p className="small" style={{ marginBottom: 12 }}>{t('replyHelpHint', { lang: langName(target, locale), level })}</p>
      <div className="stack" style={{ borderTop: '1px solid var(--line)' }}>
        {ideas.map((idea) => (
          <button key={idea} className="press" style={{ padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16, lineHeight: '24px' }} onClick={() => onPick(idea)}>{idea}</button>
        ))}
      </div>
      <label htmlFor="how-say" className="field-label" style={{ marginTop: 16 }}>{t('howDoISay', { lang: langName(target, locale) })}</label>
      <div style={{ position: 'relative' }}>
        <Icon name="search" size={18} color="var(--ink-3)" style={{ position: 'absolute', left: 12, top: 13 }} />
        <input id="how-say" className="field" value={word} onChange={(e) => setWord(e.target.value)} placeholder={t('howDoISayPlaceholder')} style={{ paddingLeft: 38 }} />
      </div>
      {word.trim().length > 2 && (
        <div className="card" style={{ marginTop: 10 }}>
          {hit && hit[1][target] ? (
            <div className="row between gap-8">
              <span><span className="label" style={{ display: 'block' }}>{hit[0]}</span><span className="h3">{hit[1][target]}</span></span>
              <button className="btn btn-ghost btn-sm" onClick={() => onPick(hit[1][target]!)}>{t('use')}</button>
            </div>
          ) : (
            <div className="row between gap-8">
              <p className="small">{t('glossaryMiss')}</p>
              <button className="btn btn-ghost btn-sm" style={{ flex: 'none' }} onClick={() => openExternal(translateUrl(word.trim(), me.native[0] ?? 'en', target))}>{t('translate')}</button>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}

function CorrectionSheet({ message, convId, onClose }: { message: Message; convId: string; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const original = message.text ?? '';
  const [corrected, setCorrected] = useState(original);
  const [note, setNote] = useState('');
  const changed = corrected.trim() !== original.trim() && corrected.trim().length > 0;
  const submit = () => {
    s.addCorrection(convId, original, corrected.trim(), note.trim());
    s.showToast(t('correctionSent'));
    onClose();
  };
  return (
    <Sheet open onClose={onClose} title={t('correctMessage')}>
      <p className="label" style={{ marginBottom: 6 }}>{t('preview')}</p>
      <div className="card" style={{ marginBottom: 14 }}>
        {changed ? <CorrectionDiff original={original} corrected={corrected} /> : <p className="body" style={{ color: 'var(--ink-3)' }}>{original}</p>}
      </div>
      <label htmlFor="corr" className="field-label">{t('editTheMessage')}</label>
      <textarea id="corr" className="field" value={corrected} onChange={(e) => setCorrected(e.target.value)} rows={3} />
      <label htmlFor="note" className="field-label" style={{ marginTop: 12 }}>{t('whyOptional')}</label>
      <input id="note" className="field" value={note} maxLength={140} onChange={(e) => setNote(e.target.value)} placeholder={t('whyPlaceholder')} />
      <p className="meta num" style={{ textAlign: 'right', marginTop: 4, fontSize: 12 }}>{note.length}/140</p>
      <button className="btn btn-primary btn-block" style={{ marginTop: 8 }} disabled={!changed} onClick={submit}>{t('sendCorrection')}</button>
    </Sheet>
  );
}

function ScheduleSheet({ open, onClose, convId, user, target }: { open: boolean; onClose: () => void; convId: string; user: User; target: Lang }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const [first, setFirst] = useState<Lang>(target);
  const options = useMemo(() => {
    const out: number[] = [];
    const base = new Date();
    for (let d = 1; d <= 7 && out.length < 4; d++) {
      const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + d);
      const weekday = (date.getDay() + 6) % 7;
      const mine = s.me.availability.find((x) => x.day === weekday);
      const theirs = user.availability.find((x) => x.day === weekday);
      if (mine && theirs && mine.from < theirs.to && theirs.from < mine.to) {
        date.setHours(Math.max(mine.from, theirs.from), 0, 0, 0);
        out.push(date.getTime());
      }
    }
    if (out.length === 0) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 19);
      out.push(d.getTime());
    }
    return out;
  }, [s.me.availability, user.availability]);
  const [pick, setPick] = useState<number>(options[0]);
  return (
    <Sheet open={open} onClose={onClose} title={t('scheduleCall')}>
      <p className="small" style={{ marginBottom: 10 }}>{t('scheduleHint', { name: user.name.split(' ')[0] })}</p>
      <div className="stack gap-8">
        {options.map((o) => (
          <button key={o} className="chip num" style={{ height: 44, justifyContent: 'space-between' }} aria-pressed={pick === o} onClick={() => setPick(o)}>
            {new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(o)}
            <span className="meta" style={{ fontSize: 12 }}>30 min</span>
          </button>
        ))}
      </div>
      <p className="label" style={{ margin: '16px 0 8px' }}>{t('startWith')}</p>
      <div className="row gap-8">
        {[target, s.me.native[0]].map((l) => (
          <button key={l} className="chip grow" style={{ justifyContent: 'center' }} aria-pressed={first === l} onClick={() => setFirst(l)}>{langLabel(l, locale)}</button>
        ))}
      </div>
      <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={() => { s.scheduleCall(convId, pick, first); s.showToast(t('callScheduled')); onClose(); }}>{t('proposeTime')}</button>
    </Sheet>
  );
}

const PIN_KINDS: PinKind[] = ['expression', 'culture', 'word'];

/** Sentence text of a message: what was written, or what was said in a voice note. */
const sentenceOf = (m: Message) => (m.kind === 'voice' ? m.voice?.transcript || '' : m.text ?? '');

function PinSheet({ message, pin, convId, user, onClose }: { message: Message; pin: Pin; convId: string; user: User; onClose: () => void }) {
  const t = useT();
  const s = useStore();
  const context = pin.context;
  const [text, setText] = useState(pin.text);
  const [kind, setKind] = useState<PinKind>(pin.kind);
  const [note, setNote] = useState(pin.note ?? '');
  const [review, setReview] = useState(false);
  const who = message.from === 'me' ? t('you') : user.name.split(' ')[0];
  const inReview = s.hasCard(pin.text, pin.note || pin.context);

  const save = () => {
    s.updatePin(convId, pin.id, { kind, text: text.trim() || pin.text, note: note.trim() || undefined }, review);
    s.showToast(t('pinUpdated'));
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title={t('pinEditTitle')}>
      <p className="label" style={{ marginBottom: 6 }}>{t('pinFrom', { name: who })}</p>
      <blockquote className="small" style={{ margin: 0, padding: '10px 12px', borderLeft: '2px solid var(--accent-line)', background: 'var(--surface)', borderRadius: '0 8px 8px 0' }}>
        {message.kind === 'voice' && <span className="row gap-4 meta" style={{ marginBottom: context ? 4 : 0 }}><Icon name="mic" size={12} />{t('voiceNoteSeconds', { n: message.voice?.seconds ?? 0 })}</span>}
        {context && <span style={{ color: 'var(--ink)' }}>{context}</span>}
      </blockquote>

      <div className="row gap-8" role="group" aria-label={t('pinKind')} style={{ marginTop: 16, flexWrap: 'wrap' }}>
        {PIN_KINDS.map((k) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{t(`pinKind_${k}`)}</button>)}
      </div>

      <label htmlFor="pin-text" className="field-label" style={{ marginTop: 16 }}>{t('pinWhat')}</label>
      <input id="pin-text" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('pinWhatHint')} />
      <p className="meta" style={{ marginTop: 4 }}>{t('pinWhatTip')}</p>

      <label htmlFor="pin-note" className="field-label" style={{ marginTop: 12 }}>{t('pinNote')}</label>
      <input id="pin-note" className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('pinNoteHint')} />

      {!inReview && <div style={{ marginTop: 8 }}><Switch checked={review} onChange={setReview} label={t('pinAlsoReview')} hint={t('pinAlsoReviewHint')} /></div>}

      <button className="btn btn-primary btn-block" style={{ marginTop: 12 }} onClick={save}>{t('saveChanges')}</button>
      <button className="btn btn-block" style={{ marginTop: 4, color: 'var(--error)' }} onClick={() => { s.unpin(convId, pin.id); s.showToast(t('unpinned')); onClose(); }}>{t('unpin')}</button>
    </Sheet>
  );
}

function Highlight({ text, part }: { text: string; part: string }) {
  const i = part ? text.toLowerCase().indexOf(part.toLowerCase()) : -1;
  if (i < 0 || part === text) return <>{text}</>;
  return <>{text.slice(0, i)}<mark style={{ background: 'var(--accent-tint)', color: 'var(--ink)', borderRadius: 3 }}>{text.slice(i, i + part.length)}</mark>{text.slice(i + part.length)}</>;
}

function ConvNotebook({ open, onClose, pins, convId, user, messages }: { open: boolean; onClose: () => void; pins: Pin[]; convId: string; user: User; messages: Message[] }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const [filter, setFilter] = useState<PinKind | 'all'>('all');
  const list = pins.filter((p) => filter === 'all' || p.kind === filter);
  const first = user.name.split(' ')[0];

  const goTo = (p: Pin) => {
    onClose();
    window.setTimeout(() => {
      const el = document.getElementById(`msg-${p.messageId}`);
      if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el.classList.add('flash');
      window.setTimeout(() => el.classList.remove('flash'), 1600);
    }, 220);
  };
  const listen = (p: Pin) => {
    const url = p.voice ? s.audioFor(p.messageId) : undefined;
    if (url) { new Audio(url).play().catch(() => undefined); return; }
    if (!speak(p.text, p.lang)) s.showToast(t('noSpeech'));
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('convNotebook')}>
      <p className="small" style={{ marginTop: -4 }}>{t('convNotebookIntro', { name: first })}</p>
      {pins.length > 0 && (
        <div className="row gap-8" role="group" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <button className="chip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>{t('all')}</button>
          {PIN_KINDS.map((k) => <button key={k} className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{t(`pinKindPlural_${k}`)}</button>)}
        </div>
      )}
      {pins.length === 0 ? (
        <Empty title={t('noPinsTitle')} body={t('noPinsBody')} />
      ) : (
        <ul style={{ marginTop: 8 }}>
          {list.map((p) => (
            <li key={p.id} style={{ padding: '14px 0', borderBottom: '1px solid var(--line-soft)' }}>
              <p className="label">{t(`pinKind_${p.kind}`)}</p>
              <p className="body" style={{ fontWeight: 600, marginTop: 2 }}>{p.text}</p>
              {p.note && <p className="small" style={{ marginTop: 2 }}>{p.note}</p>}
              {p.context && p.context !== p.text && (
                <p className="small" style={{ marginTop: 8, padding: '6px 10px', borderLeft: '2px solid var(--line)', color: 'var(--ink-2)' }}>
                  “<Highlight text={p.context} part={p.text} />”
                </p>
              )}
              <div className="row between" style={{ marginTop: 6 }}>
                <span className="meta num ellipsis" style={{ minWidth: 0 }}>{t(p.by === 'me' ? 'pinnedByYou' : 'pinnedByName', { name: first })} · {new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(p.at)}</span>
                <span className="row" style={{ gap: 0, flex: 'none' }}>
                  <button className="icon-btn" aria-label={t(p.kind === 'culture' ? 'searchWikipedia' : 'searchWiktionary')} onClick={() => openExternal(p.kind === 'culture' ? wikipediaUrl(p.text, s.settings.uiLang) : wiktionaryUrl(p.text, s.settings.uiLang))}><Icon name="search" size={18} /></button>
                  <button className="icon-btn" aria-label={t('listen')} onClick={() => listen(p)}><Icon name={p.voice ? 'play' : 'speaker'} size={18} /></button>
                  {messages.some((m) => m.id === p.messageId) && <button className="btn-tool" style={{ whiteSpace: 'nowrap' }} onClick={() => goTo(p)}>{t('seeInChat')}</button>}
                  <button className="icon-btn" aria-label={t('unpin')} onClick={() => { s.unpin(convId, p.id); s.showToast(t('unpinned')); }}><Icon name="trash" size={18} /></button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}
