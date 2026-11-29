import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { useT } from '../i18n';
import { Flag } from '../components/ui';
import { LANGS, type Lang } from '../data/types';

const TALL = 'min(176px, 19dvh)';
const SHORT = 'min(136px, 14.5dvh)';
const TILES = [
  { photo: '/photos/sofia.jpg', flag: 'mx', lang: 'es' as Lang, h: TALL },
  { photo: '/photos/kenji.jpg', flag: 'ca', lang: 'fr' as Lang, h: SHORT },
  { photo: '/photos/ana.jpg', flag: 'br', lang: 'pt' as Lang, h: SHORT },
  { photo: '/photos/alex.jpg', flag: 'us', lang: 'en' as Lang, h: TALL },
];

const NATIVE_NAMES: Record<Lang, string> = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français' };

export default function Welcome() {
  const t = useT();
  const navigate = useNavigate();
  const { setWelcomed, settings, setSettings } = useStore();

  const start = () => {
    setWelcomed();
    navigate('/discover', { replace: true });
  };

  const tile = (i: number) => {
    const x = TILES[i];
    return (
      <div className="fade-up" style={{ position: 'relative', height: x.h, borderRadius: 8, overflow: 'hidden', background: 'var(--surface)', animationDelay: `${[0, 60, 110, 150][i]}ms` }}>
        <img src={x.photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 25%' }} />
        <span className="row gap-6" style={{ position: 'absolute', left: 8, bottom: 8, background: '#FFFFFF', borderRadius: 6, padding: '4px 8px 4px 4px', fontSize: 12, lineHeight: '16px', fontWeight: 600 }}>
          <Flag code={x.flag} size={16} />
          {t(`teaches_${x.lang}`)}
        </span>
      </div>
    );
  };

  return (
    <div className="screen" style={{ padding: '20px 20px calc(24px + env(safe-area-inset-bottom))', overflowY: 'auto' }}>
      <div className="row between">
        <p style={{ fontSize: 20, lineHeight: '24px', fontWeight: 700, letterSpacing: '-0.03em' }}>
          Inter<span className="accent">x</span>ange
        </p>
        <label className="row gap-6" style={{ position: 'relative' }}>
          <span className="sr-only">{t('appLanguage')}</span>
          <select
            className="field"
            value={settings.uiLang}
            onChange={(e) => setSettings({ uiLang: e.target.value as Lang })}
            style={{ height: 36, width: 'auto', fontSize: 14, paddingLeft: 10 }}
          >
            {LANGS.map((l) => (
              <option key={l} value={l}>{NATIVE_NAMES[l]}</option>
            ))}
          </select>
        </label>
      </div>

      <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 20 }}>
        <div className="stack gap-8">{tile(0)}{tile(1)}</div>
        <div className="stack gap-8" style={{ paddingTop: 28 }}>{tile(2)}{tile(3)}</div>
      </div>

      <h1 style={{ marginTop: 24, fontSize: 38, lineHeight: '42px', fontWeight: 600, letterSpacing: '-0.03em', whiteSpace: 'pre-line' }}>{t('welcomeTitle')}</h1>
      <p style={{ marginTop: 12, fontSize: 17, lineHeight: '26px', color: 'var(--ink-2)' }}>{t('welcomeBody')}</p>

      <div className="stack gap-8" style={{ marginTop: 'auto', paddingTop: 20 }}>
        <button className="btn btn-primary btn-block" style={{ height: 52, fontSize: 17 }} onClick={start}>{t('continuePhone')}</button>
        <button className="btn btn-block" style={{ height: 44, fontSize: 15 }} onClick={start}>{t('haveAccount')}</button>
        <p className="meta" style={{ textAlign: 'center', fontSize: 12, lineHeight: '17px' }}>{t('welcomeFootnote')}</p>
      </div>
    </div>
  );
}
