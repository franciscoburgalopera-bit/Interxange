import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { CefrBar, Flag, Photo, Sheet, TopBar } from '../components/ui';
import { Icon, VerifiedMark } from '../components/Icon';
import { OpenerSheet, ReportSheet } from '../components/sheets';
import { LEVELS, type User } from '../data/types';
import { countryName, hourLabel, langLabel, langName, replyLabel, speak, weekdayShort } from '../lib';

export function VoiceIntro({ user }: { user: User }) {
  const t = useT();
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const total = user.voiceIntro?.seconds ?? 15;
  const bars = [6, 10, 14, 9, 16, 12, 7, 15, 18, 11, 8, 14, 10, 6, 12, 17, 9, 13, 16, 8, 11, 15, 7, 10, 13, 9, 6, 11, 14, 8];
  useEffect(() => () => window.clearInterval(timer.current), []);
  if (!user.voiceIntro) return null;
  const toggle = () => {
    if (playing) {
      window.clearInterval(timer.current);
      window.speechSynthesis?.cancel();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speak(user.voiceIntro!.script, user.native[0]);
    const start = Date.now() - (progress / bars.length) * total * 1000;
    timer.current = window.setInterval(() => {
      const p = Math.min(bars.length, Math.round(((Date.now() - start) / (total * 1000)) * bars.length));
      setProgress(p);
      if (p >= bars.length) {
        window.clearInterval(timer.current);
        setPlaying(false);
        setProgress(0);
      }
    }, 120);
  };
  return (
    <section className="card row gap-12" style={{ padding: '10px 14px 10px 10px' }} aria-label={t('voiceIntro')}>
      <button className="press" onClick={toggle} aria-label={playing ? t('pause') : t('playVoiceIntro', { n: total })} style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--ink)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
        <Icon name={playing ? 'pause' : 'play'} size={16} />
      </button>
      <div className="grow">
        <p style={{ fontSize: 14, lineHeight: '20px', fontWeight: 600 }}>{user.id === 'me' ? t('hearMyVoice') : t('hearAccent', { name: user.name.split(' ')[0] })}</p>
        <div className="wave" aria-hidden="true" style={{ height: 20, marginTop: 4 }}>
          {bars.map((h, i) => <span key={i} className={i < progress ? 'on' : undefined} style={{ height: h, background: i < progress ? 'var(--accent)' : undefined }} />)}
        </div>
      </div>
      <span className="meta-2 num" style={{ fontSize: 12 }}>0:{String(total).padStart(2, '0')}</span>
    </section>
  );
}

export function LanguagesBlock({ user }: { user: User }) {
  const t = useT();
  const locale = useLocale();
  return (
    <section aria-label={t('languages')} className="card" style={{ padding: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
      <div style={{ padding: 14, borderRight: '1px solid var(--line)' }}>
        <p className="label">{t('iTeach')}</p>
        {user.native.map((l) => (
          <div key={l} style={{ marginTop: 6 }}>
            <p className="h3">{langLabel(l, locale)}</p>
            <div style={{ marginTop: 8 }}><CefrBar filled={6} label={t('native')} color="var(--green)" /></div>
            <p className="meta-2" style={{ fontSize: 12, marginTop: 6 }}>{t('native')}</p>
          </div>
        ))}
      </div>
      <div style={{ padding: 14 }}>
        <p className="label">{t('iLearn')}</p>
        {user.learning.map((l) => (
          <div key={l.lang} style={{ marginTop: 6 }}>
            <p className="h3">{langLabel(l.lang, locale)}</p>
            <div style={{ marginTop: 8 }}><CefrBar filled={LEVELS.indexOf(l.level) + 1} label={t('levelLabel', { level: l.level })} /></div>
            <p className="meta-2" style={{ fontSize: 12, marginTop: 6 }}>{l.level} · {t(`cefrShort_${l.level}`)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Availability({ user, note }: { user: User; note: string }) {
  const t = useT();
  const locale = useLocale();
  return (
    <section aria-label={t('freeForCalls')}>
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <h3 className="h3" style={{ fontSize: 16 }}>{t('freeForCalls')}</h3>
        <p className="meta" style={{ fontSize: 12 }}>{note}</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, marginTop: 12 }}>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => {
          const slot = user.availability.find((x) => x.day === d);
          return (
            <div key={d} style={{ textAlign: 'center' }}>
              <p className="label" style={{ color: 'var(--ink-2)' }}>{weekdayShort(d, locale)}</p>
              <div className="num" style={{ marginTop: 6, height: 44, borderRadius: 6, background: slot ? 'var(--teal-tint)' : 'var(--surface)', color: slot ? 'var(--teal-text)' : '#8E8E93', fontSize: 11, lineHeight: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 2 }}>
                {slot ? <span>{hourLabel(slot.from, locale)}<br />{hourLabel(slot.to, locale)}</span> : '–'}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function PartnerProfile() {
  const { id } = useParams();
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const user = s.users.find((u) => u.id === id);
  const [opener, setOpener] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  if (!user) return <div className="screen"><TopBar title="" /></div>;
  const conv = s.conversations.find((c) => c.userId === user.id);
  const reply = replyLabel(user.replyMinutes);
  const saved = s.saved.includes(user.id);

  return (
    <div className="screen">
      <TopBar
        title={user.name}
        actions={<button className="icon-btn" aria-label={t('moreOptions')} onClick={() => setMenu(true)}><Icon name="more" /></button>}
      />
      <div className="scroll">
        <div className="pad" style={{ paddingTop: 12 }}>
          <div style={{ position: 'relative' }}>
            <Photo user={user} height={340} />
            <span style={{ position: 'absolute', right: 12, bottom: 12 }}>
              <Flag code={user.country} size={36} label={countryName(user.country, locale)} />
            </span>
          </div>
          <div className="row gap-8" style={{ marginTop: 16 }}>
            <h2 className="h1">{user.name}</h2>
            {user.verified ? <VerifiedMark size={22} label={t('verified')} /> : user.online ? <span className="dot-online" role="img" aria-label={t('online')} /> : null}
          </div>
          <p className="body-2" style={{ marginTop: 4 }}>
            {t('nativeLearning', { native: user.native.map((l) => langName(l, locale)).join(', '), learning: user.learning.map((l) => `${langName(l.lang, locale)} ${l.level}`).join(', ') })}
          </p>
          <p className="meta" style={{ marginTop: 2 }}>
            {countryName(user.country, locale)}
            {user.utcOffset !== undefined && <> · {t('localTimeShared')}</>}
          </p>
          <div style={{ marginTop: 20 }}><LanguagesBlock user={user} /></div>
          <div style={{ marginTop: 12 }}><VoiceIntro user={user} /></div>
          <section style={{ marginTop: 24 }}>
            {user.prompts.map((p, i) => (
              <div key={p.key}>
                {i > 0 && <div className="divider" style={{ margin: '16px 0' }} />}
                <p className="label" style={{ marginBottom: 2 }}>{t(`prompt_${p.key}`)}</p>
                <p style={{ fontSize: 17, lineHeight: '26px' }}>“{p.answer}”</p>
              </div>
            ))}
          </section>
          <div className="row gap-8" style={{ flexWrap: 'wrap', marginTop: 20 }}>
            {user.interests.map((i) => <span key={i} className="chip static" style={s.me.interests.includes(i) ? { borderColor: 'var(--accent-line)', background: 'var(--accent-tint)', color: 'var(--accent)' } : undefined}>{t(`interest_${i}`)}</span>)}
          </div>
          <section style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
            <Stat n={String(user.stats.corrections)} label={t('correctionsGiven')} />
            <Stat n={String(user.stats.answers)} label={t('forumAnswers')} border />
            <Stat n={user.replyMinutes > 0 ? `~${reply.n} ${reply.unit}` : '–'} label={t('typicalReply')} border />
          </section>
          <div style={{ margin: '24px 0 24px' }}><Availability user={user} note={t('inYourTimeZone')} /></div>
        </div>
      </div>
      <div className="row gap-8" style={{ flex: 'none', padding: '10px 16px calc(12px + env(safe-area-inset-bottom))', borderTop: '1px solid var(--line)' }}>
        <button className="btn btn-primary grow" onClick={() => (conv ? navigate(`/chat/${conv.id}`) : setOpener(true))}>{conv ? t('openChat') : t('message')}</button>
        <button className="btn btn-outline" onClick={() => { s.toggleSaved(user.id); s.showToast(saved ? t('removedFromSaved') : t('savedPartner', { name: user.name.split(' ')[0] })); }} aria-pressed={saved}>
          {saved ? t('saved') : t('save')}
        </button>
      </div>
      <OpenerSheet user={user} open={opener} onClose={() => setOpener(false)} />
      <Sheet open={menu} onClose={() => setMenu(false)} label={t('moreOptions')}>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16 }} onClick={() => { navigator.clipboard?.writeText(`${location.origin}/u/${user.id}`); s.showToast(t('linkCopied')); setMenu(false); }}>
          <Icon name="send" size={20} /> {t('shareProfile')}
        </button>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', borderBottom: '1px solid var(--line)', fontSize: 16 }} onClick={() => { setMenu(false); setReportOpen(true); }}>
          <Icon name="flag" size={20} /> {t('report')}
        </button>
        <button className="row gap-12" style={{ width: '100%', padding: '14px 0', fontSize: 16, color: 'var(--error)' }} onClick={() => { s.block(user.id); s.showToast(t('blockedName', { name: user.name.split(' ')[0] })); navigate('/discover'); }}>
          <Icon name="block" size={20} /> {t('block')}
        </button>
      </Sheet>
      <ReportSheet user={user} open={reportOpen} onClose={() => setReportOpen(false)} onDone={() => navigate('/discover')} />
    </div>
  );
}

export function Stat({ n, label, border }: { n: string; label: string; border?: boolean }) {
  return (
    <div style={{ padding: border ? '14px 0 14px 14px' : '14px 0', borderLeft: border ? '1px solid var(--line)' : undefined }}>
      <p className="num" style={{ fontSize: 22, lineHeight: '28px', fontWeight: 600 }}>{n}</p>
      <p className="meta-2" style={{ fontSize: 12, lineHeight: '16px', marginTop: 2 }}>{label}</p>
    </div>
  );
}
