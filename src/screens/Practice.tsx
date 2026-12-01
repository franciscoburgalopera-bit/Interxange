import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CHALLENGES, useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { Avatar, Empty, Flag, SectionIcon, Sheet, TopBar, UnderlineInk } from '../components/ui';
import { Icon } from '../components/Icon';
import { countryName, langLabel, langName, longDate, openExternal, speak, wikipediaUrl, wiktionaryUrl } from '../lib';
import type { EventItem, EventKind, Room } from '../data/types';

const BANDS = ['beginner', 'intermediate', 'advanced'] as const;

const CHALLENGE_COLORS: Record<string, string> = { voiceNote: 'var(--pink)', correct: 'var(--indigo)', call: 'var(--green)' };

export const KIND_STYLE: Record<EventKind, { text: string; dot: string; tint: string }> = {
  discussion: { text: 'var(--indigo-text)', dot: 'var(--indigo)', tint: 'var(--indigo-tint)' },
  workshop: { text: 'var(--orange-text)', dot: 'var(--orange)', tint: 'var(--orange-tint)' },
  culture: { text: 'var(--pink-text)', dot: 'var(--pink)', tint: 'var(--pink-tint)' },
  qa: { text: 'var(--teal-text)', dot: 'var(--teal)', tint: 'var(--teal-tint)' },
};

export function isLive(e: EventItem) {
  return e.at <= Date.now() && Date.now() < e.at + e.minutes * 60000;
}

function EventCover({ e, height }: { e: EventItem; height: number }) {
  const s = useStore();
  if (e.photo) return <img className="photo" src={e.photo} alt="" style={{ height }} />;
  // Discussions without a photo show the people taking part on a tinted panel.
  const people = (e.speakers ?? [e.hostId]).slice(0, 3).map((id) => s.user(id));
  return (
    <div className="photo" style={{ height, background: KIND_STYLE[e.kind].tint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span className="row">
        {people.map((u, i) => (
          <span key={u.id} style={{ marginLeft: i ? -14 : 0, borderRadius: '50%', boxShadow: '0 0 0 3px var(--bg)', display: 'inline-flex' }}>
            <Avatar user={u} size={64} flag={false} />
          </span>
        ))}
      </span>
    </div>
  );
}

function LiveBadge({ label }: { label: string }) {
  return (
    <span className="row gap-6" style={{ position: 'absolute', left: 10, top: 10, background: 'var(--red)', color: '#FFFFFF', borderRadius: 6, padding: '3px 8px', fontSize: 12, fontWeight: 700 }}>
      <span className="rec-dot" style={{ width: 6, height: 6, background: '#FFFFFF' }} aria-hidden="true" />
      {label}
    </span>
  );
}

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
  // Challenges completed since the last visit celebrate once: bar fills, flame hops, points float up.
  const [celebrate] = useState(() => CHALLENGES.filter((c) => s.challenge[c.id] >= c.target && !s.celebrated.includes(c.id)).map((c) => c.id as string));
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    if (!celebrate.length) return;
    s.markCelebrated(celebrate);
    const tm = window.setTimeout(() => setFilled(true), 60);
    return () => window.clearTimeout(tm);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="screen">
      <div className="scroll">
        <header className="page-header row between">
          <h1 className="h1">{t('tabPractice')}</h1>
          <p className="row gap-6 num" style={{ fontSize: 14, fontWeight: 600 }}>
            <span className={celebrate.length ? 'flame-hop' : undefined} style={{ display: 'inline-flex' }}><Icon name="flame" size={18} color="var(--orange)" stroke={1.7} /></span>{t('streakDays', { n: s.streak })}
          </p>
        </header>

        <section className="card" style={{ margin: '18px 16px 0', padding: 16, background: 'var(--indigo-tint)', borderColor: 'var(--indigo-line)' }} aria-label={t('notebook')}>
          <p className="row gap-8" style={{ color: 'var(--indigo-text)', fontSize: 13, fontWeight: 600 }}><SectionIcon icon="bookmark" color="var(--indigo)" />{t('notebook')}</p>
          <p className="num" style={{ marginTop: 2, fontSize: 24, lineHeight: '30px', fontWeight: 600, letterSpacing: '-0.015em' }}>
            {due.length ? t('cardsDue', { n: due.length }) : t('allCaughtUp')}
          </p>
          <p className="small num" style={{ marginTop: 2 }}>
            {t('pinsInNotebook', { n: s.conversations.reduce((n, c) => n + (c.pins?.length ?? 0), 0) })}
          </p>
          <p className="small" style={{ marginTop: 4 }}>
            {sample ? <>{t('madeFromCorrections')} <span style={{ color: 'var(--success)', fontWeight: 600 }}>{sample.back}</span></> : t('nextReviewSoon')}
          </p>
          <div className="row gap-8" style={{ marginTop: 14 }}>
            <Link to="/practice/review" className={`btn btn-primary grow${due.length ? '' : ' disabled'}`} aria-disabled={!due.length} onClick={(e) => { if (!due.length) e.preventDefault(); }} style={due.length ? undefined : { opacity: 0.45 }}>
              {t('reviewNow', { n: Math.max(1, Math.round(due.length / 3)) })}
            </Link>
            <Link to="/practice/notebook" className="btn btn-outline">{t('openNotebookShort')}</Link>
          </div>
        </section>

        <Link to="/practice/level" className="card row gap-12 press" style={{ margin: '12px 16px 0', padding: 16, color: 'var(--ink)' }}>
          <SectionIcon icon="sparkle" color="var(--teal)" />
          <span className="grow">
            <span style={{ display: 'block', fontSize: 16, lineHeight: '22px', fontWeight: 600 }}>{t('levelTitle')}</span>
            <span className="small" style={{ display: 'block', marginTop: 2 }}>
              {(() => {
                const r = s.levelChecks.find((x) => x.lang === s.activeLang);
                return r ? t('levelCardLast', { lang: langName(s.activeLang, locale), range: !r.low ? 'A1' : !r.high ? `${r.low}+` : `${r.low}–${r.high}` }) : t('levelCardBody');
              })()}
            </span>
          </span>
          <Icon name="chevron" size={18} color="var(--ink-3)" />
        </Link>

        <h2 className="section-title pad row gap-10" style={{ marginTop: 28 }}><SectionIcon icon="flame" color="var(--orange)" />{t('weeklyChallenges')}</h2>
        <p className="meta num pad" style={{ marginBottom: 6, marginTop: 4 }}>{t('levelProgress', { level, xp: s.xp % 100 })}</p>
        <ul className="pad">
          {CHALLENGES.map((c) => {
            const done = Math.min(c.target, s.challenge[c.id]);
            const complete = done >= c.target;
            const party = celebrate.includes(c.id);
            // A just-completed challenge starts one step short, then fills and turns green.
            const pct = party && !filled ? ((c.target - 1) / c.target) * 100 : (done / c.target) * 100;
            return (
              <li key={c.id} style={{ padding: '14px 0', borderBottom: '1px solid var(--line-soft)', position: 'relative' }}>
                {party && <span className="points-float num" aria-hidden="true">+{c.points}</span>}
                <div className="row gap-12" style={{ alignItems: 'baseline' }}>
                  <p className="grow" style={{ fontSize: 16, lineHeight: '22px', fontWeight: 500 }}>{t(`challenge_${c.id}`, { lang: langName(s.activeLang, locale), mine: langName(s.me.native[0], locale) })}</p>
                  <p className="num" style={{ fontSize: 13, fontWeight: 600, color: complete ? 'var(--success)' : 'var(--ink)' }}>{complete ? t('done') : t('xOfY', { x: done, y: c.target })}</p>
                </div>
                <div className="bar" style={{ marginTop: 10 }}><span className={party ? 'celebrate' : undefined} style={{ width: `${pct}%`, background: complete && (!party || filled) ? 'var(--green)' : CHALLENGE_COLORS[c.id] }} /></div>
                <p className="meta num" style={{ fontSize: 12, marginTop: 6 }}>{complete ? t('pointsEarned', { n: c.points }) : t('points', { n: c.points })}</p>
              </li>
            );
          })}
        </ul>

        {s.rooms.length === 0 ? (
          <>
            <h2 className="section-title pad row gap-10" style={{ margin: '28px 0 8px' }}><SectionIcon icon="mic" color="var(--green)" />{t('voiceRooms')}</h2>
            <p className="small pad">{t('roomsComingSoon')}</p>
          </>
        ) : (<>
        <div className="row between pad" style={{ marginTop: 28, alignItems: 'baseline' }}>
          <h2 className="section-title row gap-10" style={{ alignSelf: 'center' }}><SectionIcon icon="mic" color="var(--green)" />{t('voiceRooms')}</h2>
          <p className="meta num">{t('liveIn', { n: s.rooms.filter((r) => r.lang === s.activeLang).length, lang: langName(s.activeLang, locale) })}</p>
        </div>
        <nav className="utabs" style={{ margin: '8px 16px 0' }} aria-label={t('roomLevel')}>
          {BANDS.map((b) => <button key={b} aria-pressed={band === b} onClick={() => setBand(b)}>{t(`band_${b}`)}</button>)}
          <UnderlineInk />
        </nav>
        <ul className="pad">
          {rooms.length === 0 && <li className="small" style={{ padding: '16px 0' }}>{t('noRoomsBand')}</li>}
          {rooms.map((r) => (
            <li key={r.id} className="row gap-12" style={{ padding: '14px 0', borderBottom: '1px solid var(--line-soft)' }}>
              <div className="grow">
                <p style={{ fontSize: 16, lineHeight: '22px', fontWeight: 500 }}>{r.title}</p>
                <p className="row gap-6 meta-2 num" style={{ marginTop: 6 }}>
                  <span className="row" aria-hidden="true" style={{ marginRight: 2 }}>
                    {r.speakers.slice(0, 3).map((sid, i) => (
                      <span key={sid} style={{ marginLeft: i ? -8 : 0, borderRadius: '50%', boxShadow: '0 0 0 2px var(--bg)', display: 'inline-flex' }}><Avatar user={s.user(sid)} size={24} flag={false} /></span>
                    ))}
                  </span>
                  <span role="img" aria-label={t('live')} style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--live)' }} />
                  {r.levels} · {t('speakingListening', { a: r.speakers.length, b: r.listeners })}
                </p>
              </div>
              <Link to={`/practice/room/${r.id}`} className="btn btn-outline btn-sm accent-text">{t('join')}</Link>
            </li>
          ))}
        </ul>
        <p className="meta pad" style={{ marginTop: 10 }}>{t(`bandNote_${band}`)}</p>
        </>)}

        <h2 className="section-title pad row gap-10" style={{ margin: '28px 0 12px' }}><SectionIcon icon="calendar" color="var(--pink)" />{t('culturalEvents')}</h2>
        {events.length === 0 && <p className="small pad" style={{ paddingBottom: 28 }}>{t('noEventsYet')}</p>}
        <div className="hscroll" style={{ gap: 12, padding: '0 16px 28px' }}>
          {events.map((e) => {
            const going = s.rsvps.includes(e.id);
            const live = isLive(e);
            const k = KIND_STYLE[e.kind];
            return (
              <article key={e.id} style={{ flex: 'none', width: 260 }}>
                <Link to={`/practice/event/${e.id}`} style={{ color: 'var(--ink)', display: 'block', position: 'relative' }}>
                  <EventCover e={e} height={150} />
                  {live && <LiveBadge label={t('liveNow')} />}
                  <p className="row gap-6" style={{ marginTop: 10, fontSize: 13, lineHeight: '18px', fontWeight: 600, color: k.text }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: k.dot }} aria-hidden="true" />
                    {t(`kind_${e.kind}`)} · {t('online')}
                  </p>
                  <p style={{ marginTop: 4, fontSize: 16, lineHeight: '22px', fontWeight: 600 }}>{e.title}</p>
                  <p className="row gap-6 meta-2" style={{ marginTop: 4 }}><Flag code={e.country} size={16} />{t('hostedFrom', { country: countryName(e.country, locale), lang: langName(e.lang, locale) })}</p>
                  <p className="meta-2 num" style={{ marginTop: 2 }}>{live ? t('liveNow') : longDate(e.at, locale)} · {t('goingCount', { n: e.going + (going ? 1 : 0) })}</p>
                </Link>
                {live ? (
                  <Link to={`/practice/live/${e.id}`} className="btn btn-sm" style={{ marginTop: 10, background: 'var(--red)', color: '#FFFFFF' }}>{t('joinNow')}</Link>
                ) : (
                  <button className={`btn btn-sm ${going ? 'btn-outline' : 'btn-primary'}`} style={{ marginTop: 10 }} onClick={() => { s.toggleRsvp(e.id); s.showToast(going ? t('spotReleased') : t('spotSaved')); }}>
                    {going ? <><Icon name="check" size={16} stroke={2} />{t('going')}</> : t('saveSpot')}
                  </button>
                )}
              </article>
            );
          })}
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
  // Everything pinned in any chat, newest first.
  const pins = s.conversations.flatMap((c) => (c.pins ?? []).map((p) => ({ ...p, convId: c.id, userId: c.userId }))).sort((a, b) => b.at - a.at);
  const [tab, setTab] = useState<'pins' | 'cards'>(pins.length ? 'pins' : 'cards');
  const needle = q.toLowerCase();
  const cards = s.cards.filter((c) => (c.front + c.back + c.note).toLowerCase().includes(needle)).sort((a, b) => a.due - b.due);
  const shownPins = pins.filter((p) => (p.text + p.context + (p.note ?? '')).toLowerCase().includes(needle));
  return (
    <div className="screen">
      <TopBar title={t('notebook')} subtitle={t('notebookCounts', { pins: pins.length, cards: s.cards.length })} back="/practice" />
      <div className="scroll">
        <nav className="utabs" style={{ margin: '8px 16px 0' }} aria-label={t('notebook')}>
          <button aria-pressed={tab === 'pins'} onClick={() => setTab('pins')}>{t('notebookTabPins', { n: pins.length })}</button>
          <button aria-pressed={tab === 'cards'} onClick={() => setTab('cards')}>{t('notebookTabCards', { n: s.cards.length })}</button>
          <UnderlineInk />
        </nav>
        <div className="pad" style={{ padding: '12px 16px' }}>
          <label htmlFor="nb-search" className="sr-only">{t('search')}</label>
          <input id="nb-search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchNotebook')} />
        </div>
        {tab === 'pins' && (
          shownPins.length === 0 ? <Empty title={t('noPinsTitle')} body={t('noPinsBody')} /> : (
            <ul>
              {shownPins.map((p) => {
                const who = s.user(p.userId).name.split(' ')[0];
                return (
                  <li key={p.id} className="pad" style={{ padding: '14px 16px', borderBottom: '1px solid var(--line-soft)' }}>
                    <p className="label">{t(`pinKind_${p.kind}`)} · {langLabel(p.lang, locale)}</p>
                    <p className="body" style={{ fontWeight: 600, marginTop: 2 }}>{p.text}</p>
                    {p.note && <p className="small" style={{ marginTop: 2 }}>{p.note}</p>}
                    {p.context && p.context !== p.text && <p className="small" style={{ marginTop: 6, padding: '4px 10px', borderLeft: '2px solid var(--line)', color: 'var(--ink-2)' }}>“{p.context}”</p>}
                    <div className="row between" style={{ marginTop: 4 }}>
                      <span className="meta num ellipsis" style={{ minWidth: 0 }}>{t('pinnedWith', { name: who })} · {new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(p.at)}</span>
                      <span className="row" style={{ gap: 0, flex: 'none' }}>
                        <button className="icon-btn" aria-label={t(p.kind === 'culture' ? 'searchWikipedia' : 'searchWiktionary')} onClick={() => openExternal(p.kind === 'culture' ? wikipediaUrl(p.text, s.settings.uiLang) : wiktionaryUrl(p.text, s.settings.uiLang))}><Icon name="search" size={18} /></button>
                        <button className="icon-btn" aria-label={t('listen')} onClick={() => speak(p.text, p.lang)}><Icon name="speaker" size={18} /></button>
                        <Link to={`/chat/${p.convId}`} className="btn-tool" style={{ whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center' }}>{t('seeInChat')}</Link>
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )
        )}
        {tab === 'cards' && cards.length === 0 && <Empty title={t('noCards')} body={t('noCardsBody')} />}
        {tab === 'cards' && <ul>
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
        </ul>}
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

export function RoomView({ fromEvent = false }: { fromEvent?: boolean }) {
  const { id } = useParams();
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  // A live virtual event opens in the same room layout as voice rooms.
  const ev = fromEvent ? s.events.find((x) => x.id === id) : undefined;
  const room: Room | undefined = ev
    ? { id: ev.id, lang: ev.lang, band: 'intermediate', title: ev.title, levels: t(`kind_${ev.kind}`), hostId: ev.hostId, speakers: ev.speakers ?? [ev.hostId], listeners: ev.going }
    : s.rooms.find((r) => r.id === id);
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
                <span className={isActive ? 'speaking-ring' : undefined} style={{ display: 'inline-flex', borderRadius: '50%', padding: 3, boxShadow: '0 0 0 2px transparent', transition: 'box-shadow 200ms ease' }}>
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
  const live = isLive(e);
  const k = KIND_STYLE[e.kind];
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
        <div style={{ position: 'relative' }}>
          <EventCover e={e} height={240} />
          {live && <LiveBadge label={t('liveNow')} />}
        </div>
        <div className="pad" style={{ paddingTop: 18, paddingBottom: 24 }}>
          <p className="row gap-6" style={{ fontSize: 13, lineHeight: '18px', fontWeight: 600, color: k.text }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: k.dot }} aria-hidden="true" />
            {t(`kind_${e.kind}`)} · {t('online')}
          </p>
          <h1 className="h1" style={{ marginTop: 6 }}>{e.title}</h1>
          <p className="row gap-6 meta-2" style={{ marginTop: 8 }}><Flag code={e.country} size={16} />{t('hostedFrom', { country: countryName(e.country, locale), lang: langName(e.lang, locale) })}</p>
          <p className="body-2 num" style={{ marginTop: 4 }}>{live ? t('liveNow') : longDate(e.at, locale)} · {e.minutes} min</p>
          <p className="small card" style={{ marginTop: 14, background: k.tint, borderColor: 'transparent', color: 'var(--ink-2)' }}>{t('onlineEventNote')}</p>
          <p className="body" style={{ marginTop: 16 }}>{e.description}</p>
          <div className="row gap-10" style={{ marginTop: 20 }}>
            <Avatar user={host} size={40} />
            <p className="small"><span className="strong">{host.name}</span><br />{t('host')}</p>
          </div>
          <p className="meta num" style={{ marginTop: 16 }}>{t('goingCount', { n: e.going + (going ? 1 : 0) })}</p>
        </div>
      </div>
      <div className="row gap-8" style={{ flex: 'none', padding: '10px 16px calc(12px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--line)' }}>
        {live ? (
          <Link to={`/practice/live/${e.id}`} className="btn grow" style={{ background: 'var(--red)', color: '#FFFFFF' }}>{t('joinNow')}</Link>
        ) : (
          <>
            <button className="btn btn-outline" onClick={addToCalendar}><Icon name="calendar" size={18} />{t('addToCalendar')}</button>
            <button className={`btn grow ${going ? 'btn-outline' : 'btn-primary'}`} onClick={() => { s.toggleRsvp(e.id); s.showToast(going ? t('spotReleased') : t('spotSaved')); }}>
              {going ? t('going') : t('saveSpot')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
