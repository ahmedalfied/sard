import { useId, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Headphones,
  Layers3,
  Languages,
  ListMusic,
  Lock,
  Mail,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Logo, GoogleIcon, MicrosoftIcon, YahooIcon, AppleIcon } from './brand';
import WelcomeBar from './WelcomeBar';
import type { Session } from '../types';

type AuthMode = 'signin' | 'signup';

export default function Landing() {
  const {
    t,
    locale,
    setLocale,
    signIn,
    showToast,
    announce,
    setPage,
  } = useApp();
  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string; password?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const [providerBusy, setProviderBusy] = useState<string | null>(null);
  const formId = useId();
  const authRef = useRef<HTMLElement>(null);

  const scrollToAuth = () => {
    authRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      document.getElementById(`${formId}-email`)?.focus();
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

  const handleProvider = (provider: 'google' | 'microsoft' | 'yahoo' | 'apple') => {
    const labels = {
      google: 'Google',
      microsoft: 'Microsoft',
      yahoo: 'Yahoo',
      apple: 'Apple',
    };
    setProviderBusy(provider);
    window.setTimeout(() => {
      setProviderBusy(null);
      enter(
        {
          provider,
          name: labels[provider],
          email: `demo@${provider}.example`,
        },
        t('providerSuccess'),
      );
    }, 650);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: typeof errors = {};
    const trimmedEmail = email.trim();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (mode === 'signup' && name.trim().length < 2) nextErrors.name = t('authErrorName');
    if (!validEmail) nextErrors.email = t('authErrorEmail');
    if (password.length < 8) nextErrors.password = t('authErrorPassword');
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      announce(t('authErrorInvalid'));
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      enter(
        {
          provider: 'local',
          name:
            mode === 'signup'
              ? name.trim()
              : trimmedEmail.split('@')[0] || t('memberName'),
          email: trimmedEmail,
        },
        mode === 'signup' ? t('signupSuccess') : t('loginSuccess'),
      );
    }, 700);
  };

  return (
    <div className="landing" id="top">
      <WelcomeBar />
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
              onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
              aria-label={
                locale === 'ar'
                  ? `${t('switchToEnglish')} — EN`
                  : `${t('switchToArabic')} — عربي`
              }
            >
              <Globe size={16} aria-hidden="true" />
              <span>{locale === 'ar' ? 'EN' : 'عربي'}</span>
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
              <div className="auth-tabs" role="tablist" aria-label={t('authEyebrow')}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  className={mode === 'signin' ? 'is-active' : ''}
                  onClick={() => {
                    setMode('signin');
                    setErrors({});
                  }}
                >
                  {t('signInTab')}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  className={mode === 'signup' ? 'is-active' : ''}
                  onClick={() => {
                    setMode('signup');
                    setErrors({});
                  }}
                >
                  {t('signUpTab')}
                </button>
              </div>

              <div className="social-block">
                <span className="social-label" id="social-label">
                  {t('orContinue')}
                </span>
                <div className="social-grid" role="group" aria-labelledby="social-label">
                  <button
                    type="button"
                    className="social-button"
                    onClick={() => handleProvider('google')}
                    disabled={providerBusy !== null}
                  >
                    <GoogleIcon />
                    <span>{t('continueGoogle')}</span>
                    {providerBusy === 'google' && <i className="button-spinner" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className="social-button"
                    onClick={() => handleProvider('microsoft')}
                    disabled={providerBusy !== null}
                  >
                    <MicrosoftIcon />
                    <span>{t('continueMicrosoft')}</span>
                    {providerBusy === 'microsoft' && <i className="button-spinner" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className="social-button"
                    onClick={() => handleProvider('yahoo')}
                    disabled={providerBusy !== null}
                  >
                    <YahooIcon />
                    <span>{t('continueYahoo')}</span>
                    {providerBusy === 'yahoo' && <i className="button-spinner" aria-hidden="true" />}
                  </button>
                  <button
                    type="button"
                    className="social-button"
                    onClick={() => handleProvider('apple')}
                    disabled={providerBusy !== null}
                  >
                    <AppleIcon />
                    <span>{t('continueApple')}</span>
                    {providerBusy === 'apple' && <i className="button-spinner" aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="auth-divider">
                <span />
                <em>{mode === 'signin' ? t('signInTab') : t('signUpTab')}</em>
                <span />
              </div>

              <form className="auth-form" onSubmit={handleSubmit} noValidate>
                {mode === 'signup' && (
                  <div className="field">
                    <label htmlFor={`${formId}-name`}>{t('fullName')}</label>
                    <div className={`input-wrap${errors.name ? ' has-error' : ''}`}>
                      <User size={17} aria-hidden="true" />
                      <input
                        id={`${formId}-name`}
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? `${formId}-name-error` : undefined}
                        placeholder={t('fullName')}
                      />
                    </div>
                    {errors.name && (
                      <p className="field-error" id={`${formId}-name-error`} role="alert">
                        {errors.name}
                      </p>
                    )}
                  </div>
                )}

                <div className="field">
                  <label htmlFor={`${formId}-email`}>{t('email')}</label>
                  <div className={`input-wrap${errors.email ? ' has-error' : ''}`}>
                    <Mail size={17} aria-hidden="true" />
                    <input
                      id={`${formId}-email`}
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      dir="ltr"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? `${formId}-email-error` : undefined}
                      placeholder="you@example.com"
                    />
                  </div>
                  {errors.email && (
                    <p className="field-error" id={`${formId}-email-error`} role="alert">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor={`${formId}-password`}>{t('password')}</label>
                  <div className={`input-wrap${errors.password ? ' has-error' : ''}`}>
                    <Lock size={17} aria-hidden="true" />
                    <input
                      id={`${formId}-password`}
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      dir="ltr"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={`${formId}-password-hint${errors.password ? ` ${formId}-password-error` : ''}`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                    >
                      {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                    </button>
                  </div>
                  <p className="field-hint" id={`${formId}-password-hint`}>
                    {t('passwordHint')}
                  </p>
                  {errors.password && (
                    <p className="field-error" id={`${formId}-password-error`} role="alert">
                      {errors.password}
                    </p>
                  )}
                </div>

                <button type="submit" className="button button-primary auth-submit" disabled={submitting}>
                  {submitting ? <span className="button-spinner" aria-hidden="true" /> : null}
                  {mode === 'signin' ? t('signInButton') : t('signUpButton')}
                  {!submitting && <ArrowRight size={17} className="icon-flip-rtl" aria-hidden="true" />}
                </button>
              </form>

              <button type="button" className="demo-button" onClick={handleDemo}>
                <Play size={15} fill="currentColor" aria-hidden="true" />
                <span>{t('demoButton')}</span>
              </button>
              <p className="demo-note">{t('demoNote')}</p>

              <p className="auth-switch">
                {mode === 'signin' ? t('noAccount') : t('haveAccount')}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === 'signin' ? 'signup' : 'signin');
                    setErrors({});
                  }}
                >
                  {mode === 'signin' ? t('createAccountLink') : t('signInLink')}
                </button>
              </p>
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
            onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
            className="footer-link"
          >
            {locale === 'ar' ? 'English' : 'العربية'}
          </button>
        </div>
      </footer>
    </div>
  );
}
