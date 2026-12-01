import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { NavLink, useNavigate } from 'react-router-dom';
import type { User } from '../data/types';
import { useStore } from '../store';
import { useT } from '../i18n';
import { Icon } from './Icon';

export function Flag({ code, size = 18, label }: { code: string; size?: number; label?: string }) {
  return (
    <img
      className="flag"
      src={`/flags/${code}.svg`}
      width={size}
      height={size}
      alt={label ?? ''}
      aria-hidden={label ? undefined : true}
      style={{ width: size, height: size }}
    />
  );
}

/** First letters of the first two words that start with a letter (skips "(test)" and the like). */
function initialsOf(name: string) {
  return name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

export function Avatar({ user, size = 52, flag = true, ring = false }: { user: User; size?: number; flag?: boolean; ring?: boolean }) {
  const ringStyle = ring ? { boxShadow: '0 0 0 2px var(--bg), 0 0 0 4px var(--green)' } : undefined;
  const initials = initialsOf(user.name);
  const flagSize = Math.min(30, Math.max(14, Math.round(size * 0.36)));
  return (
    <span className="avatar" style={{ width: size, height: size }}>
      {user.photo ? (
        <img className="avatar-img" src={user.photo} alt="" style={{ objectPosition: 'center 25%', ...ringStyle }} />
      ) : (
        <span className="avatar-img" style={{ background: user.tone, fontSize: Math.round(size * 0.32), ...ringStyle }} aria-hidden="true">
          {initials}
        </span>
      )}
      {flag && user.country && <Flag code={user.country} size={flagSize} />}
    </span>
  );
}

export function Photo({ user, height = 300, radius = 8 }: { user: User; height?: number; radius?: number }) {
  const initials = initialsOf(user.name);
  return user.photo ? (
    <img className="photo" src={user.photo} alt={user.name} style={{ height, objectPosition: 'center 25%', borderRadius: radius }} />
  ) : (
    <div className="photo" style={{ height, background: user.tone, borderRadius: radius, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 56, fontWeight: 600, color: 'rgba(17,18,20,.28)' }} aria-hidden="true">
      {initials}
    </div>
  );
}

export function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="row gap-12" style={{ width: '100%', minHeight: 44, padding: '10px 0' }}>
      <span className="grow">
        <span className="body" style={{ display: 'block', fontSize: 15, fontWeight: 500 }}>{label}</span>
        {hint && <span className="meta-2" style={{ display: 'block' }}>{hint}</span>}
      </span>
      <span className="switch" />
    </button>
  );
}

export function Sheet({ open, onClose, title, children, label }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; label?: string }) {
  const t = useT();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  // Render at the app frame so the veil also covers the tab bar.
  const host = document.querySelector('.app');
  const content = (
    <>
      <div className="veil" onClick={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" aria-label={label ?? title}>
        <div className="sheet-handle" />
        {title && (
          <div className="row between" style={{ flex: 'none' }}>
            <h2 className="h3" style={{ fontSize: 18 }}>{title}</h2>
            <button className="icon-btn" onClick={onClose} aria-label={t('close')} style={{ justifyContent: 'flex-end' }}>
              <Icon name="close" size={20} />
            </button>
          </div>
        )}
        <div className="sheet-body">{children}</div>
      </section>
    </>
  );
  return host ? createPortal(content, host) : content;
}

export function TopBar({ title, subtitle, actions, back }: { title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: string | number | false }) {
  const navigate = useNavigate();
  const t = useT();
  return (
    <header className="topbar">
      {back !== false && (
        <button className="icon-btn" aria-label={t('back')} onClick={() => (typeof back === 'string' ? navigate(back) : navigate(-1))}>
          <Icon name="back" size={22} stroke={1.8} />
        </button>
      )}
      <div className="grow">
        {typeof title === 'string' ? <h1 className="topbar-title ellipsis">{title}</h1> : title}
        {subtitle && <p className="meta">{subtitle}</p>}
      </div>
      {actions}
    </header>
  );
}

export function TabBar() {
  const t = useT();
  const { conversations } = useStore();
  const unread = conversations.reduce((n, c) => n + c.unread, 0);
  const tabs = [
    { to: '/discover', icon: 'discover', label: t('tabDiscover') },
    { to: '/messages', icon: 'messages', label: t('tabMessages'), badge: unread },
    { to: '/forum', icon: 'forum', label: t('tabForum') },
    { to: '/practice', icon: 'practice', label: t('tabPractice') },
    { to: '/profile', icon: 'profile', label: t('tabProfile') },
  ];
  return (
    <nav className="tabbar" aria-label={t('mainNav')}>
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} className={({ isActive }) => (isActive ? 'active' : undefined)}>
          <Icon name={tab.icon} size={24} />
          {tab.label}
          {tab.badge ? <span className="tab-badge num" aria-label={t('unreadCount', { n: tab.badge })}>{tab.badge}</span> : null}
        </NavLink>
      ))}
    </nav>
  );
}

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className="toast" role="status">
      <Icon name="check" size={18} stroke={2} />
      <span className="grow">{toast.msg}</span>
      {toast.action && (
        <button className="toast-action" onClick={toast.action.run}>{toast.action.label}</button>
      )}
    </div>
  );
}

/** 50/50 bar. With `fill`, the bar grows from an even split to the real value when it first appears. */
export function ExchangeMeter({ a, aLabel, bLabel, height = 4, fill = false }: { a: number; aLabel: string; bLabel: string; height?: number; fill?: boolean }) {
  const [shown, setShown] = useState(fill ? 0 : a);
  useEffect(() => {
    if (!fill) { setShown(a); return; }
    const tm = window.setTimeout(() => setShown(a), 60);
    return () => window.clearTimeout(tm);
  }, [a, fill]);
  return (
    <div className={`meter${fill ? ' fill' : ''}`} role="img" aria-label={`${aLabel} ${a}%, ${bLabel} ${100 - a}%`} style={{ height }}>
      <span style={{ width: `${shown}%`, background: 'var(--accent)' }} />
      <span style={{ flex: 1, background: 'var(--orange)' }} />
    </div>
  );
}

/** Accent line under the pressed button of a `.utabs` nav; slides when the selection changes. */
export function UnderlineInk() {
  const ref = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const ink = ref.current;
    const nav = ink?.parentElement;
    if (!ink || !nav) return;
    const place = () => {
      const btn = nav.querySelector<HTMLElement>('button[aria-pressed="true"]');
      if (!btn) { ink.style.width = '0px'; return; }
      ink.classList.toggle('instant', !placed.current);
      ink.style.width = `${btn.offsetWidth}px`;
      ink.style.transform = `translateX(${btn.offsetLeft}px)`;
      placed.current = true;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  });
  return <span ref={ref} className="utabs-ink" aria-hidden="true" />;
}

/** Moves `.parallax` children slightly slower than the scroll of `ref`, for depth on photos. */
export function useParallax(ref: React.RefObject<HTMLElement>, strength = 0.08, max = 18) {
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const mid = box.top + box.height / 2;
      el.querySelectorAll<HTMLElement>('.parallax').forEach((n) => {
        const r = n.parentElement!.getBoundingClientRect();
        if (r.bottom < box.top - 100 || r.top > box.bottom + 100) return;
        const d = Math.max(-max, Math.min(max, (r.top + r.height / 2 - mid) * -strength));
        n.style.transform = `translate3d(0, ${d.toFixed(1)}px, 0)`;
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [ref, strength, max]);
}

export function CefrBar({ filled, label, color = 'var(--accent)' }: { filled: number; label: string; color?: string }) {
  return (
    <div role="img" aria-label={label} className="row gap-4" style={{ gap: 3 }}>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < filled ? color : 'var(--track)' }} />
      ))}
    </div>
  );
}

/** Small drawing for empty states: two chat bubbles in the brand colors with flags between them. */
export function EmptyArt() {
  return (
    <span aria-hidden="true" style={{ position: 'relative', width: 148, height: 96, display: 'block', marginBottom: 8 }}>
      <svg width="148" height="96" viewBox="0 0 148 96" style={{ position: 'absolute', inset: 0 }}>
        <path d="M14 10h68a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H40l-14 12V56H14A10 10 0 0 1 4 46V20a10 10 0 0 1 10-10z" fill="var(--accent-tint)" stroke="var(--accent)" strokeWidth="1.5" />
        <path d="M66 36h68a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10h-12v12l-14-12H66a10 10 0 0 1-10-10V46a10 10 0 0 1 10-10z" fill="var(--orange-tint)" stroke="var(--orange)" strokeWidth="1.5" />
        <rect x="18" y="26" width="44" height="5" rx="2.5" fill="var(--accent)" opacity="0.5" />
        <rect x="18" y="36" width="30" height="5" rx="2.5" fill="var(--accent)" opacity="0.3" />
        <rect x="70" y="52" width="48" height="5" rx="2.5" fill="var(--orange)" opacity="0.5" />
        <rect x="70" y="62" width="34" height="5" rx="2.5" fill="var(--orange)" opacity="0.3" />
      </svg>
      <span style={{ position: 'absolute', right: 26, top: 6 }}><Flag code="es" size={20} /></span>
      <span style={{ position: 'absolute', left: 30, bottom: 2 }}><Flag code="br" size={20} /></span>
      <span style={{ position: 'absolute', right: 4, bottom: 30 }}><Flag code="fr" size={16} /></span>
    </span>
  );
}

/** iOS-style colored tile with a white icon, used before section titles. */
export function SectionIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <span className="section-icon" style={{ background: color }} aria-hidden="true">
      <Icon name={icon} size={16} stroke={2} />
    </span>
  );
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="stack gap-8" style={{ padding: '40px 24px', textAlign: 'center', alignItems: 'center' }}>
      <EmptyArt />
      <p className="h3">{title}</p>
      {body && <p className="small" style={{ maxWidth: 300 }}>{body}</p>}
      {action}
    </div>
  );
}
