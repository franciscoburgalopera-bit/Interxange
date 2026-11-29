import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CHALLENGES, useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { Avatar, Empty, Flag, Sheet, TopBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { countryName, langLabel, langName, longDate, speak } from '../lib';
import type { Room } from '../data/types';

const BANDS = ['beginner', 'intermediate', 'advanced'] as const;

export default function Practice() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const due = s.cards.filter((c) => c.due <= Date.now());
  const level = Math.floor(s.xp / 100);
  const [band, setBand] = useState<(typeof BANDS)[number]>(() => {
    const lv = s.me.learning.find((l) => l.lang === s.activeLang)?.level ?? 'B1';
    return lv.startsWith('A') ? 'beginner' : lv.startsWith('B') ? 'intermediate' : 'advanced';
  });
  const rooms = s.rooms.filter((r) => r.lang === s.activeLang && r.band === band);
  const events = useMemo(() => {
    const mine = s.events.filter((e) => e.lang === s.activeLang);
    return (mine.length ? mine : s.events).sort((a, b) => a.at - b.at);
  }, [s.events, s.activeLang]);
  const sample = due[0];

  return (
    <div className="screen">
      <div className="scroll">
        <header className="page-header row between">
          <h1 className="h1">{t('tabPractice')}</h1>
          <p className="row gap-6 num" style={{ fontSize: 14, fontWeight: 600 }}>
            <Icon name="flame" size={18} color="#B4441B" stroke={1.7} />{t('streakDays', { n: s.streak })}
          </p>
        </header>

        <section className="card" style={{ margin: '18px 16px 0', padding: 16 }} aria-label={t('notebook')}>
          <p className="label" style={{ color: 'var(--ink-2)', fontSize: 13 }}>{t('notebook')}</p>
          <p className="num" style={{ marginTop: 2, fontSize: 24, lineHeight: '30px', fontWeight: 600, letterSpacing: '-0.015em' }}>
            {due.length ? t('cardsDue', { n: due.length }) : t('allCaughtUp')}
          </p>
          <p className="small" style={{ marginTop: 4 }}>
            {sample ? <>{t('madeFromCorrections')} <span style={{ color: 'var(--success)', fontWeight: 600 }}>{sample.back}</span></> : t('nextReviewSoon')}
          </p>
          <div className="row gap-8" style={{ marginTop: 14 }}>
            <Link to="/practice/review" className={`btn btn-primary grow${due.length ? '' : ' disabled'}`} aria-disabled={!due.length} onClick={(e) => { if (!due.length) e.preventDefault(); }} style={due.length ? undefined : { opacity: 0.45 }}>
              {t('reviewNow', { n: Math.max(1, Math.round(due.length / 3)) })}
            </Link>
            <Link to="/practice/notebook" className="btn btn-outline">{t('allCards')}</Link>
          </div>
        </section>

        <h2 className="section-title pad" style={{ marginTop: 28 }}>{t('weeklyChallenges')}</h2>
        <p className="meta num pad" style={{ marginBottom: 6 }}>{t('levelProgress', { level, xp: s.xp % 100 })}</p>
        <ul className="pad">
          {CHALLENGES.map((c) => {
            const done = Math.min(c.target, s.challenge[c.id]);
            const complete = done >= c.target;
            return (
              <li key={c.id} style={{ padding: '14px 0', borderBottom: '1px solid var(--line-soft)' }}>
                <div className="row gap-12" style={{ alignItems: 'baseline' }}>
                  <p className="grow" style={{ fontSize: 16, lineHeight: '22px', fontWeight: 500 }}>{t(`challenge_${c.id}`, { lang: langName(s.activeLang, locale), mine: langName(s.me.native[0], locale) })}</p>
                  <p className="num" style={{ fontSize: 13, fontWeight: 600, color: complete ? 'var(--success)' : 'var(--ink)' }}>{complete ? t('done') : t('xOfY', { x: done, y: c.target })}</p>
                </div>
                <div className="bar" style={{ marginTop: 10 }}><span style={{ width: `${(done / c.target) * 100}%`, background: complete ? 'var(--success)' : undefined }} /></div>
                <p className="meta num" style={{ fontSize: 12, marginTop: 6 }}>{complete ? t('pointsEarned', { n: c.points }) : t('points', { n: c.points })}</p>
              </li>
            );
          })}
        </ul>

        <div className="row between pad" style={{ marginTop: 28, alignItems: 'baseline' }}>
          <h2 className="section-title">{t('voiceRooms')}</h2>
          <p className="meta num">{t('liveIn', { n: s.rooms.filter((r) => r.lang === s.activeLang).length, lang: langName(s.activeLang, locale) })}</p>
        </div>
        <nav className="utabs" style={{ margin: '8px 16px 0' }} aria-label={t('roomLevel')}>
          {BANDS.map((b) => <button key={b} aria-pressed={band === b} onClick={() => setBand(b)}>{t(`band_${b}`)}</button>)}
        </nav>
        <ul className="pad">
          {rooms.length === 0 && <li className="small" style={{ padding: '16px 0' }}>{t('noRoomsBand')}</li>}
          {rooms.map((r) => (
            <li key={r.id} className="row gap-12" style={{ padding: '14px 0', borderBottom: '1px solid var(--line-soft)' }}>
              <div className="grow">
                <p style={{ fontSize: 16, lineHeight: '22px', fontWeight: 500 }}>{r.title}</p>
                <p className="row gap-6 meta-2 num" style={{ marginTop: 3 }}>
                  <span role="img" aria-label={t('live')} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--live)' }} />
                  {r.levels} · {t('speakingListening', { a: r.speakers.length, b: r.listeners })}
                </p>
              </div>
              <Link to={`/practice/room/${r.id}`} className="btn btn-outline btn-sm accent-text">{t('join')}</Link>
            </li>
          ))}
        </ul>
        <p className="meta pad" style={{ marginTop: 10 }}>{t(`bandNote_${band}`)}</p>

        <h2 className="section-title pad" style={{ margin: '28px 0 12px' }}>{t('culturalEvents')}</h2>
        <div className="hscroll" style={{ gap: 12, padding: '0 16px 28px' }}>
          {events.map((e) => {
            const going = s.rsvps.includes(e.id);
            return (
              <article key={e.id} style={{ flex: 'none', width: 260 }}>
                <Link to={`/practice/event/${e.id}`} style={{ color: 'var(--ink)' }}>
                  {e.photo ? <img className="photo" src={e.photo} alt="" style={{ height: 150 }} /> : <div className="photo" style={{ height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Flag code={e.country} size={48} /></div>}
                  <p className="row gap-6 meta-2" style={{ marginTop: 10 }}><Flag code={e.country} size={16} />{t('hostedFrom', { country: countryName(e.country, locale), lang: langName(e.lang, locale) })}</p>
                  <p style={{ marginTop: 4, fontSize: 16, lineHeight: '22px', fontWeight: 600 }}>{e.title}</p>
                  <p className="meta-2 num" style={{ marginTop: 4 }}>{longDate(e.at, locale)} · {t('goingCount', { n: e.going + (going ? 1 : 0) })}</p>
                </Link>
                <button className={`btn btn-sm ${going ? 'btn-outline' : 'btn-primary'}`} style={{ marginTop: 10 }} onClick={() => { s.toggleRsvp(e.id); s.showToast(going ? t('spotReleased') : t('spotSaved')); }}>
                  {going ? <><Icon name="check" size={16} stroke={2} />{t('going')}</> : t('saveSpot')}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Review() {
  const t = useT();
  const s = useStore();
  const navigate = useNavigate();
  const [queue] = useState(() => s.cards.filter((c) => c.due <= Date.now()).map((c) => c.id));
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [stats, setStats] = useState({ again: 0, good: 0 });
  const card = s.cards.find((c) => c.id === queue[idx]);

  if (!card) {
    return (
      <div className="screen">
        <TopBar title={t('review')} back="/practice" />
        <Empty
          title={queue.length ? t('reviewDone') : t('allCaughtUp')}
          body={queue.length ? t('reviewDoneBody', { n: queue.length, again: stats.again }) : t('nextReviewSoon')}
          action={<button className="btn btn-primary btn-sm" onClick={() => navigate('/practice')}>{t('backToPractice')}</button>}
        />
      </div>
    );
  }
  const grade = (g: 0 | 1 | 2 | 3) => {
    s.reviewCard(card.id, g);
    setStats((x) => ({ again: x.again + (g === 0 ? 1 : 0), good: x.good + (g > 0 ? 1 : 0) }));
    setFlipped(false);
    setIdx(idx + 1);
  };
  return (
    <div className="screen">
      <TopBar title={t('review')} subtitle={t('cardXofY', { x: idx + 1, y: queue.length })} back="/practice" />
      <div className="bar" style={{ borderRadius: 0, height: 3 }}><span style={{ width: `${(idx / queue.length) * 100}%` }} /></div>
      <div className="pad stack" style={{ flex: 1, paddingTop: 24, paddingBottom: 24 }}>
        <button className="flashcard" onClick={() => setFlipped(!flipped)} aria-label={flipped ? t('showFront') : t('showAnswer')} style={{ width: '100%' }}>
          <div className={`flashcard-inner${flipped ? ' flipped' : ''}`}>
            <div className="flashcard-face">
              <p className="label">{card.source === 'forum' ? t('fromForum') : t('youWrote')}</p>
              <p style={{ fontSize: 22, lineHeight: '30px', fontWeight: 500 }}>{card.front}</p>
              <p className="meta" style={{ marginTop: 'auto' }}>{t('tapToReveal')}</p>
            </div>
            <div className="flashcard-face flashcard-back">
              <p className="label">{t('correctVersion')}</p>
              <p style={{ fontSize: 22, lineHeight: '30px', fontWeight: 600, color: 'var(--success)' }}>{card.back}</p>
              <p className="small">{card.note}</p>
            </div>
          </div>
        </button>
        <button className="btn btn-ghost" style={{ alignSelf: 'center', marginTop: 12 }} onClick={() => { if (!speak(card.back, card.lang)) s.showToast(t('noSpeech')); }}>
          <Icon name="speaker" size={18} />{t('listen')}
        </button>
        <div style={{ marginTop: 'auto' }}>
          {flipped ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
              {(['again', 'hard', 'good', 'easy'] as const).map((g, i) => (
                <button key={g} className={`btn ${g === 'good' ? 'btn-primary' : 'btn-outline'}`} style={{ padding: 0, fontSize: 15 }} onClick={() => grade(i as 0 | 1 | 2 | 3)}>{t(`grade_${g}`)}</button>
              ))}
            </div>
          ) : (
            <button className="btn btn-primary btn-block" onClick={() => setFlipped(true)}>{t('showAnswer')}</button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Notebook() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const cards = s.cards.filter((c) => (c.front + c.back + c.note).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.due - b.due);
  return (
    <div className="screen">
      <TopBar title={t('notebook')} subtitle={t('cardsTotal', { n: s.cards.length })} back="/practice" />
      <div className="scroll">
        <div className="pad" style={{ padding: '12px 16px' }}>
          <label htmlFor="nb-search" className="sr-only">{t('search')}</label>
          <input id="nb-search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchNotebook')} />
        </div>
        {cards.length === 0 && <Empty title={t('noCards')} body={t('noCardsBody')} />}
        <ul>
          {cards.map((c) => (
            <li key={c.id} className="list-row" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <p className="small" style={{ textDecoration: c.source === 'correction' ? 'line-through' : 'none', textDecorationColor: 'var(--error)' }}>{c.front}</p>
                <p className="body" style={{ fontWeight: 600, color: c.source === 'correction' ? 'var(--success)' : 'var(--ink)' }}>{c.back}</p>
                <p className="meta" style={{ marginTop: 2 }}>{langLabel(c.lang, locale)} · {c.due <= Date.now() ? t('dueNow') : t('dueOn', { date: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(c.due) })}</p>
              </div>
              <button className="icon-btn" aria-label={t('listen')} onClick={() => speak(c.back, c.lang)}><Icon name="speaker" size={20} /></button>
              <button className="icon-btn" aria-label={t('delete')} onClick={() => setConfirm(c.id)}><Icon name="trash" size={20} /></button>
            </li>
          ))}
        </ul>
      </div>
      <Sheet open={!!confirm} onClose={() => setConfirm(null)} title={t('deleteCardTitle')}>
        <p className="small">{t('deleteCardBody')}</p>
        <div className="row gap-8" style={{ marginTop: 16 }}>
          <button className="btn btn-outline grow" onClick={() => setConfirm(null)}>{t('cancel')}</button>
          <button className="btn grow" style={{ background: 'var(--error)', color: '#FFFFFF' }} onClick={() => { if (confirm) s.deleteCard(confirm); setConfirm(null); s.showToast(t('cardDeleted')); }}>{t('delete')}</button>
        </div>
      </Sheet>
    </div>
  );
}

export function RoomView() {
  const { id } = useParams();
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const room = s.rooms.find((r) => r.id === id) as Room | undefined;
  const [hand, setHand] = useState(false);
  const [speaking, setSpeaking] = useState(0);
  const [onStage, setOnStage] = useState(false);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const i = window.setInterval(() => setSpeaking((x) => x + 1), 1800);
    return () => window.clearInterval(i);
  }, []);
  useEffect(() => {
    if (!hand) return;
    const tmo = window.setTimeout(() => { setOnStage(true); setHand(false); s.showToast(t('invitedToSpeak')); }, 4000);
    return () => window.clearTimeout(tmo);
  }, [hand]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!room) return null;
  const speakers = room.speakers.map((sid) => s.user(sid));
  const stage = onStage ? [...speakers, s.me] : speakers;
  const active = stage[speaking % stage.length];
  return (
    <div className="screen">
      <TopBar title={room.title} subtitle={`${langLabel(room.lang, locale)} · ${room.levels}`} back="/practice" />
      <div className="scroll pad" style={{ paddingTop: 16 }}>
        <p className="small card" style={{ background: 'var(--surface)', borderColor: 'transparent' }}>{t('roomRules')}</p>
        <p className="label" style={{ margin: '20px 0 12px' }}>{t('onStage')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 16 }}>
          {stage.map((u) => {
            const isActive = u.id === active.id && !(u.id === 'me' && muted);
            return (
              <div key={u.id} className="stack gap-6" style={{ alignItems: 'center', textAlign: 'center' }}>
                <span style={{ display: 'inline-flex', borderRadius: '50%', padding: 3, boxShadow: isActive ? '0 0 0 2px var(--accent)' : '0 0 0 2px transparent', transition: 'box-shadow 200ms ease' }}>
                  <Avatar user={u} size={72} />
                </span>
                <span style={{ fontSize: 13, fontWeight: 600 }}>{u.id === 'me' ? t('you') : u.name.split(' ')[0]}</span>
                <span className="meta" style={{ fontSize: 12 }}>{u.id === room.hostId ? t('host') : u.id === 'me' && muted ? t('muted') : t('roleSpeaker')}</span>
              </div>
            );
          })}
        </div>
        <p className="meta num" style={{ marginTop: 24 }}>{t('listeningCount', { n: room.listeners + (onStage ? 0 : 1) })}</p>
      </div>
      <div className="row gap-8" style={{ flex: 'none', padding: '10px 16px calc(12px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--line)' }}>
        <button className="btn btn-outline" onClick={() => navigate('/practice')}><Icon name="leave" size={18} />{t('leaveQuietly')}</button>
        {onStage ? (
          <button className={`btn grow ${muted ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMuted(!muted)}><Icon name={muted ? 'mic' : 'micOff'} size={18} />{muted ? t('unmute') : t('mute')}</button>
        ) : (
          <button className={`btn grow ${hand ? 'btn-outline' : 'btn-primary'}`} aria-pressed={hand} onClick={() => setHand(!hand)}><Icon name="hand" size={18} />{hand ? t('handRaised') : t('raiseHand')}</button>
        )}
      </div>
    </div>
  );
}

export function EventView() {
  const { id } = useParams();
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const e = s.events.find((x) => x.id === id);
  if (!e) return null;
  const host = s.user(e.hostId);
  const going = s.rsvps.includes(e.id);
  const addToCalendar = () => {
    const fmt = (d: number) => new Date(d).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `DTSTART:${fmt(e.at)}`, `DTEND:${fmt(e.at + e.minutes * 60000)}`, `SUMMARY:${e.title}`, 'DESCRIPTION:Interxange', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'interxange-event.ics';
    a.click();
  };
  return (
    <div className="screen">
      <TopBar title={t('event')} back="/practice" />
      <div className="scroll">
        {e.photo && <img src={e.photo} alt="" style={{ width: '100%', height: 240, objectFit: 'cover' }} />}
        <div className="pad" style={{ paddingTop: 18, paddingBottom: 24 }}>
          <p className="row gap-6 meta-2"><Flag code={e.country} size={16} />{t('hostedFrom', { country: countryName(e.country, locale), lang: langName(e.lang, locale) })}</p>
          <h1 className="h1" style={{ marginTop: 6 }}>{e.title}</h1>
          <p className="body-2 num" style={{ marginTop: 8 }}>{longDate(e.at, locale)} · {e.minutes} min</p>
          <p className="body" style={{ marginTop: 16 }}>{e.description}</p>
          <div className="row gap-10" style={{ marginTop: 20 }}>
            <Avatar user={host} size={40} />
            <p className="small"><span className="strong">{host.name}</span><br />{t('host')}</p>
          </div>
          <p className="meta num" style={{ marginTop: 16 }}>{t('goingCount', { n: e.going + (going ? 1 : 0) })}</p>
        </div>
      </div>
      <div className="row gap-8" style={{ flex: 'none', padding: '10px 16px calc(12px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--line)' }}>
        <button className="btn btn-outline" onClick={addToCalendar}><Icon name="calendar" size={18} />{t('addToCalendar')}</button>
        <button className={`btn grow ${going ? 'btn-outline' : 'btn-primary'}`} onClick={() => { s.toggleRsvp(e.id); s.showToast(going ? t('spotReleased') : t('spotSaved')); }}>
          {going ? t('going') : t('saveSpot')}
        </button>
      </div>
    </div>
  );
}
