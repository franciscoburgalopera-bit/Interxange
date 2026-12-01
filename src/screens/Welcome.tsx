import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import { sendEmailCode, signInWithGoogle, useAuth, verifyEmailCode } from '../auth';
import { useStore } from '../store';
import { useT } from '../i18n';
import { Flag } from '../components/ui';
import { UI_LANGS, UI_LANG_NAMES, type Lang, type UiLang } from '../data/types';

type Tile = { photo: string; flag: string; lang: Lang; h: number };
// 15 people from 13 countries across the four languages.
const COLUMN_A: Tile[] = [
  { photo: '/photos/sofia.jpg', flag: 'mx', lang: 'es', h: 176 },
  { photo: '/photos/gb-woman.jpg', flag: 'gb', lang: 'en', h: 136 },
  { photo: '/photos/sn-man.jpg', flag: 'sn', lang: 'fr', h: 176 },
  { photo: '/photos/camila.jpg', flag: 'pe', lang: 'es', h: 136 },
  { photo: '/photos/pt-man.jpg', flag: 'pt', lang: 'pt', h: 176 },
  { photo: '/photos/au-woman.jpg', flag: 'au', lang: 'en', h: 136 },
  { photo: '/photos/kenji.jpg', flag: 'ca', lang: 'fr', h: 176 },
];
const COLUMN_B: Tile[] = [
  { photo: '/photos/ana.jpg', flag: 'br', lang: 'pt', h: 136 },
  { photo: '/photos/fr-woman.jpg', flag: 'fr', lang: 'fr', h: 176 },
  { photo: '/photos/co-man.jpg', flag: 'co', lang: 'es', h: 136 },
  { photo: '/photos/lucia.jpg', flag: 'es', lang: 'es', h: 176 },
  { photo: '/photos/ao-woman.jpg', flag: 'ao', lang: 'pt', h: 136 },
  { photo: '/photos/mateo.jpg', flag: 'ar', lang: 'es', h: 176 },
  { photo: '/photos/be-woman.jpg', flag: 'be', lang: 'fr', h: 136 },
  { photo: '/photos/alex.jpg', flag: 'us', lang: 'en', h: 176 },
];


export default function Welcome() {
  const t = useT();
  const { settings, setSettings, setWelcomed } = useStore();
  const { session } = useAuth();
  const [step, setStep] = useState<'start' | 'email' | 'code'>('start');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (session) return <Navigate to="/discover" replace />;

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    setBusy(true); setError('');
    const { error: err } = await sendEmailCode(email.trim());
    setBusy(false);
    if (err) setError(`${t('sendError')} (${err.message})`);
    else { setCode(''); setStep('code'); }
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError('');
    const { error: err } = await verifyEmailCode(email.trim(), code.trim());
    setBusy(false);
    if (err) setError(`${t('authError')} (${err.message})`);
    else setWelcomed();
  };

  const google = async () => {
    setError('');
    const { error: err } = await signInWithGoogle();
    if (err) setError(t('sendError'));
  };

  const tile = (x: Tile, key: string) => (
    <div key={key} style={{ position: 'relative', height: x.h, flex: 'none', borderRadius: 8, overflow: 'hidden', background: 'var(--surface)' }}>
      <img src={x.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 25%' }} />
      <span className="row gap-6" style={{ position: 'absolute', left: 8, bottom: 8, background: '#FFFFFF', borderRadius: 6, padding: '4px 8px 4px 4px', fontSize: 12, lineHeight: '16px', fontWeight: 600 }}>
        <Flag code={x.flag} size={16} />
        {t(`teaches_${x.lang}`)}
      </span>
    </div>
  );
  // Each column holds its tiles twice so the loop is seamless.
  const column = (tiles: Tile[], dir: 'up' | 'down') => (
    <div className={`marquee-col ${dir}`}>
      {[...tiles, ...tiles].map((x, i) => tile(x, `${dir}-${i}`))}
    </div>
  );

  return (
    <div className="screen" style={{ padding: '20px 20px calc(24px + env(safe-area-inset-bottom))', overflowY: 'auto' }}>
      <div className="row between">
        <p style={{ fontSize: 20, lineHeight: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>
          Inter<span style={{ color: '#0B6B55' }}>x</span>ange
        </p>
        <label className="row gap-6" style={{ position: 'relative' }}>
          <span className="sr-only">{t('appLanguage')}</span>
          <select
            className="field"
            value={settings.uiLang}
            onChange={(e) => setSettings({ uiLang: e.target.value as UiLang })}
            style={{ height: 36, width: 'auto', fontSize: 14, paddingLeft: 10 }}
          >
            {UI_LANGS.map((l) => (
              <option key={l} value={l}>{UI_LANG_NAMES[l]}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="marquee" aria-hidden="true" style={{ height: 'min(420px, 33dvh)', marginTop: 16 }}>
        {column(COLUMN_A, 'up')}
        {column(COLUMN_B, 'down')}
      </div>

      <h1 style={{ marginTop: 16, fontSize: 28, lineHeight: '32px', fontWeight: 600, letterSpacing: '-0.03em', whiteSpace: 'pre-line' }}>{t('welcomeTitle')}</h1>
      <p style={{ marginTop: 8, fontSize: 15, lineHeight: '22px', color: 'var(--ink-2)' }}>{t('welcomeBody')}</p>

      <div className="stack gap-8" style={{ marginTop: 'auto', paddingTop: 18 }}>
        {step === 'start' && (
          <>
            {/* Google button follows Google's guidelines (white button with the G). Apple sign-in comes later: it needs an Apple developer account. */}
            <button className="btn btn-outline btn-block" style={{ height: 48, fontSize: 16 }} onClick={google}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
              </svg>
              {t('continueGoogle')}
            </button>
            <button className="btn btn-primary btn-block" style={{ height: 48, fontSize: 16 }} onClick={() => setStep('email')}>{t('continueEmail')}</button>
          </>
        )}

        {step === 'email' && (
          <form className="stack gap-8" onSubmit={sendCode}>
            <label className="label" htmlFor="email">{t('emailLabel')}</label>
            <input id="email" className="field" type="email" inputMode="email" autoComplete="email" required autoFocus
              value={email} onChange={(e) => setEmail(e.target.value)} style={{ height: 48, fontSize: 16 }} />
            <button className="btn btn-primary btn-block" style={{ height: 48, fontSize: 16 }} disabled={busy || !email.includes('@')}>{t('sendCode')}</button>
            <button type="button" className="btn btn-block" style={{ height: 40, fontSize: 15 }} onClick={() => { setStep('start'); setError(''); }}>{t('back')}</button>
          </form>
        )}

        {step === 'code' && (
          <form className="stack gap-8" onSubmit={verify}>
            <p className="small">{t('codeSentTo', { email: email.trim() })}</p>
            <label className="label" htmlFor="code">{t('codeLabel')}</label>
            <input id="code" className="field" inputMode="numeric" autoComplete="one-time-code" required autoFocus maxLength={10}
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              style={{ height: 48, fontSize: 20, letterSpacing: '0.3em', textAlign: 'center' }} />
            <button className="btn btn-primary btn-block" style={{ height: 48, fontSize: 16 }} disabled={busy || code.length < 6}>{t('verifyCode')}</button>
            <div className="row between">
              <button type="button" className="btn btn-sm" onClick={() => { setStep('email'); setError(''); }}>{t('changeEmail')}</button>
              <button type="button" className="btn btn-sm" disabled={busy} onClick={() => sendCode()}>{t('resendCode')}</button>
            </div>
          </form>
        )}

        {error && <p role="alert" className="small" style={{ color: 'var(--error)', textAlign: 'center' }}>{error}</p>}
        <p className="meta" style={{ textAlign: 'center', fontSize: 12, lineHeight: '17px' }}>{t('welcomeFootnote')}</p>
      </div>
    </div>
  );
}
