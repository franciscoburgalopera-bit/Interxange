import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from '../store';
import { useLocale, useT } from '../i18n';
import { Avatar, Empty, Flag, TopBar, UnderlineInk } from '../components/ui';
import { Icon } from '../components/Icon';
import { LANG_COUNTRIES, LANGS, type Answer, type Lang, type Question } from '../data/types';
import { countryName, langLabel, langName, relTime, speak } from '../lib';

function SpaceChips({ lang, value, onChange, allLabel }: { lang: Lang; value: string; onChange: (v: string) => void; allLabel: string }) {
  const locale = useLocale();
  return (
    <div className="hscroll" role="group" style={{ padding: '14px 16px 4px' }}>
      <button className="chip" aria-pressed={value === 'all'} onClick={() => onChange('all')}><Icon name="globe" size={16} color="var(--ink-2)" />{allLabel}</button>
      {LANG_COUNTRIES[lang].map((c) => (
        <button key={c} className="chip" aria-pressed={value === c} onClick={() => onChange(c)}><Flag code={c} size={16} />{countryName(c, locale)}</button>
      ))}
    </div>
  );
}

export default function Forum() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const [lang, setLang] = useState<Lang>(s.activeLang);
  const [space, setSpace] = useState('all');
  const list = useMemo(
    () => s.questions
      .filter((q) => q.lang === lang)
      .filter((q) => space === 'all' || q.space === space || q.answers.some((a) => s.user(a.authorId).country === space))
      .sort((a, b) => b.at - a.at),
    [s, lang, space],
  );

  return (
    <div className="screen">
      <div className="scroll">
        <header className="page-header">
          <div className="row between">
            <h1 className="h1">{t('tabForum')}</h1>
            <Link to={`/forum/ask?lang=${lang}&space=${space}`} className="btn btn-outline btn-sm accent-text">{t('askQuestion')}</Link>
          </div>
          <nav className="utabs" aria-label={t('forumLanguage')} style={{ marginTop: 14 }}>
            {LANGS.map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => { setLang(l); setSpace('all'); }}>{langLabel(l, locale)}</button>
            ))}
            <UnderlineInk />
          </nav>
        </header>
        <SpaceChips lang={lang} value={space} onChange={setSpace} allLabel={t('allCountries')} />
        {list.length === 0 ? (
          <Empty title={t('noQuestionsTitle')} body={t('noQuestionsBody')} action={<Link to={`/forum/ask?lang=${lang}&space=${space}`} className="btn btn-primary btn-sm">{t('askQuestion')}</Link>} />
        ) : (
          <ul style={{ marginTop: 8 }}>
            {list.map((q) => <QuestionRow key={q.id} q={q} />)}
          </ul>
        )}
        <div style={{ height: 24 }} />
      </div>
    </div>
  );
}

function QuestionRow({ q }: { q: Question }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const countries = Array.from(new Set(q.answers.map((a) => s.user(a.authorId).country))).filter(Boolean).slice(0, 5);
  const best = bestAnswer(q, s.user);
  return (
    <li>
      <Link to={`/forum/q/${q.id}`} className="row-link" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: 6, borderBottom: '1px solid var(--line-soft)' }}>
        <span style={{ fontSize: 16, lineHeight: '22px', fontWeight: 500 }}>{q.title}</span>
        {best && <span className="small ellipsis" style={{ width: '100%' }}>{best.word ? <strong style={{ fontWeight: 600, color: 'var(--ink)' }}>{best.word}: </strong> : null}{best.body}</span>}
        <span className="row gap-8 meta num">
          {q.space === 'all' ? t('allCountries') : countryName(q.space, locale)} · {(q.answers.length === 1 ? t('answerOne') : t('answersCount', { n: q.answers.length }))} · {relTime(q.at, locale)}
          {countries.length > 0 && (
            <span className="row" style={{ marginLeft: 4 }}>
              {countries.map((c, i) => <span key={c} style={{ marginLeft: i ? -5 : 0, borderRadius: '50%', border: '2px solid var(--bg)', display: 'inline-flex' }}><Flag code={c} size={16} /></span>)}
            </span>
          )}
        </span>
      </Link>
    </li>
  );
}

function bestAnswer(q: Question, user: (id: string) => { native: Lang[] }) {
  return [...q.answers].filter((a) => user(a.authorId).native.includes(q.lang) && a.votes > 0).sort((a, b) => b.votes - a.votes)[0];
}

export function QuestionView() {
  const { id } = useParams();
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const q = s.questions.find((x) => x.id === id);
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const [country, setCountry] = useState('all');
  const [body, setBody] = useState('');
  const [word, setWord] = useState('');
  if (!q) return <div className="screen"><TopBar title="" back="/forum" /></div>;
  const author = s.user(q.authorId);
  const best = bestAnswer(q, s.user);
  const answerCountries = Array.from(new Set(q.answers.map((a) => s.user(a.authorId).country))).filter(Boolean);
  const answers = [...q.answers]
    .filter((a) => country === 'all' || s.user(a.authorId).country === country)
    .sort((a, b) => (a.id === best?.id ? -1 : b.id === best?.id ? 1 : sort === 'top' ? b.votes - a.votes : b.at - a.at));
  const iAmNative = s.me.native.includes(q.lang);

  const submit = () => {
    if (!body.trim()) return;
    s.answerQuestion(q.id, body.trim(), word.trim() || undefined);
    setBody('');
    setWord('');
    s.showToast(t('answerPosted'));
  };

  return (
    <div className="screen">
      <TopBar title={langLabel(q.lang, locale)} subtitle={q.space === 'all' ? t('allCountries') : countryName(q.space, locale)} back="/forum" />
      <div className="scroll">
        <article className="pad" style={{ paddingTop: 18, paddingBottom: 8 }}>
          <div className="row gap-8">
            <Avatar user={author} size={32} />
            <p className="meta-2"><span className="strong">{author.id === 'me' ? t('you') : author.name}</span> · {author.id === 'team' ? t('forumTeam') : author.learning.find((l) => l.lang === q.lang) ? t('learningLevel', { lang: langName(q.lang, locale), level: author.learning.find((l) => l.lang === q.lang)!.level }) : t('native')} · {relTime(q.at, locale)}</p>
          </div>
          <h2 style={{ marginTop: 12, fontSize: 22, lineHeight: '28px', fontWeight: 600, letterSpacing: '-0.015em' }}>{q.title}</h2>
          {q.body && <p className="body" style={{ marginTop: 8, color: 'var(--ink-2)' }}>{q.body}</p>}
          <p className="meta num" style={{ marginTop: 12 }}>{q.space === 'all' ? t('askedEveryCountry', { lang: langName(q.lang, locale) }) : t('askedCountry', { country: countryName(q.space, locale) })} · {t('answersFromCountries', { n: q.answers.length, c: answerCountries.length })}</p>
        </article>

        <div className="row between pad" style={{ padding: '14px 16px 6px', borderTop: '1px solid var(--line)', marginTop: 10 }}>
          <p className="num" style={{ fontSize: 14, fontWeight: 600 }}>{(answers.length === 1 ? t('answerOne') : t('answersCount', { n: answers.length }))}</p>
          <div className="row" style={{ gap: 2 }}>
            <button className="btn-tool" aria-pressed={sort === 'top'} onClick={() => setSort('top')}>{t('topFirst')}</button>
            <button className="btn-tool" aria-pressed={sort === 'new'} onClick={() => setSort('new')}>{t('newestFirst')}</button>
          </div>
        </div>
        {answerCountries.length > 1 && (
          <div className="hscroll" style={{ padding: '4px 16px 10px' }}>
            <button className="chip" aria-pressed={country === 'all'} onClick={() => setCountry('all')}>{t('allCountries')}</button>
            {answerCountries.map((c) => <button key={c} className="chip" aria-pressed={country === c} onClick={() => setCountry(c)}><Flag code={c} size={16} />{countryName(c, locale)}</button>)}
          </div>
        )}

        <div className="stack gap-10 pad">
          {answers.length === 0 && <p className="small" style={{ padding: '12px 0' }}>{t('beFirstToAnswer')}</p>}
          {answers.map((a) => <AnswerCard key={a.id} a={a} q={q} best={a.id === best?.id} />)}
        </div>

        <section className="pad" style={{ padding: '24px 16px 28px' }}>
          <h3 className="h3" style={{ fontSize: 16 }}>{t('yourAnswer')}</h3>
          <p className="meta" style={{ marginTop: 2, marginBottom: 10 }}>
            {iAmNative ? t('answeringAsNative', { country: countryName(s.me.country, locale) }) : t('answeringAsLearner')}
          </p>
          <label htmlFor="word" className="sr-only">{t('wordOptional')}</label>
          <input id="word" className="field" value={word} onChange={(e) => setWord(e.target.value)} placeholder={t('wordOptional')} />
          <label htmlFor="answer" className="sr-only">{t('yourAnswer')}</label>
          <textarea id="answer" className="field" style={{ marginTop: 8 }} value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('answerPlaceholder')} />
          <button className="btn btn-primary btn-block" style={{ marginTop: 10 }} disabled={!body.trim()} onClick={submit}>{t('postAnswer')}</button>
        </section>
      </div>
    </div>
  );
}

function AnswerCard({ a, q, best }: { a: Answer; q: Question; best: boolean }) {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const author = s.user(a.authorId);
  const voted = s.votes.includes(a.id);
  const native = author.native.includes(q.lang);
  return (
    <section className={`card${best ? ' tinted' : ''}`} aria-label={t('answerFrom', { name: author.name })}>
      {best && (
        <p className="row gap-6" style={{ fontSize: 12, lineHeight: '16px', fontWeight: 600, marginBottom: 10, color: 'var(--green-text)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.4 1.7 2.9-.2 1 2.7 2.4 1.7-.8 2.8.8 2.8-2.4 1.7-1 2.7-2.9-.2L12 21.5l-2.4-1.7-2.9.2-1-2.7-2.4-1.7.8-2.8-.8-2.8 2.4-1.7 1-2.7 2.9.2z" fill="currentColor" /></svg>
          {t('bestNativeAnswer')}
        </p>
      )}
      <div className="row gap-10">
        <Avatar user={author} size={36} />
        <p className="meta-2"><Link to={author.id === 'me' ? '/profile' : `/u/${author.id}`} className="strong" style={{ color: 'var(--ink)' }}>{author.id === 'me' ? t('you') : author.name}</Link> · {native ? t('native') : t('learner')} · {countryName(author.country, locale)}</p>
      </div>
      {a.word && <p style={{ marginTop: 10, fontSize: 20, lineHeight: '26px', fontWeight: 600, letterSpacing: '-0.01em' }}>{a.word}</p>}
      <p style={{ marginTop: a.word ? 4 : 10, fontSize: 15, lineHeight: '22px' }}>{a.body}</p>
      {a.example && <p className="small" style={{ marginTop: 6, fontStyle: 'italic' }}>{a.example}</p>}
      <div className="row gap-4" style={{ marginTop: 10 }}>
        <button className="row gap-6 press num" aria-pressed={voted} aria-label={t('upvote')} onClick={() => s.vote(a.id)} style={{ height: 36, padding: '0 10px 0 8px', borderRadius: 6, border: `1px solid ${voted ? 'var(--accent)' : 'var(--line)'}`, fontSize: 14, fontWeight: 600, color: voted ? 'var(--accent)' : 'var(--ink)', background: 'var(--paper)' }}>
          <Icon name="up" size={16} stroke={2} />{a.votes}
        </button>
        <button className="btn-tool" onClick={() => { if (!speak(`${a.word ? a.word + '. ' : ''}${a.example ?? a.body}`, q.lang)) s.showToast(t('noSpeech')); }}>{t('listen')}</button>
        <button className="btn-tool" onClick={() => {
          const ok = s.saveCard({ lang: q.lang, front: `${q.title} (${countryName(author.country, locale)})`, back: a.word ?? a.body, note: a.example ?? a.body, source: 'forum' });
          s.showToast(ok ? t('addedToNotebook') : t('alreadyInNotebook'));
        }}>{t('saveWord')}</button>
      </div>
    </section>
  );
}

export function Ask() {
  const t = useT();
  const locale = useLocale();
  const s = useStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [lang, setLang] = useState<Lang>((params.get('lang') as Lang) || s.activeLang);
  const [space, setSpace] = useState(params.get('space') || 'all');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const post = async () => {
    setPosting(true);
    const id = await s.askQuestion({ lang, space, title: title.trim(), body: body.trim() });
    setPosting(false);
    if (!id) return;
    s.showToast(t('questionPosted'));
    navigate(`/forum/q/${id}`, { replace: true });
  };
  return (
    <div className="screen">
      <TopBar title={t('askQuestion')} />
      <div className="scroll pad" style={{ paddingTop: 16, paddingBottom: 24 }}>
        <p className="label" style={{ marginBottom: 8 }}>{t('language')}</p>
        <div className="hscroll">
          {LANGS.map((l) => <button key={l} className="chip" aria-pressed={lang === l} onClick={() => { setLang(l); setSpace('all'); }}>{langLabel(l, locale)}</button>)}
        </div>
        <p className="label" style={{ margin: '18px 0 8px' }}>{t('whoShouldAnswer')}</p>
        <div className="row gap-8" style={{ flexWrap: 'wrap' }}>
          <button className="chip" aria-pressed={space === 'all'} onClick={() => setSpace('all')}><Icon name="globe" size={16} color="var(--ink-2)" />{t('allCountries')}</button>
          {LANG_COUNTRIES[lang].map((c) => <button key={c} className="chip" aria-pressed={space === c} onClick={() => setSpace(c)}><Flag code={c} size={16} />{countryName(c, locale)}</button>)}
        </div>
        <label htmlFor="q-title" className="field-label" style={{ marginTop: 18 }}>{t('questionTitle')}</label>
        <input id="q-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('questionTitlePlaceholder')} maxLength={120} />
        <label htmlFor="q-body" className="field-label" style={{ marginTop: 14 }}>{t('details')}</label>
        <textarea id="q-body" className="field" value={body} onChange={(e) => setBody(e.target.value)} placeholder={t('questionBodyPlaceholder')} />
        <p className="meta" style={{ marginTop: 10 }}>{t('askTip')}</p>
        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} disabled={posting || title.trim().length < 8} onClick={post}>{t('postQuestion')}</button>
      </div>
    </div>
  );
}
