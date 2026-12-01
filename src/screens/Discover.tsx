import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMatches, useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { Empty, Flag, Photo, Sheet, Switch, UnderlineInk, useParallax } from '../components/ui';
import { Icon, VerifiedMark } from '../components/Icon';
import { LanguageSheet, OpenerSheet } from '../components/sheets';
import { LANG_COUNTRIES, LEVELS, type User } from '../data/types';
import { countryName, hourLabel, langName, overlapDays, replyLabel } from '../lib';

type View = 'forYou' | 'online' | 'evenings' | 'new';

// Discover is opened many times a day, so the card wave plays only on the first visit of a session.
let waveShown = false;
const WAVE = [{ delay: 0, rise: 18 }, { delay: 70, rise: 12 }, { delay: 120, rise: 8 }];

export default function Discover() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const matches = useMatches();
  const [view, setView] = useState<View>('forYou');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [opener, setOpener] = useState<User | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useParallax(scrollRef);
  const [wave] = useState(() => !waveShown);
  useEffect(() => { waveShown = true; }, []);

  const list = useMemo(() => {
    let l = [...matches];
    if (view === 'online') l = l.filter((u) => u.online);
    if (view === 'evenings') l = l.filter((u) => overlapDays(u.availability, s.me.availability) > 0).sort((a, b) => overlapDays(b.availability, s.me.availability) - overlapDays(a.availability, s.me.availability));
    if (view === 'new') l = l.filter((u) => Date.now() - new Date(u.joined).getTime() < 45 * 86400000);
    if (view === 'forYou') {
      const score = (u: User) => u.interests.filter((i) => s.me.interests.includes(i)).length * 2 + overlapDays(u.availability, s.me.availability) + (u.online ? 1 : 0) + (u.verified ? 1 : 0) - u.replyMinutes / 240;
      l.sort((a, b) => score(b) - score(a));
    }
    return l;
  }, [matches, view, s.me]);

  const activeFilterCount = s.filters.countries.length + (s.filters.onlineOnly ? 1 : 0) + (s.filters.minLevel !== 'any' ? 1 : 0) + (s.filters.sharedInterests ? 1 : 0);
  const views: { id: View; label: string }[] = [
    { id: 'forYou', label: t('forYou') },
    { id: 'online', label: t('onlineNow') },
    { id: 'evenings', label: t('yourEvenings') },
    { id: 'new', label: t('newPeople') },
  ];

  return (
    <div className="screen">
      <div className="scroll" ref={scrollRef}>
        <header className="page-header">
          <div className="row between">
            <h1 className="h1">{t('tabDiscover')}</h1>
            <button className="icon-btn bordered" aria-label={t('filters')} onClick={() => setFiltersOpen(true)} style={{ position: 'relative' }}>
              <Icon name="filters" size={20} />
              {activeFilterCount > 0 && <span className="count num" style={{ position: 'absolute', top: -6, right: -6, minWidth: 18, height: 18, fontSize: 11 }}>{activeFilterCount}</span>}
            </button>
          </div>
          <nav className="utabs" aria-label={t('discoverViews')} style={{ marginTop: 14 }}>
            {views.map((v) => (
              <button key={v.id} aria-pressed={view === v.id} onClick={() => setView(v.id)}>{v.label}</button>
            ))}
            <UnderlineInk />
          </nav>
          <div className="row between" style={{ padding: '8px 0 12px', flexWrap: 'wrap', columnGap: 12 }}>
            <button className="row gap-6 press" onClick={() => setLangOpen(true)} style={{ minHeight: 44, fontSize: 14, color: 'var(--ink-2)', whiteSpace: 'nowrap' }}>
              <span>{t('nativeSpeakersOf')}</span>
              <span className="strong">{langName(s.activeLang, locale)}</span>
              <Icon name="chevron" size={16} style={{ transform: 'rotate(90deg)' }} />
            </button>
            <button role="switch" aria-checked={s.settings.verifiedOnly} onClick={() => s.setSettings({ verifiedOnly: !s.settings.verifiedOnly })} className="row gap-8" style={{ minHeight: 44, fontSize: 14, fontWeight: 500, flex: 'none' }}>
              {t('verifiedOnly')}
              <span className="switch" />
            </button>
          </div>
        </header>

        {list.length === 0 && activeFilterCount === 0 && view === 'forYou' ? (
          // Early days: nobody who speaks this language has joined yet, so filters are not the problem.
          <Empty title={t('noPeopleYetTitle', { lang: s.settings.uiLang === 'en' ? langName(s.activeLang, locale) : langName(s.activeLang, locale).toLowerCase() })} body={t('noPeopleYetBody')} />
        ) : list.length === 0 ? (
          <Empty
            title={t('noMatchesTitle')}
            body={t('noMatchesBody')}
            action={<button className="btn btn-outline btn-sm" onClick={() => { s.resetFilters(); s.setSettings({ verifiedOnly: false }); setView('forYou'); }}>{t('clearFilters')}</button>}
          />
        ) : (
          list.map((u, i) => (
            <div key={u.id} className={wave && i < WAVE.length ? 'stagger' : undefined} style={wave && i < WAVE.length ? ({ animationDelay: `${WAVE[i].delay}ms`, '--rise': `${WAVE[i].rise}px` } as React.CSSProperties) : undefined}>
              {i > 0 && <div className="divider" style={{ margin: '0 16px 24px' }} />}
              <PartnerCard user={u} onMessage={() => {
                const conv = s.conversations.find((c) => c.userId === u.id);
                return conv ? undefined : setOpener(u);
              }} />
            </div>
          ))
        )}
      </div>

      <FiltersSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} count={list.length} />
      <LanguageSheet open={langOpen} onClose={() => setLangOpen(false)} />
      {opener && <OpenerSheet user={opener} open={!!opener} onClose={() => setOpener(null)} />}
    </div>
  );
}

function PartnerCard({ user, onMessage }: { user: User; onMessage: () => void }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const conv = s.conversations.find((c) => c.userId === user.id);
  const learning = user.learning.find((l) => s.me.native.includes(l.lang));
  const shared = user.interests.filter((i) => s.me.interests.includes(i));
  const overlap = overlapDays(user.availability, s.me.availability);
  const reply = replyLabel(user.replyMinutes);
  const firstSlot = user.availability[0];
  const saved = s.saved.includes(user.id);
  const prompt = user.prompts[0];

  return (
    <article className="pad" style={{ paddingBottom: 28 }}>
      <Link to={`/u/${user.id}`} aria-label={t('viewProfileOf', { name: user.name })} style={{ display: 'block', height: 300, overflow: 'hidden', borderRadius: 8 }}>
        <div className="parallax" style={{ margin: '-18px 0' }}>
          <Photo user={user} height={336} radius={0} />
        </div>
      </Link>
      <div className="row gap-8" style={{ marginTop: 14 }}>
        <Flag code={user.country} size={20} />
        <Link to={`/u/${user.id}`} style={{ color: 'var(--ink)' }}><h2 className="h2">{user.name}</h2></Link>
        {user.verified ? <VerifiedMark label={t('verified')} /> : user.online ? <span className="dot-online" role="img" aria-label={t('online')} /> : null}
        <span className="meta" style={{ marginLeft: 'auto' }}>{countryName(user.country, locale)}</span>
      </div>
      <p className="body-2" style={{ marginTop: 6 }}>
        <strong className="accent" style={{ fontWeight: 600 }}>{t('teachesYou', { lang: langName(s.activeLang, locale) })}</strong>
        {' · '}{t('native')}
        {learning && <> · {t('learningLevel', { lang: langName(learning.lang, locale), level: learning.level })}</>}
      </p>
      {prompt && (
        <>
          <p className="label" style={{ marginTop: 16, marginBottom: 2 }}>{t(`prompt_${prompt.key}`)}</p>
          <p className="body">“{prompt.answer}”</p>
        </>
      )}
      {(shared.length > 0 || overlap > 0) && (
        <p className="meta-2" style={{ marginTop: 14 }}>
          {shared.length > 0 && t('bothLike', { list: shared.map((i) => t(`interest_${i}`).toLowerCase()).join(', ') })}
          {shared.length > 0 && overlap > 0 && ' · '}
          {overlap > 0 && t('overlapDays', { n: overlap })}
        </p>
      )}
      <p className="meta num" style={{ marginTop: 4 }}>
        {user.replyMinutes > 0 && t(reply.unit === 'min' ? 'repliesMin' : 'repliesHours', { n: reply.n })}
        {firstSlot && <>{user.replyMinutes > 0 && ' · '}{user.online ? t('freeNow') : t('freeFrom', { from: hourLabel(firstSlot.from, locale), to: hourLabel(firstSlot.to, locale) })}</>}
      </p>
      <div className="row gap-8" style={{ marginTop: 16 }}>
        <button className="btn btn-primary grow" onClick={() => (conv ? navigate(`/chat/${conv.id}`) : onMessage())}>
          {conv ? t('openChat') : t('message')}
        </button>
        <button className="icon-btn bordered" style={{ width: 48, height: 48, color: saved ? 'var(--accent)' : 'var(--ink)' }} aria-pressed={saved} aria-label={saved ? t('unsave') : t('save')} onClick={() => { s.toggleSaved(user.id); s.showToast(saved ? t('removedFromSaved') : t('savedPartner', { name: user.name.split(' ')[0] })); }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-6-4-6 4z" /></svg>
        </button>
      </div>
    </article>
  );
}

function FiltersSheet({ open, onClose, count }: { open: boolean; onClose: () => void; count: number }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const countries = LANG_COUNTRIES[s.activeLang];
  const toggleCountry = (c: string) => s.setFilters({ countries: s.filters.countries.includes(c) ? s.filters.countries.filter((x) => x !== c) : [...s.filters.countries, c] });
  return (
    <Sheet open={open} onClose={onClose} title={t('filters')}>
      <p className="label" style={{ marginBottom: 8 }}>{t('country')}</p>
      <div className="row gap-8" style={{ flexWrap: 'wrap' }}>
        {countries.map((c) => (
          <button key={c} className="chip" aria-pressed={s.filters.countries.includes(c)} onClick={() => toggleCountry(c)}>
            <Flag code={c} size={16} />{countryName(c, locale)}
          </button>
        ))}
      </div>
      <p className="label" style={{ margin: '18px 0 8px' }}>{t('theirLevelInYourLang')}</p>
      <div className="hscroll">
        <button className="chip" aria-pressed={s.filters.minLevel === 'any'} onClick={() => s.setFilters({ minLevel: 'any' })}>{t('anyLevel')}</button>
        {LEVELS.map((l) => (
          <button key={l} className="chip" aria-pressed={s.filters.minLevel === l} onClick={() => s.setFilters({ minLevel: l })}>{l}+</button>
        ))}
      </div>
      <div style={{ marginTop: 10 }}>
        <Switch checked={s.filters.onlineOnly} onChange={(v) => s.setFilters({ onlineOnly: v })} label={t('onlineNow')} />
        <Switch checked={s.filters.sharedInterests} onChange={(v) => s.setFilters({ sharedInterests: v })} label={t('sharedInterestsOnly')} />
        <Switch checked={s.settings.verifiedOnly} onChange={(v) => s.setSettings({ verifiedOnly: v })} label={t('verifiedOnly')} hint={t('verifiedOnlyHint')} />
      </div>
      <div className="row gap-8" style={{ marginTop: 14 }}>
        <button className="btn btn-outline" onClick={() => { s.resetFilters(); s.setSettings({ verifiedOnly: false }); }}>{t('reset')}</button>
        <button className="btn btn-primary grow" onClick={onClose}>{t('showPeople', { n: count })}</button>
      </div>
    </Sheet>
  );
}
