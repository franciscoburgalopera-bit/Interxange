import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { ExchangeMeter, Flag } from '../components/ui';
import { Icon } from '../components/Icon';
import { langLabel, langName } from '../lib';
import type { Lang } from '../data/types';

export default function Call() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const conv = s.conversations.find((c) => c.id === id);
  const [video, setVideo] = useState(params.get('video') === '1');
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [state, setState] = useState<'ringing' | 'live' | 'ended'>('ringing');
  const [secs, setSecs] = useState(0);
  const [rating, setRating] = useState<string | null>(null);
  const selfRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const halfMinutes = conv?.scheduledCall ? conv.scheduledCall.minutes / 2 : 15;
  const user = conv ? s.user(conv.userId) : null;
  const target: Lang = user && user.native.includes(s.activeLang) ? s.activeLang : user?.native[0] ?? 'es';
  const firstLang: Lang = conv?.scheduledCall?.firstLang ?? target;
  const secondLang: Lang = firstLang === target ? s.me.native[0] : target;

  useEffect(() => {
    const ring = window.setTimeout(() => setState('live'), 2200);
    return () => window.clearTimeout(ring);
  }, []);
  useEffect(() => {
    if (state !== 'live') return;
    const i = window.setInterval(() => setSecs((x) => x + 1), 1000);
    return () => window.clearInterval(i);
  }, [state]);
  useEffect(() => {
    if (!video || state === 'ended') {
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
      return;
    }
    navigator.mediaDevices?.getUserMedia({ video: true, audio: false }).then((stream) => {
      streamRef.current = stream;
      if (selfRef.current) selfRef.current.srcObject = stream;
    }).catch(() => undefined);
    return () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()); };
  }, [video, state]);

  if (!conv || !user) return null;
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  const inSecondHalf = secs >= halfMinutes * 60;
  const nowLang = inSecondHalf ? secondLang : firstLang;
  const remaining = Math.max(0, halfMinutes * 60 - secs);
  // Simulated live balance: drifts toward the language of the current half.
  const share = Math.round(Math.min(90, Math.max(10, inSecondHalf ? 100 - (50 + Math.min(40, (secs - halfMinutes * 60) / 6)) : 50 + Math.min(40, secs / 6))));
  const targetShare = firstLang === target ? share : 100 - share;

  const end = () => {
    setState('ended');
    s.logCall(conv.id, Math.max(1, Math.round(secs / 60)), video);
  };

  if (state === 'ended') {
    return (
      <div className="screen pad" style={{ paddingTop: 48, paddingBottom: 24 }}>
        <p className="label">{t('callSummary')}</p>
        <h1 className="h1" style={{ marginTop: 4 }}>{t('callWithName', { name: user.name.split(' ')[0] })}</h1>
        <p className="body-2 num" style={{ marginTop: 6 }}>{t('durationMin', { n: Math.max(1, Math.round(secs / 60)) })}</p>
        <section className="card" style={{ marginTop: 20 }}>
          <p className="label" style={{ marginBottom: 8 }}>{t('languageBalance')}</p>
          <div className="row between num" style={{ fontSize: 13, marginBottom: 6 }}>
            <span>{langLabel(target, locale)} <strong>{targetShare}%</strong></span>
            <span>{langLabel(s.me.native[0], locale)} <strong>{100 - targetShare}%</strong></span>
          </div>
          <ExchangeMeter a={targetShare} aLabel={langName(target, locale)} bLabel={langName(s.me.native[0], locale)} />
          {secs < 15 * 60 && <p className="meta" style={{ marginTop: 10 }}>{t('callChallengeHint')}</p>}
        </section>
        <p className="label" style={{ margin: '20px 0 8px' }}>{t('howWasIt')}</p>
        <div className="row gap-8">
          {(['rateGreat', 'rateOk', 'rateBad'] as const).map((r) => (
            <button key={r} className="chip grow" style={{ justifyContent: 'center' }} aria-pressed={rating === r} onClick={() => setRating(r)}>{t(r)}</button>
          ))}
        </div>
        <p className="meta" style={{ marginTop: 8 }}>{t('ratingPrivate')}</p>
        <div className="stack gap-8" style={{ marginTop: 'auto' }}>
          <button className="btn btn-primary btn-block" onClick={() => navigate(`/chat/${conv.id}`, { replace: true })}>{t('backToChat')}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen" style={{ background: '#111214', color: '#FFFFFF' }}>
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
        {user.photo ? (
          <img src={user.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: video ? 1 : 0.35, filter: video ? 'none' : 'blur(18px)', transform: video ? 'none' : 'scale(1.1)' }} />
        ) : null}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(17,18,20,.55) 0%, rgba(17,18,20,0) 30%, rgba(17,18,20,0) 60%, rgba(17,18,20,.75) 100%)' }} />
      </div>

      {video && (
        <video ref={selfRef} autoPlay playsInline muted aria-label={t('yourCamera')} style={{ position: 'absolute', right: 16, top: 96, width: 96, height: 132, objectFit: 'cover', borderRadius: 8, background: '#2A2B2E', transform: 'scaleX(-1)', zIndex: 2, border: '2px solid rgba(255,255,255,.6)' }} />
      )}

      <div style={{ position: 'relative', zIndex: 1, padding: '24px 20px 0', textAlign: video ? 'left' : 'center' }}>
        <p className="row gap-6" style={{ justifyContent: video ? 'flex-start' : 'center', fontSize: 13, opacity: 0.85 }}>
          <Flag code={user.country} size={16} />{state === 'ringing' ? t('calling') : t('liveCall')}
        </p>
        <h1 style={{ fontSize: 28, lineHeight: '34px', fontWeight: 600, marginTop: 6 }}>{user.name}</h1>
        <p className="num" style={{ fontSize: 15, opacity: 0.85, marginTop: 2 }}>{state === 'ringing' ? t('ringing') : `${mm}:${ss}`}</p>
      </div>

      {!video && user.photo && (
        <img src={user.photo} alt="" style={{ position: 'relative', zIndex: 1, width: 168, height: 168, borderRadius: '50%', objectFit: 'cover', margin: '40px auto 0', border: '3px solid rgba(255,255,255,.2)' }} />
      )}

      <div style={{ position: 'relative', zIndex: 1, marginTop: 'auto', padding: '0 20px calc(28px + env(safe-area-inset-bottom))' }}>
        {state === 'live' && (
          <div style={{ background: 'rgba(17,18,20,.55)', borderRadius: 8, padding: 12, marginBottom: 20 }}>
            <div className="row between num" style={{ fontSize: 13 }}>
              <span>{t('speakingNow', { lang: langName(nowLang, locale) })}</span>
              <span style={{ opacity: 0.8 }}>{inSecondHalf ? t('secondHalf') : t('switchIn', { m: Math.floor(remaining / 60), s: String(remaining % 60).padStart(2, '0') })}</span>
            </div>
            <div style={{ marginTop: 8 }}><ExchangeMeter a={targetShare} aLabel={langName(target, locale)} bLabel={langName(s.me.native[0], locale)} /></div>
          </div>
        )}
        <div className="row" style={{ justifyContent: 'space-around' }}>
          <CallButton label={muted ? t('unmute') : t('mute')} icon={muted ? 'micOff' : 'mic'} on={muted} onClick={() => setMuted(!muted)} />
          <CallButton label={t('speaker')} icon="speaker" on={speaker} onClick={() => setSpeaker(!speaker)} />
          <CallButton label={video ? t('cameraOff') : t('cameraOn')} icon="video" on={video} onClick={() => setVideo(!video)} />
          <button className="press stack gap-6" onClick={end} style={{ alignItems: 'center', fontSize: 12, color: '#FFFFFF' }}>
            <span style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--red)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="phone" size={24} style={{ transform: 'rotate(135deg)' }} />
            </span>
            {t('endCall')}
          </button>
        </div>
      </div>
    </div>
  );
}

function CallButton({ label, icon, on, onClick }: { label: string; icon: string; on: boolean; onClick: () => void }) {
  return (
    <button className="press stack gap-6" aria-pressed={on} onClick={onClick} style={{ alignItems: 'center', fontSize: 12, color: '#FFFFFF' }}>
      <span style={{ width: 60, height: 60, borderRadius: '50%', background: on ? '#FFFFFF' : 'rgba(255,255,255,.16)', color: on ? '#111214' : '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background-color 150ms ease' }}>
        <Icon name={icon} size={24} />
      </span>
      {label}
    </button>
  );
}
