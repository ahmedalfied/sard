import { useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Globe,
  Headphones,
  Layers3,
  Languages,
  ListMusic,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Logo, GoogleIcon } from './brand';
import WelcomeBar from './WelcomeBar';
import StatusStrip from './StatusStrip';
import type { Session } from '../types';

export default function Landing() {
  const {
    t,
    locale,
    setLocale,
    signIn,
    signInWithGoogle,
    setSettingsOpen,
    showToast,
    announce,
    setPage,
  } = useApp();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState('');
  const authRef = useRef<HTMLElement>(null);

  const scrollToAuth = () => {
    authRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      authRef.current?.querySelector<HTMLButtonElement>('.social-button-primary')?.focus();
    }, 500);
  };

  const enter = (session: Session, message: string) => {
    signIn(session);
    showToast(message, 'success');
  };

  const handleDemo = () => {
    enter(
      {
        provider: 'demo',
        name: t('demoAccountLabel'),
        email: 'demo@sard.local',
      },
      t('demoWelcome'),
    );
  };

  const handleGoogle = async () => {
    setAuthNotice('');
    setGoogleBusy(true);
    const failure = await signInWithGoogle();
    setGoogleBusy(false);
    if (!failure) return;
    const messages: Record<string, string> = {
      'unauthorized-domain': t('authErrorDomain'),
      'popup-blocked': t('authErrorPopupBlocked'),
      cancelled: t('authErrorCancelled'),
      network: t('authErrorNetwork'),
      unknown: t('authErrorGeneric'),
    };
    setAuthNotice(messages[failure] ?? t('authErrorGeneric'));
  };

  return (
    <div className="landing" id="top">
      <WelcomeBar />
      <StatusStrip />
      <header className="landing-header">
        <div className="container header-inner">
          <a
            className="logo-link"
            href="#top"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <Logo />
            <span className="sr-only">{t('brandAria')}</span>
          </a>
          <nav className="landing-nav" aria-label={t('mainNavigation')}>
            <a href="#features">{t('landingNavFeatures')}</a>
            <a href="#libraries">{t('landingNavLibraries')}</a>
            <a href="#accessibility">{t('landingNavAccessibility')}</a>
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="language-pill"
              onClick={() => setSettingsOpen(true)}
              aria-label={
                locale === 'ar'
                  ? `${t('switchToEnglish')} — EN`
                  : `${t('switchToArabic')} — عربي`
              }
            >
              <Globe size={16} aria-hidden="true" />
              <span>{locale.toUpperCase()}</span>
            </button>
            <button type="button" className="button button-ghost header-signin" onClick={scrollToAuth}>
              {t('landingSignIn')}
            </button>
            <button type="button" className="button button-primary" onClick={scrollToAuth}>
              {t('landingStart')}
              <ArrowRight size={17} className="icon-flip-rtl" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="hero container" aria-labelledby="hero-title">
          <div className="hero-copy">
            <span className="eyebrow pill-eyebrow">
              <Sparkles size={14} aria-hidden="true" />
              {t('heroBadge')}
            </span>
            <h1 id="hero-title">
              {t('heroTitle')}
              <span>{t('heroTitleAccent')}</span>
            </h1>
            <p className="hero-subtitle">{t('heroSubtitle')}</p>
            <div className="hero-actions">
              <button type="button" className="button button-primary button-large" onClick={scrollToAuth}>
                {t('heroPrimary')}
                <ArrowRight size={18} className="icon-flip-rtl" aria-hidden="true" />
              </button>
              <button type="button" className="button button-secondary button-large" onClick={handleDemo}>
                <Play size={17} fill="currentColor" aria-hidden="true" />
                {t('heroSecondary')}
              </button>
            </div>
            <div className="hero-proof">
              <span className="proof-icon">
                <ShieldCheck size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>{t('heroProof')}</strong>
                <small>{t('heroProofSub')}</small>
              </span>
              <span className="proof-avatars" aria-hidden="true">
                <i className="avatar avatar-a">S</i>
                <i className="avatar avatar-b">M</i>
                <i className="avatar avatar-c">L</i>
                <i className="avatar avatar-d">
                  <Plus size={12} />
                </i>
              </span>
            </div>
          </div>

          <div className="hero-stage" aria-hidden="true">
            <span className="hero-halo" />
            <div className="hero-player-card">
              <div className="hero-player-top">
                <span className="live-pill">
                  <i />
                  {t('visualNowPlaying')}
                </span>
                <span className="mini-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
              <div className="hero-art tone-ember">
                <span className="hero-art-ring" />
                <span className="hero-art-center">
                  <Play size={22} fill="currentColor" />
                </span>
                <span className="hero-equalizer">
                  {[18, 30, 44, 26, 38, 52, 22, 34, 46, 20, 28, 40].map((height, index) => (
                    <i key={index} style={{ height: `${height}px`, animationDelay: `${index * 0.09}s` }} />
                  ))}
                </span>
              </div>
              <div className="hero-player-meta">
                <span>
                  <strong>{t('visualTrack1')}</strong>
                  <small>Focus Flow · {t('visualNowPlaying')}</small>
                </span>
                <span className="hero-player-controls">
                  <i />
                  <i className="active" />
                  <i />
                </span>
              </div>
              <div className="hero-progress" aria-hidden="true">
                <span />
              </div>
              <div className="hero-time">
                <span>1:12</span>
                <span>3:48</span>
              </div>
            </div>

            <div className="hero-queue-card">
              <div className="hero-queue-head">
                <span>
                  <ListMusic size={15} />
                  {t('visualPlaylist')}
                </span>
                <span className="tiny-badge">{t('visualFloat')}</span>
              </div>
              <div className="hero-track">
                <span className="track-art tone-ocean">
                  <Headphones size={16} />
                </span>
                <span className="track-copy">
                  <strong>{t('visualTrack2')}</strong>
                  <small>Focus Flow</small>
                </span>
                <span className="track-duration">0:28</span>
              </div>
              <div className="hero-track">
                <span className="track-art tone-forest">
                  <Play size={15} />
                </span>
                <span className="track-copy">
                  <strong>{t('visualTrack3')}</strong>
                  <small>{t('visualQueueNext')}</small>
                </span>
                <span className="track-duration">0:30</span>
              </div>
            </div>

            <div className="hero-upload-toast">
              <span className="upload-toast-icon">
                <CheckCircle2 size={19} />
              </span>
              <span>
                <strong>{t('visualUploadDone')}</strong>
                <small>{t('visualUploadMeta')}</small>
              </span>
              <Check size={16} className="upload-toast-check" />
            </div>

            <div className="hero-library-badge">
              <span className="library-badge-art">
                <Layers3 size={21} />
              </span>
              <span>
                <strong>{t('visualLibraryCount')}</strong>
                <small>{t('visualLibraryLabel')}</small>
              </span>
            </div>
          </div>
        </section>

        <section className="feature-marquee" aria-hidden="true">
          <div>
            <span>Sequential libraries</span>
            <i />
            <span>RTL + LTR</span>
            <i />
            <span>Screen-reader ready</span>
            <i />
            <span>Every format</span>
            <i />
            <span>Keyboard first</span>
            <i />
            <span>Sequential libraries</span>
            <i />
            <span>RTL + LTR</span>
            <i />
            <span>Screen-reader ready</span>
          </div>
        </section>

        <section className="features container" id="features" aria-labelledby="features-title">
          <div className="section-heading">
            <span className="eyebrow">{t('featuresEyebrow')}</span>
            <h2 id="features-title">{t('featuresTitle')}</h2>
            <p>{t('featuresSubtitle')}</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card feature-one" id="libraries">
              <span className="feature-icon">
                <ListMusic size={22} aria-hidden="true" />
              </span>
              <span className="feature-number">01</span>
              <h3>{t('feature1Title')}</h3>
              <p>{t('feature1Text')}</p>
              <span className="feature-visual" aria-hidden="true">
                <i className="fv-row">
                  <b>1</b>
                  <span className="fv-line" />
                  <em />
                </i>
                <i className="fv-row">
                  <b>2</b>
                  <span className="fv-line short" />
                  <em />
                </i>
                <i className="fv-row">
                  <b>3</b>
                  <span className="fv-line" />
                  <em />
                </i>
              </span>
            </article>
            <article className="feature-card feature-two">
              <span className="feature-icon">
                <Layers3 size={22} aria-hidden="true" />
              </span>
              <span className="feature-number">02</span>
              <h3>{t('feature2Title')}</h3>
              <p>{t('feature2Text')}</p>
              <span className="format-stack" aria-hidden="true">
                <i>MP3</i>
                <i>MP4</i>
                <i>ZIP</i>
                <i>APK</i>
              </span>
            </article>
            <article className="feature-card feature-three" id="accessibility">
              <span className="feature-icon">
                <ShieldCheck size={22} aria-hidden="true" />
              </span>
              <span className="feature-number">03</span>
              <h3>{t('feature3Title')}</h3>
              <p>{t('feature3Text')}</p>
              <span className="font-demo" aria-hidden="true">
                <small>A</small>
                <strong>A</strong>
                <b>A</b>
                <i className="contrast-chip">◐</i>
              </span>
            </article>
            <article className="feature-card feature-four">
              <span className="feature-icon">
                <Languages size={22} aria-hidden="true" />
              </span>
              <span className="feature-number">04</span>
              <h3>{t('feature4Title')}</h3>
              <p>{t('feature4Text')}</p>
              <span className="language-demo" aria-hidden="true">
                <i>العربية</i>
                <em>↔</em>
                <i>English</i>
              </span>
            </article>
          </div>
        </section>

        <section className="auth-section" id="auth" ref={authRef} aria-labelledby="auth-title">
          <div className="container auth-shell">
            <aside className="auth-aside" aria-label={t('authEyebrow')}>
              <Logo />
              <div className="auth-aside-copy">
                <span className="eyebrow on-dark">{t('authEyebrow')}</span>
                <h2>{t('authTitle')}</h2>
                <p>{t('authSubtitle')}</p>
              </div>
              <ul className="auth-benefits">
                <li>
                  <Check size={15} aria-hidden="true" />
                  {t('feature1Title')}
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  {t('feature3Title')}
                </li>
                <li>
                  <Check size={15} aria-hidden="true" />
                  {t('feature4Title')}
                </li>
              </ul>
              <div className="auth-aside-playlist">
                <span className="aside-mosaic tone-ember" />
                <span className="aside-mosaic tone-ocean" />
                <span className="aside-mosaic tone-forest" />
                <span className="aside-play">
                  <Play size={16} fill="currentColor" aria-hidden="true" />
                </span>
                <span>
                  <strong>{t('visualPlaylist')}</strong>
                  <small>{t('visualFloat')}</small>
                </span>
              </div>
            </aside>

            <div className="auth-card">
              <div className="auth-card-head">
                <h2>{t('authCardTitle')}</h2>
                <p>{t('authCardSubtitle')}</p>
              </div>

              <button
                type="button"
                className="social-button social-button-primary"
                onClick={() => void handleGoogle()}
                disabled={googleBusy}
              >
                <GoogleIcon />
                <span>{t('continueGoogle')}</span>
                {googleBusy && <i className="button-spinner" aria-hidden="true" />}
              </button>
              {authNotice && (
                <p className="field-error auth-notice" role="alert">
                  {authNotice}
                </p>
              )}

              <div className="auth-divider">
                <span />
                <em>{t('or')}</em>
                <span />
              </div>

              <button type="button" className="demo-button" onClick={handleDemo}>
                <Play size={15} fill="currentColor" aria-hidden="true" />
                <span>{t('demoButton')}</span>
              </button>
              <p className="demo-note">{t('demoNoteCreatesNothing')}</p>
              <p className="auth-terms">{t('terms')}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="container footer-inner">
          <Logo compact />
          <p>© 2026 Sard · {t('brandTagline')}</p>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="footer-link"
          >
            {locale.toUpperCase()}
          </button>
        </div>
      </footer>
    </div>
  );
}
