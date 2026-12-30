import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, Copy, Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import './style.css';
import { buildStructuredData, getRouteMeta } from './routes';
import {
  ALLOWED_SUBJECTS,
  FIELD_LIMITS,
  formatEnquiryText,
  validateEnquiry,
  type EnquiryErrors,
  type EnquiryField,
} from './enquiryValidation';
import {
  DEFAULT_SELECTED_SEAT_ID,
  HANDOFF_OPTIONS,
  SAMPLE_MENU_ITEMS,
  SEAT_ROW_F,
  computeSampleItemCount,
  computeSampleTotal,
  type HandoffId,
} from './seatCueData';
import catLogoPng from '../assets/we4ve-cat-logo.png';
import catLogoWebp from '../assets/we4ve-cat-logo.webp';
import vintageComputerPng from '../assets/we4ve-vintage-computer.png';
import vintageComputerWebp from '../assets/we4ve-vintage-computer.webp';
import pixelCatSpritePng from '../assets/we4ve-pixel-cat-sprite.png';
import pixelCatSpriteWebp from '../assets/we4ve-pixel-cat-sprite.webp';
import seatCueSnacksPng from '../assets/seatcue-cinema-snacks.png';
import seatCueSnacksWebp from '../assets/seatcue-cinema-snacks.webp';

// Event channel so repeated clicks on the active `/contact#enquiry` link still scroll and focus
const ENQUIRY_JUMP_EVENT = 'we4ve:jump-enquiry';

function triggerEnquiryJump() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ENQUIRY_JUMP_EVENT));
  }
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function RouteMetaManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    const meta = getRouteMeta(pathname);
    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'WE4VE');
    upsertMeta('meta[property="og:type"]', 'property', 'og:type', meta.ogType ?? 'website');
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', meta.canonical);
    if (meta.ogImage) {
      upsertMeta('meta[property="og:image"]', 'property', 'og:image', meta.ogImage);
      upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', meta.ogImage);
    }
    upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', meta.canonical);

    const robotsEl = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (meta.robots) {
      upsertMeta('meta[name="robots"]', 'name', 'robots', meta.robots);
    } else if (robotsEl) {
      robotsEl.remove();
    }

    document.head
      .querySelectorAll('script[type="application/ld+json"]')
      .forEach((el) => el.remove());
    for (const schema of buildStructuredData(meta)) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    }
  }, [pathname]);
  return null;
}

function CatMark() {
  return (
    <picture>
      <source srcSet={catLogoWebp} type="image/webp" />
      <img className="cat-mark" src={catLogoPng} alt="" aria-hidden="true" width={256} height={220} decoding="async" />
    </picture>
  );
}

function Mark({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className={`brand ${light ? 'light' : ''}`} aria-label="WE4VE home">
      <CatMark />
      <span>
        WE<span className="brand-four">4</span>VE
      </span>
    </Link>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const loc = useLocation();
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 700px)');
    const sync = () => {
      setIsMobile(mq.matches);
      if (!mq.matches) setOpen(false);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [loc.pathname, loc.hash]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const navHiddenOnMobile = isMobile && !open;

  return (
    <header className="site-header">
      <Mark />
      <button
        ref={toggleRef}
        type="button"
        className="menu-toggle"
        aria-label={open ? 'Close navigation' : 'Open navigation'}
        aria-expanded={open}
        aria-controls="primary-nav"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <nav
        id="primary-nav"
        className={open ? 'nav open' : 'nav'}
        aria-label="Primary"
        aria-hidden={navHiddenOnMobile || undefined}
      >
        {loc.pathname !== '/products/seatcue' && (
          <NavLink to="/" end tabIndex={navHiddenOnMobile ? -1 : undefined} onClick={() => setOpen(false)}>
            Home
          </NavLink>
        )}
        <NavLink to="/products" tabIndex={navHiddenOnMobile ? -1 : undefined} onClick={() => setOpen(false)}>
          Products
        </NavLink>
        <NavLink to="/about" tabIndex={navHiddenOnMobile ? -1 : undefined} onClick={() => setOpen(false)}>
          About
        </NavLink>
        <NavLink to="/contact" tabIndex={navHiddenOnMobile ? -1 : undefined} onClick={() => setOpen(false)}>
          Contact
        </NavLink>
        {loc.pathname === '/products/seatcue' && (
          <Link
            className="sc-nav-cta"
            to="/contact#enquiry"
            tabIndex={navHiddenOnMobile ? -1 : undefined}
            onClick={() => {
              setOpen(false);
              if (loc.pathname === '/contact') triggerEnquiryJump();
            }}
          >
            Let’s talk <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        )}
      </nav>
    </header>
  );
}

function EnquiryLink({
  className,
  children,
}: {
  className: string;
  children: React.ReactNode;
}) {
  const loc = useLocation();
  const navigate = useNavigate();
  return (
    <Link
      to="/contact#enquiry"
      className={className}
      onClick={(e) => {
        if (loc.pathname === '/contact') {
          e.preventDefault();
          if (loc.hash !== '#enquiry') {
            navigate('/contact#enquiry', { replace: false });
          }
          triggerEnquiryJump();
        }
      }}
    >
      {children}
    </Link>
  );
}

function Footer({ story = false }: { story?: boolean }) {
  const year = new Date().getFullYear();
  return (
    <footer className={`footer${story ? ' story-footer' : ''}`}>
      <div className="footer-top">
        <div>
          <span className="eyebrow">HAVE A GOOD ONE IN MIND?</span>
          <h2>Let’s make it real.</h2>
          <p>Creating thoughtful digital experiences through creativity and technology.</p>
        </div>
        <EnquiryLink className="button button-cream">
          Start a conversation <ArrowUpRight size={17} aria-hidden="true" />
        </EnquiryLink>
      </div>
      <div className="footer-bottom">
        <Mark light />
        <span>
          © {year} WE4VE. All rights reserved. <i aria-hidden="true">·</i> Kochi, India
        </span>
        <div className="footer-links">
          <Link to="/">Home</Link>
          <Link to="/products">Products</Link>
          <Link to="/products/seatcue">SeatCue</Link>
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <button
            className="back-top"
            type="button"
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: prefersReducedMotion() ? 'auto' : 'smooth',
              })
            }
          >
            Back to top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <div className="section-label">
      <span className="spark" aria-hidden="true">
        ✳
      </span>
      {children}
    </div>
  );
}

function ScrollSection({
  className,
  children,
  id,
}: {
  className: string;
  children: React.ReactNode;
  id?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      id={id}
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.14 }}
      transition={{ duration: 0.62, ease: [0.22, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.section>
  );
}

type KineticPart = { text: string; accent?: boolean };
function KineticTitle({
  lines,
  as = 'h2',
  className,
}: {
  lines: KineticPart[][];
  as?: 'h1' | 'h2';
  className?: string;
}) {
  const reduce = useReducedMotion();
  const label = lines.map((line) => line.map((part) => part.text).join(' ')).join(' ');
  const variants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.065, delayChildren: 0.04 } },
  };
  const word = {
    hidden: { opacity: 0, y: reduce ? 0 : '0.55em', rotate: reduce ? 0 : 2 },
    visible: {
      opacity: 1,
      y: 0,
      rotate: 0,
      transition: { duration: 0.5, ease: [0.22, 0.7, 0.2, 1] as const },
    },
  };
  const content = (
    <motion.span
      variants={variants}
      initial={reduce ? 'visible' : 'hidden'}
      whileInView="visible"
      viewport={{ once: false, amount: 0.5 }}
      aria-hidden="true"
    >
      {lines.map((line, i) => (
        <span className="kinetic-line" key={i}>
          {line.map((part, j) =>
            part.text
              .trim()
              .split(/\s+/)
              .map((token, k) => (
                <motion.span
                  variants={word}
                  className={`kinetic-word${part.accent ? ' is-accent' : ''}`}
                  key={`${j}-${k}`}
                >
                  {token}
                </motion.span>
              )),
          )}
        </span>
      ))}
    </motion.span>
  );
  return as === 'h1' ? (
    <motion.h1 className={className} aria-label={label}>
      {content}
    </motion.h1>
  ) : (
    <motion.h2 className={className} aria-label={label}>
      {content}
    </motion.h2>
  );
}

function Computer() {
  type CatState = 'booting' | 'sleeping' | 'curious' | 'stretching' | 'playing' | 'startled' | 'interacting' | 'returningToSleep';
  const [state, setState] = useState<CatState>('sleeping');
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(false);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const scene = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: scene, offset: ['start end', 'end start'] });
  const parallax = useTransform(scrollYProgress, [0, 1], [12, -14]);

  useEffect(() => {
    if (reduced) return;
    setState('booting');
    const id = window.setTimeout(() => setState('sleeping'), 700);
    return () => window.clearTimeout(id);
  }, [reduced]);

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);

  useEffect(() => {
    if (state !== 'sleeping' || active || prefersReducedMotion()) return;
    const id = window.setTimeout(() => setState('interacting'), 6500 + Math.random() * 6500);
    return () => window.clearTimeout(id);
  }, [state, active]);

  useEffect(() => {
    if (state !== 'interacting' || active) return;
    const id = window.setTimeout(() => setState('sleeping'), 420);
    return () => window.clearTimeout(id);
  }, [state, active]);

  function reactTo(source: 'mouse' | 'cat' | 'double') {
    if (busy.current) return;
    busy.current = true;
    setActive(true);
    setState(source === 'mouse' ? 'stretching' : source === 'cat' ? 'playing' : 'startled');
    const hello =
      source === 'mouse'
        ? 'Hello there! Welcome to WE4VE.'
        : source === 'cat'
          ? 'You found me.'
          : 'Easy there!';
    timers.current = [
      window.setTimeout(() => {
        setMessage(hello);
        if (source === 'mouse') setState('interacting');
      }, 420),
      window.setTimeout(() => setState('returningToSleep'), 1250),
      window.setTimeout(() => {
        setMessage('');
        setState('sleeping');
        setActive(false);
        busy.current = false;
      }, 2050),
    ];
  }

  function notice() {
    if (!busy.current) setState('curious');
  }
  function settle() {
    if (!busy.current) setState('sleeping');
  }
  function tilt(e: React.PointerEvent<HTMLDivElement>) {
    if (window.matchMedia('(pointer:coarse)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty('--tilt-x', `${-ny * 2.2}deg`);
    e.currentTarget.style.setProperty('--tilt-y', `${nx * 2.8}deg`);
  }
  function resetTilt(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.setProperty('--tilt-x', '0deg');
    e.currentTarget.style.setProperty('--tilt-y', '0deg');
  }

  return (
    <div
      ref={scene}
      className={`computer-wrap computer-${state}`}
      data-cat-state={state}
      onPointerMove={tilt}
      onPointerLeave={resetTilt}
    >
      <motion.div className="computer-parallax" style={{ y: reduced ? 0 : parallax }}>
        <div className="computer-float">
          <div className="computer-object">
            <picture>
              <source srcSet={vintageComputerWebp} type="image/webp" />
              <img
                className="computer-art"
                src={vintageComputerPng}
                alt="Vintage beige Macintosh computer with a connected keyboard and mouse"
                width={1536}
                height={1024}
                decoding="async"
                fetchPriority="high"
                onDoubleClick={() => reactTo('double')}
              />
            </picture>
            <div className="crt-surface" aria-label="WE4VE sleeping cat on the computer screen">
              <button
                className="mascot-button"
                type="button"
                aria-label="Play with the sleeping cat"
                disabled={active}
                onClick={() => reactTo('cat')}
                onMouseEnter={notice}
                onMouseLeave={settle}
                onFocus={notice}
                onBlur={settle}
              >
                <picture>
                  <source srcSet={pixelCatSpriteWebp} type="image/webp" />
                  <img
                    className="mascot-sprite"
                    src={pixelCatSpritePng}
                    alt=""
                    aria-hidden="true"
                    width={410}
                    height={328}
                    decoding="async"
                    draggable="false"
                  />
                </picture>
              </button>
              {state === 'booting' && (
                <button className="startup-skip" type="button" onClick={() => setState('sleeping')}>
                  SKIP STARTUP ↗
                </button>
              )}
              {message && (
                <div className="crt-message" role="status" aria-live="polite">
                  {message}
                </div>
              )}
            </div>
            <button
              className="mouse-hotspot"
              type="button"
              aria-label="Click the vintage mouse to wake the cat"
              disabled={active}
              onClick={() => reactTo('mouse')}
            />
          </div>
        </div>
      </motion.div>
      <span className="computer-caption">
        A LITTLE MORE ROOM FOR GOOD IDEAS <i aria-hidden="true">✳</i>
      </span>
    </div>
  );
}

/** Shared interactive SeatCue sample ordering phone used on both /products and /products/seatcue. */
function SeatCueSamplePhone({
  variant = 'classic',
}: {
  variant?: 'classic' | 'iphone';
}) {
  const [quantities, setQuantities] = useState<Record<string, number>>({ popcorn: 1, fries: 0, drink: 0 });
  const [category, setCategory] = useState<'All' | 'Snacks' | 'Drinks'>('All');
  const [handoff, setHandoff] = useState<HandoffId>('delivery');
  const [submitted, setSubmitted] = useState(false);

  const visibleItems = SAMPLE_MENU_ITEMS.filter((item) => category === 'All' || item.category === category);
  const total = computeSampleTotal(quantities);
  const itemCount = computeSampleItemCount(quantities);
  const selectedHandoff = HANDOFF_OPTIONS.find((h) => h.id === handoff) ?? HANDOFF_OPTIONS[0];
  const selectedItems = SAMPLE_MENU_ITEMS.filter((i) => (quantities[i.id] ?? 0) > 0);

  const adjust = (id: string, delta: number) => {
    setSubmitted(false);
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(9, (prev[id] ?? 0) + delta)),
    }));
  };

  const innerContent = (
    <>
      <div className="sc-show-header">
        <b>
          seatcue<span>·</span>
        </b>
        <small>SEAT {DEFAULT_SELECTED_SEAT_ID}</small>
      </div>
      <div className="sc-show-meta">
        SCREEN 02 <i aria-hidden="true" /> 6:30 PM
      </div>
      <p className="sc-phone-title">Movie snacks</p>
      <p className="sc-sample-badge">Sample preview · no real order or payment</p>

      {submitted ? (
        <div className="order-summary" role="status" aria-live="polite">
          <span>SAMPLE ORDER SUMMARY</span>
          <ul className="sample-summary-list">
            {selectedItems.map((item) => (
              <li key={item.id}>
                <span>
                  {quantities[item.id]} × {item.name}
                </span>
                <b>₹{item.price * quantities[item.id]}</b>
              </li>
            ))}
          </ul>
          <div className="sample-summary-row">
            <span>Handoff</span>
            <b>{selectedHandoff.label}</b>
          </div>
          <div className="sample-summary-row sample-summary-total">
            <span>Sample total</span>
            <b>₹{total}</b>
          </div>
          <small>Illustrative preview only. No order sent.</small>
          <button
            type="button"
            className="mock-order"
            onClick={() => setSubmitted(false)}
          >
            Edit sample order <ArrowLeft size={14} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          <div className="sc-show-tabs" role="group" aria-label="Filter sample menu">
            {(['All', 'Snacks', 'Drinks'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                className={category === tab ? 'is-tab-active' : undefined}
                aria-pressed={category === tab}
                onClick={() => setCategory(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="sample-menu">
            {visibleItems.map((item) => {
              const qty = quantities[item.id] ?? 0;
              return (
                <div className={`sc-show-item${qty > 0 ? ' is-selected' : ''}`} key={item.id}>
                  <span className="sc-show-food" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <span className="sc-show-item-copy">
                    <b>{item.name}</b>
                    <small>{item.subtitle}</small>
                  </span>
                  <div className="sc-qty-control" role="group" aria-label={`${item.name} quantity`}>
                    {qty > 0 ? (
                      <>
                        <button
                          type="button"
                          aria-label={`Remove one ${item.name}`}
                          onClick={() => adjust(item.id, -1)}
                        >
                          −
                        </button>
                        <span aria-live="polite">{qty}</span>
                        <button
                          type="button"
                          aria-label={`Add one more ${item.name}`}
                          onClick={() => adjust(item.id, 1)}
                        >
                          +
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="sc-qty-add"
                        aria-label={`Add ${item.name}`}
                        onClick={() => adjust(item.id, 1)}
                      >
                        +
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="order-choice" role="group" aria-label="Choose how you would like your sample order">
            <b>How would you like it?</b>
            {HANDOFF_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={handoff === opt.id ? 'choice-active' : undefined}
                aria-pressed={handoff === opt.id}
                onClick={() => setHandoff(opt.id)}
              >
                <span className="choice-dot" aria-hidden="true" />
                <span>
                  {opt.label}
                  <small>{opt.hint}</small>
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="mock-order sc-show-cart"
            disabled={itemCount === 0}
            onClick={() => setSubmitted(true)}
          >
            <span>{itemCount === 0 ? 'Add an item above' : `Review sample (${itemCount})`}</span>
            <span>
              ₹{total} <ArrowRight size={13} aria-hidden="true" />
            </span>
          </button>
        </>
      )}
    </>
  );

  if (variant === 'iphone') {
    return (
      <div className="sc-show-phone sc-interactive-phone">
        <span className="sc-phone-button sc-phone-mute" aria-hidden="true" />
        <span className="sc-phone-button sc-phone-volume-up" aria-hidden="true" />
        <span className="sc-phone-button sc-phone-volume-down" aria-hidden="true" />
        <span className="sc-phone-button sc-phone-power" aria-hidden="true" />
        <div className="sc-phone-glass">
          <div className="sc-show-speaker" aria-hidden="true">
            <i />
          </div>
          {innerContent}
          <div className="sc-show-home" aria-hidden="true" />
        </div>
      </div>
    );
  }

  return (
    <div className="seatcue-visual large" data-testid="seatcue-products-demo">
      <div className="movie-top">
        <span>seatcue</span>
        <span>SCREEN 02 · 6:30 PM</span>
      </div>
      <div className="seatcue-phone sc-interactive-phone">{innerContent}</div>
      <div className="screen-caption">
        <span className="live-dot" aria-hidden="true" />
        {submitted ? 'Sample summary updated.' : 'Sample demo only · no real payment.'}
      </div>
    </div>
  );
}

/** Decorative cinema hero illustration used on Home (no misleading interactive controls). */
function SeatCueHeroVisual({ interactive = false }: { interactive?: boolean }) {
  const reduce = useReducedMotion();
  const snacksImg = (
    <picture>
      <source srcSet={seatCueSnacksWebp} type="image/webp" />
      <img
        className="sc-cinema-snacks"
        src={seatCueSnacksPng}
        alt="Fresh popcorn and a cold drink for the movie"
        width={1312}
        height={1199}
        decoding="async"
        loading={interactive ? 'eager' : 'lazy'}
        fetchPriority={interactive ? 'high' : 'auto'}
      />
    </picture>
  );

  if (interactive) {
    return (
      <motion.div
        className="sc-cinema-stage"
        data-testid="seatcue-detail-demo"
        initial={reduce ? false : { opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.18, ease: [0.22, 0.7, 0.2, 1] }}
      >
        <div className="sc-cinema-glow" aria-hidden="true" />
        <div className="sc-velvet-fold fold-one" aria-hidden="true" />
        <div className="sc-velvet-fold fold-two" aria-hidden="true" />
        {snacksImg}
        <div className="sc-pop-burst" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="sc-drink-glints" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <motion.div
          animate={reduce ? undefined : { y: [0, -5, 0] }}
          transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <SeatCueSamplePhone variant="iphone" />
        </motion.div>
        <span className="sc-stage-caption">A GOOD FILM. SOMETHING GOOD TO GO WITH IT.</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="sc-cinema-stage"
      initial={reduce ? false : { opacity: 0, y: 30, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: false, amount: 0.2 }}
      transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 0.7, 0.2, 1] }}
      aria-label="Decorative preview of the SeatCue snack ordering interface beside popcorn and a cold drink"
    >
      <div className="sc-cinema-glow" aria-hidden="true" />
      <div className="sc-velvet-fold fold-one" aria-hidden="true" />
      <div className="sc-velvet-fold fold-two" aria-hidden="true" />
      {snacksImg}
      <div className="sc-pop-burst" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="sc-drink-glints" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <motion.div
        className="sc-show-phone"
        aria-hidden="true"
        animate={reduce ? undefined : { y: [0, -5, 0] }}
        transition={{ duration: 5.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <span className="sc-phone-button sc-phone-mute" />
        <span className="sc-phone-button sc-phone-volume-up" />
        <span className="sc-phone-button sc-phone-volume-down" />
        <span className="sc-phone-button sc-phone-power" />
        <div className="sc-phone-glass">
          <div className="sc-show-speaker">
            <i />
          </div>
          <div className="sc-show-header">
            <b>
              seatcue<span>·</span>
            </b>
            <small>SEAT {DEFAULT_SELECTED_SEAT_ID}</small>
          </div>
          <div className="sc-show-meta">
            SCREEN 02 <i /> 6:30 PM
          </div>
          <p className="sc-phone-title">Movie snacks</p>
          <div className="sc-show-tabs">
            <b>All</b>
            <span>Snacks</span>
            <span>Drinks</span>
          </div>
          <div className="sc-show-item">
            <span className="sc-show-food">🍿</span>
            <span>
              <b>Butter popcorn</b>
              <small>Regular · ₹150</small>
            </span>
            <strong>1</strong>
          </div>
          <div className="sc-show-item">
            <span className="sc-show-food">🍟</span>
            <span>
              <b>Masala fries</b>
              <small>Medium · ₹120</small>
            </span>
            <strong>+</strong>
          </div>
          <div className="sc-show-item">
            <span className="sc-show-food">🥤</span>
            <span>
              <b>Cold drink</b>
              <small>300 ml · ₹80</small>
            </span>
            <strong>+</strong>
          </div>
          <div className="sc-show-cart">
            <b>Preview only</b>
            <span>₹150</span>
          </div>
          <div className="sc-show-home" />
        </div>
      </motion.div>
      <span className="sc-stage-caption">DECORATIVE PREVIEW · TRY THE INTERACTIVE DEMO ON SEATCUE.</span>
    </motion.div>
  );
}

function Home() {
  const reduce = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const process = [
    ['Imagine', 'We explore possibilities and turn ideas into meaningful concepts.'],
    ['Create', 'We combine design, technology and creativity to build thoughtful digital products.'],
    ['Connect', 'We create experiences that bring people closer to the things they love.'],
  ];
  return (
    <>
      <main className="story-home">
        <ScrollSection id="chapter-01" className="hero chapter chapter-one">
          <div className="hero-copy">
            <h1 aria-label="Good ideas deserve to be built.">
              <motion.span className="kinetic-word" aria-hidden="true" initial={reduce ? false : { opacity: 0, y: '0.55em' }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.56, delay: 0.05, ease: [0.22, 0.7, 0.2, 1] }}>Good</motion.span>{' '}
              <motion.span className="kinetic-word" aria-hidden="true" initial={reduce ? false : { opacity: 0, y: '0.55em' }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.56, delay: 0.14, ease: [0.22, 0.7, 0.2, 1] }}>ideas</motion.span>
              <br />
              <motion.span className="kinetic-word" aria-hidden="true" initial={reduce ? false : { opacity: 0, y: '0.55em' }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.56, delay: 0.23, ease: [0.22, 0.7, 0.2, 1] }}>deserve</motion.span>{' '}
              <motion.span className="kinetic-word" aria-hidden="true" initial={reduce ? false : { opacity: 0, y: '0.55em' }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.56, delay: 0.32, ease: [0.22, 0.7, 0.2, 1] }}>to</motion.span>
              <br />
              <motion.em className="kinetic-word" aria-hidden="true" initial={reduce ? false : { opacity: 0, y: '0.55em' }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.56, delay: 0.41, ease: [0.22, 0.7, 0.2, 1] }}>be built.</motion.em>
            </h1>
            <p>
              WE4VE is a software product company from Kochi, India. We design, develop and bring useful digital products to life.
            </p>
            <div className="hero-actions">
              <Link className="button button-dark" to="/products">
                Explore our products <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link className="text-link" to="/about">
                Get to know us <ArrowDown size={15} aria-hidden="true" />
              </Link>
            </div>
            <span className="hero-note">Curious by nature. Useful by design.</span>
          </div>
          <Computer />
        </ScrollSection>

        <ScrollSection id="chapter-02" className="approach-story chapter chapter-two section-pad">
          <div className="story-process-head">
            <KineticTitle
              lines={[
                [{ text: 'More than technology.' }],
                [{ text: 'A way to connect.', accent: true }],
              ]}
            />
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false, amount: 0.3 }}
              transition={{ duration: 0.62, delay: 0.16, ease: [0.22, 0.7, 0.2, 1] }}
            >
              At WE4VE, we believe technology should create meaningful experiences. We bring creativity and thoughtful engineering together to build digital products that make everyday interactions better.
            </motion.p>
            <Link className="arrow-link" to="/about">
              A little more about us <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <div
            className="story-steps"
            style={{ '--step-progress': `${(activeStep + 1) / process.length}` } as React.CSSProperties}
          >
            <span className="steps-caption">OUR APPROACH / 03</span>
            {process.map(([title, description], i) => (
              <motion.article
                className={`story-step${i === activeStep ? ' is-current' : ''}${i < activeStep ? ' is-complete' : ''}`}
                key={title}
                onViewportEnter={() => setActiveStep(i)}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.1 }}
                transition={{ duration: 0.4, delay: i * 0.055 }}
                aria-current={i === activeStep ? 'step' : undefined}
              >
                <span className="step-number">0{i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <span className="step-state" aria-hidden="true">
                  {i < activeStep ? <Check size={16} /> : <ArrowUpRight size={16} />}
                </span>
              </motion.article>
            ))}
          </div>
        </ScrollSection>

        <ScrollSection id="chapter-03" className="featured chapter chapter-three">
          <div className="featured-copy">
            <div className="featured-title-row">
              <KineticTitle
                lines={[
                  [{ text: 'Meet' }],
                  [{ text: 'SeatCue.', accent: true }],
                ]}
              />
            </div>
            <p>Your movie. Your seat. Your order.</p>
            <Link className="button button-dark" to="/products/seatcue">
              Explore SeatCue <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
          <SeatCueHeroVisual interactive={false} />
        </ScrollSection>

        <ScrollSection id="chapter-04" className="vision chapter chapter-four">
          <span className="vision-mark">
            <CatMark />
          </span>
          <KineticTitle
            lines={[
              [{ text: 'This is only' }],
              [{ text: 'the' }, { text: 'beginning.', accent: true }],
            ]}
          />
          <p className="chapter-four-copy">
            SeatCue is our first product. We intend to keep finding everyday problems worth solving and bring more useful software into the world.
          </p>
          <span className="vision-end">
            We believe great software should make everyday experiences better. <i aria-hidden="true">✳</i>
          </span>
        </ScrollSection>

        <ScrollSection id="chapter-05" className="home-contact chapter chapter-five">
          <KineticTitle
            lines={[
              [{ text: 'Have an idea' }],
              [{ text: 'worth building?', accent: true }],
            ]}
          />
          <p>
            Have a business enquiry, a product idea or want to know more about SeatCue? We’d love to hear from you.
          </p>
          <EnquiryLink className="button button-dark">
            Let’s talk <ArrowUpRight size={17} aria-hidden="true" />
          </EnquiryLink>
        </ScrollSection>
      </main>
      <Footer story />
    </>
  );
}

function Products() {
  return (
    <>
      <main>
        <ScrollSection className="page-intro">
          <SectionLabel>MADE AT WE4VE</SectionLabel>
          <KineticTitle
            as="h1"
            lines={[
              [{ text: 'Products with' }],
              [{ text: 'a point of view.', accent: true }],
            ]}
          />
          <p>We make software that helps people get more out of the moments that matter.</p>
        </ScrollSection>
        <ScrollSection className="product-listing">
          <div className="listing-meta">
            <span>IN THE WORKS</span>
            <span>01 PRODUCT</span>
          </div>
          <div className="product-feature">
            <div className="product-feature-copy">
              <span className="eyebrow">01 / CINEMA EXPERIENCE</span>
              <KineticTitle lines={[[{ text: 'SeatCue.', accent: true }]]} />
              <p>
                Your movie. Your seat. Your order. A seat-side food ordering experience for cinemas. Guests scan their seat, browse the menu and choose how they’d like their order.
              </p>
              <Link to="/products/seatcue" className="button button-dark">
                View product <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </div>
            <SeatCueSamplePhone variant="classic" />
            <span className="orbit-note" aria-hidden="true">
              GOOD FILM.
              <br />
              GOOD SNACKS.
              <br />
              NO RUSH.
            </span>
          </div>
          <div className="listing-foot">
            <span>One useful idea at a time.</span>
            <EnquiryLink className="text-link">
              Have a product idea? <ArrowUpRight size={16} aria-hidden="true" />
            </EnquiryLink>
          </div>
        </ScrollSection>
      </main>
      <Footer />
    </>
  );
}

function SeatCue() {
  const reduce = useReducedMotion();
  const [selectedSeatId, setSelectedSeatId] = useState(DEFAULT_SELECTED_SEAT_ID);

  return (
    <>
      <main className="seatcue-page">
        <ScrollSection id="seatcue-top" className="sc-cinema-hero">
          <div className="sc-cinema-copy">
            <div className="sc-cinema-label">
              <span aria-hidden="true">✳</span> SEATCUE <i>/</i> CINEMA ORDERING
            </div>
            <KineticTitle
              as="h1"
              className="sc-cinema-title"
              lines={[
                [{ text: 'Stay for' }],
                [{ text: 'every' }, { text: 'scene.', accent: true }],
              ]}
            />
            <p>
              Order snacks from your seat at any point in the film. Choose seat delivery or express pickup.
            </p>
            <div className="sc-cinema-actions">
              <a className="button sc-gold-button" href="#how-it-works">
                How it works <ArrowRight size={17} aria-hidden="true" />
              </a>
              <a className="sc-how-link" href="#seatcue-features">
                What it includes <ArrowDown size={15} aria-hidden="true" />
              </a>
            </div>
            <span className="sc-cinema-disclaimer">Sample orders only. No real payments.</span>
          </div>
          <SeatCueHeroVisual interactive />
        </ScrollSection>

        <ScrollSection className="problem section-pad">
          <SectionLabel>THE CINEMA MOMENT</SectionLabel>
          <div className="problem-grid">
            <KineticTitle
              lines={[
                [{ text: 'Why leave' }],
                [{ text: 'the' }, { text: 'screen?', accent: true }],
              ]}
            />
            <p>
              When the movie is on, a trip to the counter can mean missing a scene. SeatCue gives guests a simple way to browse food from their seat and choose an available way to receive it.
            </p>
          </div>
          <div className="cinema-strip" aria-label={`Cinema row F seating illustration, seat ${selectedSeatId} selected`}>
            <span aria-hidden="true">⟵ AISLE</span>
            <div className="seat-row" role="group" aria-label="Row F seats F8 through F16">
              {SEAT_ROW_F.map((seat) => {
                const isSelected = seat.id === selectedSeatId;
                return (
                  <button
                    key={seat.id}
                    type="button"
                    className={`seat-pill${isSelected ? ' seat-active' : ''}`}
                    aria-pressed={isSelected}
                    aria-label={isSelected ? `Seat ${seat.id}, selected` : `Seat ${seat.id}`}
                    onClick={() => setSelectedSeatId(seat.id)}
                  >
                    <span>{seat.id}</span>
                    {isSelected && (
                      <span className="seat-marker" aria-hidden="true">
                        ●
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <span>SEAT {selectedSeatId} ↗</span>
          </div>
        </ScrollSection>

        <ScrollSection id="how-it-works" className="sc-features section-pad">
          <SectionLabel>HOW IT WORKS</SectionLabel>
          <KineticTitle
            lines={[
              [{ text: 'Your seat becomes' }],
              [{ text: 'your' }, { text: 'ordering point.', accent: true }],
            ]}
          />
          <div className="sc-flow-list">
            {[
              ['01', 'Scan', 'Scan the QR code at your seat.'],
              ['02', 'Choose', 'Browse the food and drinks menu.'],
              ['03', 'Order', 'Add items and choose delivery or pickup.'],
              ['04', 'Enjoy', 'Get back to the film and follow sample order updates.'],
            ].map(([n, t, d], i) => (
              <motion.article
                key={n}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.25 }}
                transition={{ duration: 0.42, delay: i * 0.08 }}
              >
                <span>{n}</span>
                <div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
                <ArrowRight size={18} aria-hidden="true" />
              </motion.article>
            ))}
          </div>
        </ScrollSection>

        <ScrollSection id="seatcue-features" className="sc-benefits section-pad">
          <SectionLabel>LESS INTERRUPTION</SectionLabel>
          <div className="sc-benefits-head">
            <KineticTitle
              lines={[
                [{ text: 'Less interruption.' }],
                [{ text: 'More' }, { text: 'movie.', accent: true }],
              ]}
            />
            <p>Keep the film at the centre of the experience while making snacks easier to order.</p>
          </div>
          <div className="sc-benefit-list">
            {[
              ['01', 'Stay in your seat', 'Browse the menu without leaving the auditorium.'],
              ['02', 'Choose your handoff', 'Select seat-side delivery or express counter pickup when available.'],
              ['03', 'Follow the order', 'See clear sample updates from received to ready.'],
            ].map(([n, t, d], i) => (
              <motion.article
                key={n}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.2 }}
                transition={{ duration: 0.38, delay: i * 0.07 }}
              >
                <span>{n}</span>
                <div>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              </motion.article>
            ))}
          </div>
        </ScrollSection>

        <ScrollSection className="sc-cta">
          <span className="eyebrow">FOR CINEMAS CURIOUS ABOUT SEATCUE</span>
          <KineticTitle
            lines={[
              [{ text: 'Make every seat' }],
              [{ text: 'a better' }, { text: 'experience.', accent: true }],
            ]}
          />
          <p>We’d love to talk about a simpler cinema food experience with you.</p>
          <EnquiryLink className="button button-cream">
            Get in touch <ArrowUpRight size={17} aria-hidden="true" />
          </EnquiryLink>
        </ScrollSection>
      </main>
      <Footer story />
    </>
  );
}

function About() {
  const reduce = useReducedMotion();
  return (
    <>
      <main>
        <ScrollSection className="about-hero">
          <div className="about-kicker">
            <SectionLabel>A LITTLE ABOUT US</SectionLabel>
          </div>
          <KineticTitle
            as="h1"
            lines={[
              [{ text: 'We believe in' }],
              [{ text: 'weaving ideas', accent: true }],
              [{ text: 'into experiences.' }],
            ]}
          />
          <div className="about-bottom">
            <p>
              WE4VE is a creative technology company combining design thinking, creativity and technology to develop meaningful digital products. We turn real problems into useful products, one considered idea at a time.
            </p>
            <div className="about-mascot">
              <CatMark />
              <span>
                TAKING A MOMENT
                <br />
                TO THINK IT OVER.
              </span>
            </div>
          </div>
        </ScrollSection>

        <ScrollSection className="beliefs section-pad">
          <div className="beliefs-heading">
            <SectionLabel>WHAT WE BELIEVE</SectionLabel>
            <h2 className="sr-only">Core principles</h2>
          </div>
          <div className="belief-list">
            {[
              ['01', 'Start with people.', 'A good product begins with listening to the people who live with the problem.'],
              ['02', 'Make the useful thing simple.', 'Thoughtful software gets out of the way and makes a moment feel easier.'],
              ['03', 'Build what we believe in.', 'We want to make and bring our own products into the world, not just talk about ideas.'],
            ].map(([n, t, d], i) => (
              <motion.article
                key={n}
                initial={reduce ? false : { opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false, amount: 0.22 }}
                transition={{ duration: 0.4, delay: i * 0.09 }}
              >
                <span>{n}</span>
                <h3>{t}</h3>
                <p>{d}</p>
              </motion.article>
            ))}
          </div>
        </ScrollSection>

        <ScrollSection className="about-vision">
          <span className="eyebrow">OUR VISION</span>
          <KineticTitle
            lines={[
              [{ text: 'We want people to spend less time managing software and' }],
              [{ text: 'more time enjoying the experiences it creates.', accent: true }],
            ]}
          />
          <span className="vision-sign">— The WE4VE idea</span>
        </ScrollSection>

        <ScrollSection className="about-end section-pad">
          <span className="eyebrow">A SMALL STUDIO WITH ROOM TO GROW</span>
          <KineticTitle
            lines={[
              [{ text: 'One product at a time.' }],
              [{ text: 'Always learning.', accent: true }],
            ]}
          />
          <p>SeatCue is where we’re starting. We’ll keep looking for everyday experiences that software can make a little better.</p>
          <Link className="arrow-link" to="/products">
            See what we’re making <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </ScrollSection>
      </main>
      <Footer />
    </>
  );
}

type SubmitState = 'idle' | 'submitting' | 'accepted' | 'unconfigured' | 'error';

function Contact() {
  const formId = useId();
  const nameRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  const [values, setValues] = useState({
    name: '',
    email: '',
    company: '',
    subject: '',
    message: '',
    website: '', // honeypot
  });
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'manual'>('idle');

  const scrollToEnquiryAndFocus = useCallback(() => {
    const el = document.getElementById('enquiry');
    if (el) {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    requestAnimationFrame(() => {
      nameRef.current?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    if (window.location.hash === '#enquiry') {
      scrollToEnquiryAndFocus();
    }
    const onJump = () => scrollToEnquiryAndFocus();
    window.addEventListener(ENQUIRY_JUMP_EVENT, onJump);
    return () => window.removeEventListener(ENQUIRY_JUMP_EVENT, onJump);
  }, [scrollToEnquiryAndFocus]);

  const setField = (field: keyof typeof values, val: string) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (field !== 'website' && errors[field as EnquiryField]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field as EnquiryField];
        return next;
      });
    }
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    const check = validateEnquiry(values);
    if (!check.valid || !check.data) {
      setErrors(check.errors);
      setSubmitState('error');
      setStatusMessage('Please review the highlighted fields before sending.');
      const firstErr = (['name', 'email', 'company', 'subject', 'message'] as EnquiryField[]).find(
        (f) => check.errors[f],
      );
      if (firstErr) {
        document.getElementById(`${formId}-${firstErr}`)?.focus();
      }
      return;
    }

    submittingRef.current = true;
    setErrors({});
    setSubmitState('submitting');
    setStatusMessage('Sending your enquiry…');

    try {
      const res = await fetch('/api/enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...check.data,
          website: values.website,
        }),
      });

      const contentType = res.headers.get('content-type') ?? '';
      // A returned HTML page with HTTP 200 (SPA fallback) is NEVER a valid API success!
      if (!contentType.toLowerCase().includes('application/json')) {
        setSubmitState('unconfigured');
        setStatusMessage(
          'Direct enquiry submission is not available on this host yet. Your draft is preserved — copy it below or email support@we4ve.in.',
        );
        return;
      }

      const data = (await res.json()) as {
        ok?: boolean;
        accepted?: boolean;
        status?: string;
        message?: string;
        errors?: EnquiryErrors;
      };

      if (res.ok && data.accepted === true) {
        setSubmitState('accepted');
        setStatusMessage(
          data.message ||
            'Enquiry accepted by our mail provider. Inbox delivery is handled separately — please email support@we4ve.in if you need an urgent reply.',
        );
        setValues({ name: '', email: '', company: '', subject: '', message: '', website: '' });
      } else if (data.status === 'unconfigured' || res.status === 503) {
        setSubmitState('unconfigured');
        setStatusMessage(
          data.message ||
            'Direct email delivery is not configured yet. Your draft is preserved — copy it below or email support@we4ve.in directly.',
        );
      } else if (data.errors) {
        setErrors(data.errors);
        setSubmitState('error');
        setStatusMessage(data.message || 'Please review the highlighted fields and retry.');
      } else {
        setSubmitState('error');
        setStatusMessage(
          data.message ||
            'Could not send your enquiry right now. Your draft is preserved — please retry or email support@we4ve.in.',
        );
      }
    } catch {
      setSubmitState('error');
      setStatusMessage(
        'Network error while sending your enquiry. Your draft is preserved — please retry or email support@we4ve.in.',
      );
    } finally {
      submittingRef.current = false;
    }
  }

  const enquiryText = formatEnquiryText(values);
  const mailtoHref = `mailto:support@we4ve.in?subject=${encodeURIComponent(
    values.subject || 'WE4VE enquiry',
  )}&body=${encodeURIComponent(enquiryText)}`;

  async function copyEnquiry() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(enquiryText);
        setCopyStatus('copied');
        return;
      }
    } catch {
      // fall through to manual fallback
    }
    setCopyStatus('manual');
  }

  return (
    <>
      <main>
        <ScrollSection className="contact-hero">
          <SectionLabel>GOOD THINGS START SOMEWHERE</SectionLabel>
          <KineticTitle
            as="h1"
            lines={[
              [{ text: 'Have an idea?' }],
              [{ text: 'Let’s weave it', accent: true }],
              [{ text: 'together.' }],
            ]}
          />
          <p>
            Have a business enquiry, a product idea or want to know more about SeatCue? We’d love to hear from you.
          </p>
        </ScrollSection>

        <ScrollSection className="contact-layout">
          <div className="contact-aside">
            <h2 className="sr-only">Contact details</h2>
            <div className="contact-group">
              <span className="eyebrow">FIND US</span>
              <h3>
                Kochi, Kerala
                <br />
                India
              </h3>
            </div>
            <div className="contact-group">
              <span className="eyebrow">SAY HELLO</span>
              <a className="contact-direct-link" href="mailto:support@we4ve.in">
                support@we4ve.in <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <small>For product ideas, SeatCue questions and studio enquiries.</small>
            </div>
            <div className="contact-group">
              <span className="eyebrow">AROUND THE WEB</span>
              <div className="social-placeholder">
                <a className="contact-direct-link" href="https://www.instagram.com/we4ve.in/" target="_blank" rel="noreferrer">
                  Instagram <span>@we4ve.in</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>
            <div className="contact-group contact-next">
              <span className="eyebrow">WHAT HAPPENS NEXT</span>
              <ol className="contact-steps">
                <li>
                  <span>01</span>
                  <p>We read your brief carefully.</p>
                </li>
                <li>
                  <span>02</span>
                  <p>We follow up to clarify goals &amp; scope.</p>
                </li>
                <li>
                  <span>03</span>
                  <p>We propose a clear, practical next step.</p>
                </li>
              </ol>
            </div>
          </div>

          <section id="enquiry" className="enquiry-section" aria-labelledby="enquiry-heading">
            <form className="contact-form" onSubmit={submit} noValidate aria-busy={submitState === 'submitting'}>
              <div className="form-heading">
                <h2 id="enquiry-heading" className="eyebrow">
                  SEND AN ENQUIRY
                </h2>
                <span>We’ll take it from here ↘</span>
              </div>

              {/* Honeypot field hidden from users and assistive tech */}
              <div className="hp-field" aria-hidden="true">
                <label htmlFor={`${formId}-website`}>Website</label>
                <input
                  id={`${formId}-website`}
                  name="website"
                  type="text"
                  autoComplete="off"
                  tabIndex={-1}
                  value={values.website}
                  onChange={(e) => setField('website', e.target.value)}
                />
              </div>

              <div className="form-row">
                <label htmlFor={`${formId}-name`}>
                  Name
                  <input
                    ref={nameRef}
                    id={`${formId}-name`}
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    maxLength={FIELD_LIMITS.name.max}
                    placeholder="Your name"
                    value={values.name}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? `${formId}-err-name` : undefined}
                    onChange={(e) => setField('name', e.target.value)}
                  />
                  {errors.name && (
                    <span id={`${formId}-err-name`} className="field-error" role="alert">
                      {errors.name}
                    </span>
                  )}
                </label>

                <label htmlFor={`${formId}-email`}>
                  Email
                  <input
                    id={`${formId}-email`}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    maxLength={FIELD_LIMITS.email.max}
                    placeholder="you@company.com"
                    value={values.email}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? `${formId}-err-email` : undefined}
                    onChange={(e) => setField('email', e.target.value)}
                  />
                  {errors.email && (
                    <span id={`${formId}-err-email`} className="field-error" role="alert">
                      {errors.email}
                    </span>
                  )}
                </label>
              </div>

              <label htmlFor={`${formId}-company`}>
                <span>
                  Company <small className="optional-tag">(optional)</small>
                </span>
                <input
                  id={`${formId}-company`}
                  name="company"
                  type="text"
                  autoComplete="organization"
                  maxLength={FIELD_LIMITS.company.max}
                  placeholder="Where you work"
                  value={values.company}
                  aria-invalid={Boolean(errors.company)}
                  aria-describedby={errors.company ? `${formId}-err-company` : undefined}
                  onChange={(e) => setField('company', e.target.value)}
                />
                {errors.company && (
                  <span id={`${formId}-err-company`} className="field-error" role="alert">
                    {errors.company}
                  </span>
                )}
              </label>

              <label htmlFor={`${formId}-subject`}>
                Subject
                <select
                  id={`${formId}-subject`}
                  name="subject"
                  required
                  value={values.subject}
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby={errors.subject ? `${formId}-err-subject` : undefined}
                  onChange={(e) => setField('subject', e.target.value)}
                >
                  <option value="" disabled>
                    What’s this about?
                  </option>
                  {ALLOWED_SUBJECTS.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
                <ChevronDown className="select-chevron" size={16} aria-hidden="true" />
                {errors.subject && (
                  <span id={`${formId}-err-subject`} className="field-error" role="alert">
                    {errors.subject}
                  </span>
                )}
              </label>

              <label htmlFor={`${formId}-message`}>
                Message
                <textarea
                  id={`${formId}-message`}
                  name="message"
                  required
                  rows={4}
                  maxLength={FIELD_LIMITS.message.max}
                  placeholder="A few details to get us started…"
                  value={values.message}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? `${formId}-err-message` : undefined}
                  onChange={(e) => setField('message', e.target.value)}
                />
                {errors.message && (
                  <span id={`${formId}-err-message`} className="field-error" role="alert">
                    {errors.message}
                  </span>
                )}
              </label>

              {submitState === 'accepted' && (
                <p className="form-success" role="status" aria-live="polite">
                  <Check size={16} aria-hidden="true" /> {statusMessage}
                </p>
              )}

              {(submitState === 'error' || submitState === 'unconfigured') && (
                <div className="form-error-box" role="alert" aria-live="polite">
                  <p className="form-error">{statusMessage}</p>
                  {submitState === 'unconfigured' && (
                    <a className="fallback-mailto" href={mailtoHref}>
                      Open draft in email app <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}

              <div className="form-actions">
                <button
                  className="button button-dark"
                  type="submit"
                  disabled={submitState === 'submitting'}
                >
                  {submitState === 'submitting'
                    ? 'Sending…'
                    : submitState === 'error'
                      ? 'Retry sending'
                      : 'Send enquiry'}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </button>
                <button className="button button-outline-dark" type="button" onClick={copyEnquiry}>
                  <Copy size={15} aria-hidden="true" />
                  {copyStatus === 'copied' ? 'Copied enquiry' : 'Copy enquiry'}
                </button>
              </div>

              {copyStatus === 'manual' && (
                <div className="manual-copy-box">
                  <label htmlFor={`${formId}-manual-copy`}>
                    Copy this enquiry manually and email support@we4ve.in:
                    <textarea id={`${formId}-manual-copy`} readOnly rows={4} value={enquiryText} />
                  </label>
                </div>
              )}

              <span className="form-note">
                Enquiries are sent to support@we4ve.in. If direct delivery is unavailable, use Copy enquiry or email us directly.
              </span>
            </form>
          </section>
        </ScrollSection>
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  return (
    <main className="not-found">
      <span className="eyebrow">404 / WRONG TURN</span>
      <h1>
        Page not
        <br />
        <em>found.</em>
      </h1>
      <Link className="button button-dark" to="/">
        Back home <ArrowLeft size={17} aria-hidden="true" />
      </Link>
    </main>
  );
}

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        if (hash === '#enquiry') {
          triggerEnquiryJump();
        }
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

export function App() {
  const loc = useLocation();
  const reduce = useReducedMotion();
  return (
    <>
      <RouteMetaManager />
      <ScrollManager />
      <Header />
      <AnimatePresence mode="wait">
        <motion.div
          key={loc.pathname}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: reduce ? 0 : 0.24, ease: 'easeOut' }}
        >
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/seatcue" element={<SeatCue />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
