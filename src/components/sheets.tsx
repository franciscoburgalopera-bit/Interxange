import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { tIn, useLocale, useT } from '../i18n';
import { LANGS, LEVELS, type Lang, type Level, type User } from '../data/types';
import { langLabel, langName } from '../lib';
import { Avatar, Sheet } from './ui';
import { Icon } from './Icon';

const GREETING_ONLY = /^\s*(hi|hello|hey|hola|buenas|oi|olá|ola|salut|bonjour|coucou|yo)[\s!.?¡¿]*$/i;

export function OpenerSheet({ user, open, onClose }: { user: User; open: boolean; onClose: () => void }) {
  const t = useT();
  const locale = useLocale();
  const { me, activeLang, startConversation, showToast } = useStore();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const lang: Lang = user.native.includes(activeLang) ? activeLang : user.native[0] ?? activeLang;
  const level = me.learning.find((l) => l.lang === lang)?.level ?? 'A2';

  const ideas = useMemo(() => {
    const out: string[] = [];
    // New profiles may have no interests yet: only suggest this opener when there is one to mention.
    const shared = user.interests.find((i) => me.interests.includes(i)) ?? user.interests[0];
    if (shared) out.push(tIn(lang, 'openerInterest', { name: user.name.split(' ')[0], interest: tIn(lang, `interest_${shared}`).toLowerCase() }));
    const p = user.prompts[0];
    if (p) {
      const topic = p.answer.split(/[.:,]/)[0].split(' ').slice(0, 5).join(' ');
      out.push(tIn(lang, 'openerPrompt', { topic }));
    }
    if (me.learning.some((l) => l.lang === lang)) out.push(tIn(lang, 'openerPractice', { lang: langName(lang, lang).toLowerCase(), level, mine: langName(me.native[0], lang).toLowerCase() }));
    return out;
  }, [user, me, lang, level]);

  const lowEffort = GREETING_ONLY.test(text);
  const canSend = text.trim().length > 0 && !lowEffort;

  const send = () => {
    const id = startConversation(user.id, text.trim(), lang);
    setText('');
    onClose();
    showToast(t('sentTo', { name: user.name.split(' ')[0] }));
    navigate(`/chat/${id}`);
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('firstMessageTitle', { name: user.name.split(' ')[0] })}>
      <div className="row gap-10" style={{ marginBottom: 12 }}>
        <Avatar user={user} size={40} />
        <p className="small grow">{t('firstMessageHint', { lang: langName(lang, locale) })}</p>
      </div>
      <p className="label" style={{ marginBottom: 6 }}>{t('suggestedOpeners')}</p>
      <div className="stack" style={{ borderTop: '1px solid var(--line)' }}>
        {ideas.map((idea) => (
          <button key={idea} className="press" onClick={() => setText(idea)} style={{ padding: '12px 0', borderBottom: '1px solid var(--line)', fontSize: 15, lineHeight: '22px' }}>
            {idea}
          </button>
        ))}
      </div>
      <label htmlFor="opener" className="field-label" style={{ marginTop: 16 }}>{t('yourMessage')}</label>
      <textarea id="opener" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('openerPlaceholder')} rows={3} />
      {lowEffort && <p className="meta" style={{ marginTop: 6, color: 'var(--error)' }}>{t('noBareHi')}</p>}
      <button className="btn btn-primary btn-block" style={{ marginTop: 12 }} disabled={!canSend} onClick={send}>
        {t('send')}
      </button>
    </Sheet>
  );
}

export function LanguageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const locale = useLocale();
  const { me, activeLang, setActiveLang, updateMe, showToast } = useStore();
  const [adding, setAdding] = useState<Lang | null>(null);
  const [level, setLevel] = useState<Level>('A2');
  const available = LANGS.filter((l) => !me.native.includes(l) && !me.learning.some((x) => x.lang === l));

  const add = () => {
    if (!adding) return;
    updateMe({ learning: [...me.learning, { lang: adding, level }] });
    setActiveLang(adding);
    showToast(t('nowPracticing', { lang: langName(adding, locale) }));
    setAdding(null);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('practiceWhich')}>
      <div className="stack" style={{ borderTop: '1px solid var(--line)' }}>
        {me.learning.map((l) => (
          <button key={l.lang} className="row gap-12 press" style={{ padding: '14px 0', borderBottom: '1px solid var(--line)' }} onClick={() => { setActiveLang(l.lang); onClose(); }} aria-pressed={activeLang === l.lang}>
            <span className="grow">
              <span className="body" style={{ display: 'block', fontWeight: 600 }}>{langLabel(l.lang, locale)}</span>
              <span className="meta-2">{t('levelLabel', { level: l.level })}</span>
            </span>
            {activeLang === l.lang && <Icon name="check" size={20} color="var(--accent)" stroke={2} />}
          </button>
        ))}
      </div>
      {available.length > 0 && (
        <div style={{ marginTop: 18 }}>
          <p className="label" style={{ marginBottom: 8 }}>{t('addLanguage')}</p>
          <div className="hscroll" style={{ marginBottom: 12 }}>
            {available.map((l) => (
              <button key={l} className="chip" aria-pressed={adding === l} onClick={() => setAdding(l)}>{langLabel(l, locale)}</button>
            ))}
          </div>
          {adding && (
            <>
              <p className="label" style={{ marginBottom: 8 }}>{t('yourLevel')}</p>
              <div className="hscroll" style={{ marginBottom: 12 }}>
                {LEVELS.map((lv) => (
                  <button key={lv} className="chip" aria-pressed={level === lv} onClick={() => setLevel(lv)}>{lv}</button>
                ))}
              </div>
              <p className="meta" style={{ marginBottom: 10 }}>{t(`cefr_${level}`)}</p>
              <button className="btn btn-primary btn-block" onClick={add}>{t('addAndPractice', { lang: langName(adding, locale) })}</button>
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

export function ReportSheet({ user, open, onClose, onDone }: { user: User; open: boolean; onClose: () => void; onDone?: () => void }) {
  const t = useT();
  const { report, block, showToast } = useStore();
  const [reason, setReason] = useState<string | null>(null);
  const [alsoBlock, setAlsoBlock] = useState(true);
  const reasons = ['reasonFlirting', 'reasonSexual', 'reasonContact', 'reasonSpam', 'reasonRude', 'reasonOther'] as const;
  const submit = () => {
    report(user.id);
    if (alsoBlock) block(user.id);
    showToast(t('reportSent'));
    onClose();
    onDone?.();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('reportTitle', { name: user.name.split(' ')[0] })}>
      <p className="small" style={{ marginBottom: 10 }}>{t('reportBody')}</p>
      <div className="stack" style={{ borderTop: '1px solid var(--line)' }}>
        {reasons.map((r) => (
          <button key={r} className="row gap-12" style={{ padding: '13px 0', borderBottom: '1px solid var(--line)', fontSize: 15 }} onClick={() => setReason(r)} aria-pressed={reason === r}>
            <span className="grow">{t(r)}</span>
            <span style={{ width: 20, height: 20, borderRadius: '50%', border: reason === r ? '6px solid var(--accent)' : '1.5px solid #C7C7CC' }} />
          </button>
        ))}
      </div>
      <button role="switch" aria-checked={alsoBlock} onClick={() => setAlsoBlock(!alsoBlock)} className="row gap-12" style={{ width: '100%', padding: '14px 0' }}>
        <span className="grow" style={{ fontSize: 15, fontWeight: 500 }}>{t('alsoBlock')}</span>
        <span className="switch" />
      </button>
      <button className="btn btn-primary btn-block" disabled={!reason} onClick={submit}>{t('sendReport')}</button>
    </Sheet>
  );
}
