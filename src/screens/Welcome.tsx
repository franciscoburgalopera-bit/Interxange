import { useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();
  const { setWelcomed, settings, setSettings, showToast } = useStore();

  const start = () => {
    setWelcomed();
    navigate('/discover', { replace: true });
  };
  // Demo: real Apple/Google sign-in arrives with Supabase Auth; until then it enters with the sample account.
  const social = (provider: string) => {
    showToast(t('signInDemo', { provider }));
    start();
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
        {/* Sign in with Apple and Google follow each provider's button guidelines (black Apple button, white Google button with the G). */}
        <button className="btn btn-block" style={{ height: 48, fontSize: 16, background: '#000000', color: '#FFFFFF' }} onClick={() => social('Apple')}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ marginTop: -2 }}>
            <path fill="#FFFFFF" d="M16.37 1.43c0 1.14-.49 2.27-1.18 3.08-.74.9-1.99 1.57-2.99 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.57-2.27 1.21-2.98.8-.94 2.14-1.64 3.25-1.68.03.13.05.28.05.43zm4.56 15.71c-.03.07-.46 1.58-1.52 3.12-.94 1.34-1.94 2.71-3.43 2.71-1.52 0-1.9-.88-3.63-.88-1.7 0-2.3.91-3.67.91-1.38 0-2.33-1.26-3.43-2.8C4 18.38 2.96 15.57 2.96 12.92c0-4.28 2.8-6.55 5.55-6.55 1.45 0 2.68.95 3.6.95.87 0 2.22-1.01 3.9-1.01.61 0 2.89.06 4.37 2.19-.13.09-2.38 1.37-2.38 4.19 0 3.26 2.85 4.42 2.95 4.45z" />
          </svg>
          {t('continueApple')}
        </button>
        <button className="btn btn-outline btn-block" style={{ height: 48, fontSize: 16 }} onClick={() => social('Google')}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
            <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z" />
          </svg>
          {t('continueGoogle')}
        </button>
        <button className="btn btn-primary btn-block" style={{ height: 48, fontSize: 16 }} onClick={start}>{t('continuePhone')}</button>
        <button className="btn btn-block" style={{ height: 40, fontSize: 15 }} onClick={start}>{t('haveAccount')}</button>
        <p className="meta" style={{ textAlign: 'center', fontSize: 12, lineHeight: '17px' }}>{t('welcomeFootnote')}</p>
      </div>
    </div>
  );
}
