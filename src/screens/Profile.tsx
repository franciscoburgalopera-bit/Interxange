import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { signOut, useAuth } from '../auth';
import { useLocale, useT } from '../i18n';
import { Avatar, Empty, Flag, Sheet, Switch, TopBar } from '../components/ui';
import { Icon, VerifiedMark } from '../components/Icon';
import { Availability, LanguagesBlock, Stat, VoiceIntro } from './PartnerProfile';
import { INTERESTS, LANG_COUNTRIES, LANGS, LEVELS, UI_LANGS, UI_LANG_NAMES, type Interest, type Lang, type Level, type PromptKey, type Slot } from '../data/types';
import { countryName, langLabel, langName, relTime, replyLabel, weekdayShort } from '../lib';

export default function Profile() {
  const t = useT();
  const s = useStore();
  const me = s.me;
  const reply = replyLabel(me.replyMinutes);
  const visitors = s.visitors.filter((v) => Date.now() - v.at < 7 * 86400000);
  const completion = [me.photo, me.voiceIntro, me.prompts.length >= 2, me.interests.length >= 3, me.availability.length > 0].filter(Boolean).length;

  return (
    <div className="screen">
      <div className="scroll">
        <header className="row between" style={{ padding: '12px 8px 8px 16px' }}>
          <h1 className="topbar-title">{t('yourProfile')}</h1>
          <div className="row">
            <Link to="/profile/edit" className="btn btn-ghost" style={{ fontSize: 15 }}>{t('edit')}</Link>
            <Link to="/settings" className="icon-btn" aria-label={t('settings')} style={{ color: 'var(--ink)' }}><Icon name="settings" /></Link>
          </div>
        </header>

        <div className="pad row gap-12" style={{ paddingTop: 4, alignItems: 'flex-end' }}>
          <Avatar user={me} size={132} />
          {me.verified && (
            <p className="row gap-4 accent" style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>
              <VerifiedMark size={16} label="" />{t('verified')}
            </p>
          )}
        </div>
        <section className="pad" style={{ paddingTop: 12 }}>
          <h2 className="h1">{me.name}</h2>
          <p className="body-2" style={{ marginTop: 4 }}>
            {t('nativeLearningShort', { native: me.native.map((l) => langName(l, s.settings.uiLang)).join(', '), learning: me.learning.map((l) => `${langName(l.lang, s.settings.uiLang)} ${l.level}`).join(', ') })}
          </p>
        </section>

        {completion < 5 && (
          <Link to="/profile/edit" className="card row gap-12" style={{ margin: '16px 16px 0', color: 'var(--ink)' }}>
            <span className="grow small">{t('completeProfile', { n: completion })}</span>
            <Icon name="chevron" size={18} color="var(--ink-3)" />
          </Link>
        )}

        <div className="pad" style={{ marginTop: 20 }}><LanguagesBlock user={me} /></div>
        <div className="pad" style={{ marginTop: 12 }}><VoiceIntro user={me} /></div>

        <section className="pad" style={{ marginTop: 24 }} aria-label={t('conversationStarters')}>
          {me.prompts.map((p, i) => (
            <div key={p.key}>
              {i > 0 && <div className="divider" style={{ margin: '16px 0' }} />}
              <p className="label" style={{ marginBottom: 2 }}>{t(`prompt_${p.key}`)}</p>
              <p style={{ fontSize: 17, lineHeight: '26px' }}>“{p.answer}”</p>
            </div>
          ))}
        </section>

        <div className="pad row gap-8" style={{ flexWrap: 'wrap', marginTop: 20 }}>
          {me.interests.map((i) => <span key={i} className="chip static">{t(`interest_${i}`)}</span>)}
        </div>

        <section className="pad" style={{ marginTop: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)' }}>
            <Stat n={String(me.stats.corrections)} label={t('correctionsGiven')} />
            <Stat n={String(me.stats.answers)} label={t('forumAnswers')} border />
            <Stat n={me.replyMinutes > 0 ? `~${reply.n} ${reply.unit}` : '–'} label={t('typicalReply')} border />
          </div>
        </section>

        <div className="pad" style={{ marginTop: 24 }}><Availability user={me} note={t('othersSeeTheirZone')} /></div>

        <section className="card" style={{ margin: '24px 16px 28px', padding: 0 }}>
          <Link to="/profile/visitors" className="row-link" style={{ borderBottom: '1px solid var(--line)' }}>
            <span className="grow">
              <span style={{ display: 'block', fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>{t('peopleViewed', { n: visitors.length })}</span>
              <span className="meta-2">{t('visitorsFree')}</span>
            </span>
            <Icon name="chevron" size={18} color="var(--ink-3)" />
          </Link>
          <div style={{ padding: '0 14px' }}>
            <Switch checked={s.settings.hideVisits} onChange={(v) => s.setSettings({ hideVisits: v })} label={t('hideMyVisits')} hint={t('hideMyVisitsHint')} />
          </div>
        </section>
      </div>
    </div>
  );
}

const ALL_COUNTRIES = Array.from(new Set(Object.values(LANG_COUNTRIES).flat()));
const PROMPT_KEYS: PromptKey[] = ['wordILove', 'wantToPractice', 'askMeAbout'];
const SLOTS = [
  { id: 'morning', from: 9, to: 12 },
  { id: 'afternoon', from: 14, to: 17 },
  { id: 'evening', from: 19, to: 21 },
] as const;

export function EditProfile({ onboarding = false }: { onboarding?: boolean }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState(s.me.name);
  const [country, setCountry] = useState(s.me.country);
  const [native, setNative] = useState<Lang[]>(s.me.native);
  const [learning, setLearning] = useState(s.me.learning);
  const [prompts, setPrompts] = useState<Record<PromptKey, string>>(() => {
    const base: Record<PromptKey, string> = { wordILove: '', wantToPractice: '', askMeAbout: '' };
    s.me.prompts.forEach((p) => { base[p.key] = p.answer; });
    return base;
  });
  const [interests, setInterests] = useState<Interest[]>(s.me.interests);
  const [slots, setSlots] = useState<Slot[]>(s.me.availability);

  // A preset cell is "on" when any saved slot that day overlaps its hours (saved slots may not match presets exactly).
  const preset = (from: number) => SLOTS.find((x) => x.from === from)!;
  const overlaps = (x: Slot, day: number, from: number) => x.day === day && x.from < preset(from).to && preset(from).from < x.to;
  const hasSlot = (day: number, from: number) => slots.some((x) => overlaps(x, day, from));
  const toggleSlot = (day: number, from: number, to: number) => setSlots(hasSlot(day, from) ? slots.filter((x) => !overlaps(x, day, from)) : [...slots, { day, from, to }]);
  const toggleNative = (l: Lang) => {
    if (native.includes(l)) { if (native.length > 1) setNative(native.filter((x) => x !== l)); return; }
    setNative([...native, l]);
    setLearning(learning.filter((x) => x.lang !== l));
  };
  const setLevel = (l: Lang, level: Level | null) => {
    if (level === null) { if (learning.length > 1) setLearning(learning.filter((x) => x.lang !== l)); return; }
    setLearning(learning.some((x) => x.lang === l) ? learning.map((x) => (x.lang === l ? { ...x, level } : x)) : [...learning, { lang: l, level }]);
  };

  const [saving, setSaving] = useState(false);
  const save = async () => {
    const patch = {
      name: name.trim() || s.me.name,
      country,
      native,
      learning,
      prompts: PROMPT_KEYS.filter((k) => prompts[k].trim()).map((k) => ({ key: k, answer: prompts[k].trim() })),
      interests,
      availability: slots.sort((a, b) => a.day - b.day || a.from - b.from),
    };
    if (onboarding) {
      if (!name.trim() || !country) { s.showToast(t('profileRequired')); return; }
      setSaving(true);
      const err = await s.completeOnboarding(patch);
      setSaving(false);
      if (err) { s.showToast(err); return; }
      navigate('/discover', { replace: true });
      return;
    }
    s.updateMe(patch);
    if (!learning.some((l) => l.lang === s.activeLang)) s.setActiveLang(learning[0].lang);
    s.showToast(t('profileSaved'));
    navigate('/profile');
  };

  return (
    <div className="screen">
      <TopBar
        back={onboarding ? false : undefined}
        title={onboarding ? t('createProfile') : t('editProfile')}
        actions={<button className="btn btn-ghost" onClick={save} disabled={saving}>{onboarding ? t('createProfileDone') : t('saveChanges')}</button>}
      />
      <div className="scroll pad" style={{ paddingTop: 16, paddingBottom: 32 }}>
        {onboarding && <p className="small" style={{ marginBottom: 16 }}>{t('createProfileIntro')}</p>}
        <div className="row gap-12">
          <Avatar user={{ ...s.me, country }} size={72} flag={!!country} />
          <button className="btn btn-outline btn-sm" onClick={() => s.showToast(t('photoUploadLater'))}><Icon name="camera" size={18} />{t('changePhoto')}</button>
        </div>

        <label htmlFor="name" className="field-label" style={{ marginTop: 20 }}>{t('name')}</label>
        <input id="name" className="field" value={name} onChange={(e) => setName(e.target.value)} />

        <label htmlFor="country" className="field-label" style={{ marginTop: 14 }}>{t('flagOnAvatar')}</label>
        <div className="row gap-10">
          {country && <Flag code={country} size={28} />}
          <select id="country" className="field grow" value={country} onChange={(e) => setCountry(e.target.value)}>
            {!country && <option value="" disabled>{t('chooseCountry')}</option>}
            {ALL_COUNTRIES.map((c) => <option key={c} value={c}>{countryName(c, locale)}</option>)}
          </select>
        </div>
        <p className="meta" style={{ marginTop: 4 }}>{t('flagHint')}</p>

        <h3 className="h3" style={{ marginTop: 24 }}>{t('languages')}</h3>
        <p className="label" style={{ margin: '10px 0 8px' }}>{t('iTeach')}</p>
        <div className="row gap-8" style={{ flexWrap: 'wrap' }}>
          {LANGS.map((l) => <button key={l} className="chip" aria-pressed={native.includes(l)} onClick={() => toggleNative(l)}>{langLabel(l, locale)}</button>)}
        </div>
        <p className="label" style={{ margin: '16px 0 8px' }}>{t('iLearn')}</p>
        <div className="stack">
          {LANGS.filter((l) => !native.includes(l)).map((l) => {
            const cur = learning.find((x) => x.lang === l);
            return (
              <div key={l} className="row gap-12" style={{ padding: '8px 0', borderBottom: '1px solid var(--line-soft)' }}>
                <span className="grow" style={{ fontWeight: 500 }}>{langLabel(l, locale)}</span>
                <label className="sr-only" htmlFor={`lv-${l}`}>{t('yourLevel')}</label>
                <select id={`lv-${l}`} className="field" style={{ width: 156, height: 40 }} value={cur?.level ?? ''} onChange={(e) => setLevel(l, e.target.value ? (e.target.value as Level) : null)}>
                  <option value="">{t('notLearning')}</option>
                  {LEVELS.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
                </select>
              </div>
            );
          })}
        </div>

        <h3 className="h3" style={{ marginTop: 24 }}>{t('conversationStarters')}</h3>
        {PROMPT_KEYS.map((k) => (
          <div key={k} style={{ marginTop: 12 }}>
            <label htmlFor={`p-${k}`} className="field-label">{t(`prompt_${k}`)}</label>
            <textarea id={`p-${k}`} className="field" style={{ minHeight: 72 }} value={prompts[k]} maxLength={140} onChange={(e) => setPrompts({ ...prompts, [k]: e.target.value })} placeholder={t('promptPlaceholder')} />
          </div>
        ))}

        <h3 className="h3" style={{ marginTop: 24 }}>{t('interests')}</h3>
        <div className="row gap-8" style={{ flexWrap: 'wrap', marginTop: 10 }}>
          {INTERESTS.map((i) => <button key={i} className="chip" aria-pressed={interests.includes(i)} onClick={() => setInterests(interests.includes(i) ? interests.filter((x) => x !== i) : [...interests, i])}>{t(`interest_${i}`)}</button>)}
        </div>

        <h3 className="h3" style={{ marginTop: 24 }}>{t('freeForCalls')}</h3>
        <p className="meta" style={{ marginTop: 2 }}>{t('availabilityHint')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '64px repeat(7, minmax(0, 1fr))', gap: 4, marginTop: 12, alignItems: 'center' }}>
          <span />
          {[0, 1, 2, 3, 4, 5, 6].map((d) => <span key={d} className="label" style={{ textAlign: 'center' }}>{weekdayShort(d, locale)}</span>)}
          {SLOTS.map((sl) => (
            <Row key={sl.id} label={t(`slot_${sl.id}`)}>
              {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                <button key={d} aria-pressed={hasSlot(d, sl.from)} aria-label={`${weekdayShort(d, locale)} ${t(`slot_${sl.id}`)}`} onClick={() => toggleSlot(d, sl.from, sl.to)} style={{ height: 36, borderRadius: 6, background: hasSlot(d, sl.from) ? 'var(--teal)' : 'var(--surface)', transition: 'background-color 150ms ease' }} />
              ))}
            </Row>
          ))}
        </div>

        <button className="btn btn-primary btn-block" style={{ marginTop: 28 }} onClick={save}>{t('saveChanges')}</button>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <span className="meta" style={{ fontSize: 12 }}>{label}</span>
      {children}
    </>
  );
}

/** Contact rules some demo users set for themselves. Mirrors the contact filters every user can set. */
const DEMO_RULES: Record<string, 'learnersOnly' | 'verifiedOnly'> = { elodie: 'learnersOnly', joao: 'learnersOnly' };

export function Visitors() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const [blockedInfo, setBlockedInfo] = useState<string | null>(null);
  const list = s.visitors.filter((v) => !s.blocked.includes(v.userId));
  const canContact = (id: string) => {
    const u = s.user(id);
    const rule = DEMO_RULES[id];
    if (rule === 'learnersOnly') return s.me.learning.some((l) => u.native.includes(l.lang));
    if (rule === 'verifiedOnly') return s.me.verified;
    return true;
  };
  return (
    <div className="screen">
      <TopBar title={t('profileVisitors')} subtitle={t('visitorsFree')} back="/profile" />
      <div className="scroll">
        <p className="small pad" style={{ padding: '14px 16px' }}>{s.settings.hideVisits ? t('visitsHiddenNote') : t('visitsVisibleNote')}</p>
        {list.length === 0 && <Empty title={t('noVisitors')} />}
        <ul>
          {list.map((v) => {
            const u = s.user(v.userId);
            const ok = canContact(u.id);
            const conv = s.conversations.find((c) => c.userId === u.id);
            return (
              <li key={v.userId} className="list-row">
                <Link to={`/u/${u.id}`} className="row gap-12 grow" style={{ color: 'var(--ink)' }}>
                  <Avatar user={u} size={48} />
                  <span className="grow">
                    <span style={{ display: 'block', fontWeight: 600 }}>{u.name}</span>
                    <span className="meta-2">{u.native.map((l) => langLabel(l, locale)).join(', ')} · {relTime(v.at, locale)}</span>
                  </span>
                </Link>
                <button className={`btn btn-sm ${ok ? 'btn-outline accent-text' : 'btn-outline'}`} style={ok ? undefined : { color: 'var(--ink-3)' }} onClick={() => (ok ? navigate(conv ? `/chat/${conv.id}` : `/u/${u.id}`) : setBlockedInfo(u.id))}>
                  {ok ? t('message') : t('cantMessage')}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <Sheet open={!!blockedInfo} onClose={() => setBlockedInfo(null)} title={t('contactFilterTitle')}>
        {blockedInfo && <p className="body">{t('contactFilterBody', { name: s.user(blockedInfo).name.split(' ')[0], lang: langName(s.user(blockedInfo).native[0], locale) })}</p>}
        <button className="btn btn-outline btn-block" style={{ marginTop: 16 }} onClick={() => setBlockedInfo(null)}>{t('understood')}</button>
      </Sheet>
    </div>
  );
}

const ACCENTS = [
  { hex: '#0071E3', key: 'colorBlue' },
  { hex: '#5856D6', key: 'colorIndigo' },
  { hex: '#8944AB', key: 'colorPurple' },
  { hex: '#D30F45', key: 'colorPink' },
  { hex: '#C93400', key: 'colorOrange' },
  { hex: '#248A3D', key: 'colorGreen' },
] as const;


export function Settings() {
  const t = useT();
  const s = useStore();
  const navigate = useNavigate();
  const [resetOpen, setResetOpen] = useState(false);
  const st = s.settings;
  return (
    <div className="screen">
      <TopBar title={t('settings')} back="/profile" />
      <div className="scroll pad" style={{ paddingBottom: 32 }}>
        <h2 className="label" style={{ margin: '20px 0 8px' }}>{t('appLanguage')}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          {UI_LANGS.map((l, i) => <button key={l} className="chip" style={{ height: 44, justifyContent: 'center', fontSize: 14, gridColumn: i < 2 ? 'span 1' : undefined }} aria-pressed={st.uiLang === l} onClick={() => s.setSettings({ uiLang: l })}>{UI_LANG_NAMES[l]}</button>)}
        </div>

        <h2 className="label" style={{ margin: '24px 0 8px' }}>{t('accentColor')}</h2>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          {ACCENTS.map((a) => (
            <button key={a.hex} className="stack gap-6 press" style={{ alignItems: 'center', width: 50 }} aria-pressed={st.accent === a.hex} aria-label={t(a.key)} onClick={() => s.setSettings({ accent: a.hex })}>
              <span style={{ width: 40, height: 40, borderRadius: '50%', background: a.hex, boxShadow: st.accent === a.hex ? `0 0 0 2px #FFFFFF, 0 0 0 4px ${a.hex}` : 'none', transition: 'box-shadow 150ms ease' }} />
              <span className="meta" style={{ fontSize: 11 }}>{t(a.key)}</span>
            </button>
          ))}
        </div>

        <h2 className="label" style={{ margin: '28px 0 0' }}>{t('privacy')}</h2>
        <Switch checked={st.hideVisits} onChange={(v) => s.setSettings({ hideVisits: v })} label={t('hideMyVisits')} hint={t('hideMyVisitsHint')} />
        <Switch checked={st.showAge} onChange={(v) => s.setSettings({ showAge: v })} label={t('showAge')} hint={t('hiddenByDefault')} />
        <Switch checked={st.showLocalTime} onChange={(v) => s.setSettings({ showLocalTime: v })} label={t('showLocalTime')} hint={t('hiddenByDefault')} />

        <h2 className="label" style={{ margin: '24px 0 0' }}>{t('whoCanMessageMe')}</h2>
        <Switch checked={st.contactVerifiedOnly} onChange={(v) => s.setSettings({ contactVerifiedOnly: v })} label={t('verifiedOnly')} hint={t('contactVerifiedHint')} />
        <Switch checked={st.contactLearnersOnly} onChange={(v) => s.setSettings({ contactLearnersOnly: v })} label={t('learnersOfMyLanguage')} hint={t('learnersHint')} />
        <div className="row gap-12" style={{ padding: '10px 0' }}>
          <span className="grow" style={{ fontSize: 15, fontWeight: 500 }}>{t('ageRange')}</span>
          <label className="sr-only" htmlFor="age-min">{t('minimumAge')}</label>
          <input id="age-min" type="number" className="field num" style={{ width: 72, textAlign: 'center' }} min={18} max={st.ageMax} value={st.ageMin} onChange={(e) => s.setSettings({ ageMin: Math.max(18, Number(e.target.value) || 18) })} />
          <span className="meta">–</span>
          <label className="sr-only" htmlFor="age-max">{t('maximumAge')}</label>
          <input id="age-max" type="number" className="field num" style={{ width: 72, textAlign: 'center' }} min={st.ageMin} max={99} value={st.ageMax} onChange={(e) => s.setSettings({ ageMax: Math.min(99, Number(e.target.value) || 99) })} />
        </div>

        <h2 className="label" style={{ margin: '24px 0 0' }}>{t('notifications')}</h2>
        <Switch checked={st.notifications} onChange={(v) => s.setSettings({ notifications: v })} label={t('pushNotifications')} />
        <Switch checked={st.quietHours} onChange={(v) => s.setSettings({ quietHours: v })} label={t('quietHours')} hint={t('quietHoursHint')} />

        <h2 className="label" style={{ margin: '24px 0 8px' }}>{t('blockedUsers')}</h2>
        {s.blocked.length === 0 ? <p className="small">{t('noBlocked')}</p> : s.blocked.map((id) => {
          const u = s.user(id);
          return (
            <div key={id} className="row gap-12" style={{ padding: '8px 0' }}>
              <Avatar user={u} size={36} flag={false} />
              <span className="grow">{u.name}</span>
              <button className="btn btn-outline btn-sm" onClick={() => { s.unblock(id); s.showToast(t('unblocked')); }}>{t('unblock')}</button>
            </div>
          );
        })}

        <h2 className="label" style={{ margin: '24px 0 8px' }}>{t('safetyCenter')}</h2>
        <p className="small">{t('safetyCenterBody')}</p>

        <div className="divider" style={{ margin: '24px 0 16px' }} />
        <SignedInAs />
        <button className="btn btn-outline btn-block" onClick={async () => { await signOut(); navigate('/', { replace: true }); }}>{t('signOut')}</button>
        <button className="btn btn-block" style={{ marginTop: 8, color: 'var(--error)' }} onClick={() => setResetOpen(true)}>{t('resetDemo')}</button>
        <p className="meta" style={{ marginTop: 12, textAlign: 'center' }}>{t('demoNote')}</p>
      </div>
      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} title={t('resetDemo')}>
        <p className="small">{t('resetDemoBody')}</p>
        <div className="row gap-8" style={{ marginTop: 16 }}>
          <button className="btn btn-outline grow" onClick={() => setResetOpen(false)}>{t('cancel')}</button>
          <button className="btn grow" style={{ background: 'var(--error)', color: '#FFFFFF' }} onClick={() => { s.resetDemo(); setResetOpen(false); navigate('/'); }}>{t('reset')}</button>
        </div>
      </Sheet>
    </div>
  );
}

function SignedInAs() {
  const t = useT();
  const { session } = useAuth();
  const email = session?.user.email;
  return email ? <p className="meta" style={{ marginBottom: 8, textAlign: 'center' }}>{t('signedInAs', { email })}</p> : null;
}
