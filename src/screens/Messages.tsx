import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { Avatar, Empty, ExchangeMeter, Sheet, TopBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { langLabel, langName, longDate, shortDate } from '../lib';
import type { Conversation, Lang, Message } from '../data/types';

/** Share of the language I'm learning in a conversation, by characters typed and seconds spoken. */
export function balance(conv: Conversation, target: Lang) {
  let a = 0;
  let b = 0;
  conv.messages.forEach((m: Message) => {
    const weight = m.kind === 'voice' ? (m.voice?.seconds ?? 0) * 12 : (m.text?.length ?? 0);
    if (!m.lang || !weight) return;
    if (m.lang === target) a += weight;
    else b += weight;
  });
  return a + b === 0 ? 50 : Math.round((a / (a + b)) * 100);
}

/**
 * Read receipts (demo rule until the backend tracks real reads): a message of mine counts as seen
 * when the partner wrote after it, is typing now, or a couple of minutes have passed.
 */
export function isSeen(conv: Conversation, m: Message, typing: boolean) {
  if (m.from !== 'me') return false;
  if (typing) return true;
  if (conv.messages.some((x) => x.from !== 'me' && x.at > m.at)) return true;
  return Date.now() - m.at > 2 * 60 * 1000;
}

export function Receipt({ seen, label }: { seen: boolean; label: string }) {
  return (
    <span role="img" aria-label={label} style={{ display: 'inline-flex', color: seen ? 'var(--accent)' : 'var(--ink-3)', verticalAlign: 'middle' }}>
      <Icon name={seen ? 'checks' : 'check'} size={16} stroke={2} />
    </span>
  );
}

export function preview(m: Message | undefined, t: ReturnType<typeof useT>, name: string) {
  if (!m) return '';
  const mine = m.from === 'me';
  switch (m.kind) {
    case 'correction': return mine ? t('youCorrected', { text: m.correction!.corrected }) : t('correctedYours', { text: m.correction!.corrected });
    case 'voice': return `${mine ? t('you') + ': ' : ''}${t('voiceNote')} · 0:${String(m.voice?.seconds ?? 0).padStart(2, '0')}`;
    case 'call': return t('callEnded', { n: m.call?.minutes ?? 0 });
    default: return mine ? `${t('you')}: ${m.text}` : m.text ?? name;
  }
}

export default function Messages() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);

  const active = s.conversations.filter((c) => c.status === 'active');
  const requests = s.conversations.filter((c) => c.status === 'request');
  const sorted = useMemo(() => {
    const list = [...active].sort((a, b) => (b.messages.at(-1)?.at ?? 0) - (a.messages.at(-1)?.at ?? 0));
    const needle = q.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((c) => s.user(c.userId).name.toLowerCase().includes(needle) || c.messages.some((m) => (m.text ?? m.correction?.corrected ?? '').toLowerCase().includes(needle)));
  }, [active, q, s]);
  const upcoming = active.filter((c) => c.scheduledCall).sort((a, b) => a.scheduledCall!.at - b.scheduledCall!.at)[0];

  return (
    <div className="screen">
      <div className="scroll">
        <header className="page-header" style={{ paddingBottom: 12 }}>
          <div className="row between">
            <h1 className="h1">{t('tabMessages')}</h1>
            <button className="icon-btn bordered" aria-label={t('newMessage')} onClick={() => setNewOpen(true)}><Icon name="pen" size={20} /></button>
          </div>
          <label htmlFor="msg-search" className="sr-only">{t('searchMessages')}</label>
          <div style={{ position: 'relative', marginTop: 14 }}>
            <Icon name="search" size={18} color="var(--ink-3)" style={{ position: 'absolute', left: 12, top: 13 }} />
            <input id="msg-search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('searchPlaceholder')} style={{ paddingLeft: 38 }} />
          </div>
        </header>

        {upcoming && !q && (
          <section className="card row gap-12" style={{ margin: '4px 16px 8px' }} aria-label={t('upcomingCall')}>
            <span style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--green-tint)', color: 'var(--green-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}><Icon name="phone" size={20} /></span>
            <div className="grow">
              <p style={{ fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>{t('voiceCallWith', { name: s.user(upcoming.userId).name.split(' ')[0] })}</p>
              <p className="meta-2 num">{longDate(upcoming.scheduledCall!.at, locale)} · {upcoming.scheduledCall!.minutes} min · {t('firstLangFirst', { lang: langName(upcoming.scheduledCall!.firstLang, locale) })}</p>
            </div>
            <button className="btn btn-ghost" style={{ fontSize: 14 }} onClick={() => setCallOpen(true)}>{t('details')}</button>
          </section>
        )}

        {requests.length > 0 && !q && (
          <>
            <Link to="/messages/requests" className="row-link">
              <span className="grow">
                <span style={{ display: 'block', fontSize: 15, lineHeight: '20px', fontWeight: 600 }}>{t('messageRequests')}</span>
                <span className="meta-2" style={{ display: 'block' }}>{t('requestsHint', { n: requests.length })}</span>
              </span>
              <span className="count dark num">{requests.length}</span>
              <Icon name="chevron" size={18} color="var(--ink-3)" stroke={1.8} />
            </Link>
            <div className="divider" style={{ margin: '4px 16px 0' }} />
          </>
        )}

        {sorted.length === 0 ? (
          <Empty title={q ? t('noResults') : t('noChatsTitle')} body={q ? undefined : t('noChatsBody')} action={!q ? <Link to="/discover" className="btn btn-primary btn-sm">{t('findPartners')}</Link> : undefined} />
        ) : (
          <ul>
            {sorted.map((c) => {
              const u = s.user(c.userId);
              const last = c.messages.at(-1);
              const share = balance(c, s.activeLang);
              return (
                <li key={c.id}>
                  <Link to={`/chat/${c.id}`} className="row-link" style={{ alignItems: 'flex-start', borderBottom: '1px solid var(--line-soft)' }}>
                    <Avatar user={u} size={52} ring={u.online} />
                    <span className="grow">
                      <span className="row gap-8" style={{ alignItems: 'baseline' }}>
                        <span style={{ fontSize: 16, lineHeight: '22px', fontWeight: 600 }}>{u.name}</span>
                        {u.online && <span className="sr-only">{t('online')}</span>}
                        <span className="meta num" style={{ marginLeft: 'auto', fontSize: 12 }}>{last ? shortDate(last.at, locale) : ''}</span>
                      </span>
                      <span className="row gap-8" style={{ marginTop: 2 }}>
                        <span className="grow ellipsis" style={{ fontSize: 14, lineHeight: '20px', color: c.unread ? 'var(--ink)' : 'var(--ink-2)', fontWeight: c.unread ? 500 : 400 }}>
                          {s.typing[c.id] ? <em className="accent" style={{ fontStyle: 'normal' }}>{t('typing')}</em> : (
                            <>
                              {last?.from === 'me' && last.kind !== 'call' && <><Receipt seen={isSeen(c, last, false)} label={isSeen(c, last, false) ? t('seen') : t('sent')} />{' '}</>}
                              {preview(last, t, u.name)}
                            </>
                          )}
                        </span>
                        {c.unread > 0 && <span className="count num">{c.unread}</span>}
                      </span>
                      <span className="row gap-8" style={{ marginTop: 8 }}>
                        <span style={{ width: 64 }}><ExchangeMeter a={share} aLabel={langName(s.activeLang, locale)} bLabel={t('otherLanguages')} height={3} /></span>
                        <span className="meta num" style={{ fontSize: 12 }}>
                          {share >= 70 ? t('balanceTooMuch', { lang: langLabel(s.activeLang, locale), n: share }) : share <= 30 ? t('balanceTooLittle', { lang: langLabel(s.activeLang, locale), n: share }) : t('balanceOk', { lang: langLabel(s.activeLang, locale), n: share })}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {!q && sorted.length > 0 && <p className="meta" style={{ margin: '20px 16px 28px' }}>{t('meterExplainer')}</p>}
      </div>

      <Sheet open={newOpen} onClose={() => setNewOpen(false)} title={t('newMessage')}>
        <p className="small" style={{ marginBottom: 8 }}>{t('newMessageHint')}</p>
        <div className="stack">
          {active.map((c) => {
            const u = s.user(c.userId);
            return (
              <button key={c.id} className="row gap-12" style={{ padding: '10px 0', borderBottom: '1px solid var(--line-soft)' }} onClick={() => { setNewOpen(false); navigate(`/chat/${c.id}`); }}>
                <Avatar user={u} size={40} />
                <span className="grow" style={{ fontWeight: 500 }}>{u.name}</span>
                <Icon name="chevron" size={18} color="var(--ink-3)" />
              </button>
            );
          })}
        </div>
        <Link to="/discover" className="btn btn-outline btn-block" style={{ marginTop: 14 }} onClick={() => setNewOpen(false)}>{t('findNewPartners')}</Link>
      </Sheet>

      {upcoming && (
        <Sheet open={callOpen} onClose={() => setCallOpen(false)} title={t('voiceCallWith', { name: s.user(upcoming.userId).name.split(' ')[0] })}>
          <p className="body num">{longDate(upcoming.scheduledCall!.at, locale)}</p>
          <p className="small" style={{ marginTop: 4 }}>{t('callPlan', { lang: langName(upcoming.scheduledCall!.firstLang, locale), n: upcoming.scheduledCall!.minutes / 2 })}</p>
          <div className="stack gap-8" style={{ marginTop: 16 }}>
            <button className="btn btn-primary btn-block" onClick={() => { setCallOpen(false); navigate(`/call/${upcoming.id}`); }}>{t('startCallNow')}</button>
            <button className="btn btn-outline btn-block" onClick={() => { setCallOpen(false); navigate(`/chat/${upcoming.id}`); }}>{t('openChat')}</button>
            <button className="btn btn-block" style={{ color: 'var(--error)' }} onClick={() => { s.cancelCall(upcoming.id); setCallOpen(false); s.showToast(t('callCancelled')); }}>{t('cancelCall')}</button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

export function Requests() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const requests = s.conversations.filter((c) => c.status === 'request');
  return (
    <div className="screen">
      <TopBar title={t('messageRequests')} back="/messages" />
      <div className="scroll">
        <p className="small pad" style={{ padding: '14px 16px' }}>{t('requestsExplainer')}</p>
        {requests.length === 0 && <Empty title={t('noRequests')} />}
        {requests.map((c) => {
          const u = s.user(c.userId);
          const first = c.messages[0];
          return (
            <article key={c.id} className="pad" style={{ paddingTop: 14, paddingBottom: 16, borderTop: '1px solid var(--line)' }}>
              <Link to={`/u/${u.id}`} className="row gap-12" style={{ color: 'var(--ink)' }}>
                <Avatar user={u} size={48} />
                <span className="grow">
                  <span style={{ display: 'block', fontWeight: 600 }}>{u.name}</span>
                  <span className="meta-2">{u.native.map((l) => langLabel(l, locale)).join(', ')} · {t('learningLevel', { lang: langName(u.learning[0].lang, locale), level: u.learning[0].level })}</span>
                </span>
                <span className="meta" style={{ fontSize: 12 }}>{shortDate(first.at, locale)}</span>
              </Link>
              <p className="bubble bubble-in" style={{ marginTop: 10 }}>{first.text}</p>
              <div className="row gap-8" style={{ marginTop: 10 }}>
                <button className="btn btn-primary btn-sm grow" onClick={() => { s.acceptRequest(c.id); navigate(`/chat/${c.id}`); }}>{t('accept')}</button>
                <button className="btn btn-outline btn-sm grow" onClick={() => { s.declineRequest(c.id); s.showToast(t('requestDeclined')); }}>{t('decline')}</button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
