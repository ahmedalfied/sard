import { useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  Check,
  Contrast,
  Globe,
  Minus,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Sun,
  Type,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FONT_PERCENTS } from '../context/constants';
import { formatNumber } from '../lib/format';
import type { FontColor, Theme } from '../types';
import type { MessageKey } from '../i18n';

const themeOptions: Array<{ value: Theme; key: MessageKey; icon: typeof Sun }> = [
  { value: 'light', key: 'themeLight', icon: Sun },
  { value: 'dark', key: 'themeDark', icon: Moon },
  { value: 'contrast', key: 'themeContrast', icon: Contrast },
];

const colorOptions: Array<{ value: FontColor; key: MessageKey }> = [
  { value: 'default', key: 'colorDefault' },
  { value: 'blue', key: 'colorBlue' },
  { value: 'forest', key: 'colorForest' },
  { value: 'plum', key: 'colorPlum' },
];

export default function AccessibilityDock() {
  const {
    t,
    locale,
    settings,
    fontPercent,
    setFontScale,
    setTheme,
    setFontColor,
    setLocale,
    resetAccessibility,
  } = useApp();
  const [open, setOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const handlePointer = (event: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    document.addEventListener('pointerdown', handlePointer);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('pointerdown', handlePointer);
    };
  }, [open]);

  return (
    <div className="a11y-dock" ref={dockRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`a11y-trigger${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-controls="a11y-panel"
        aria-label={open ? t('closeA11y') : t('openA11y')}
        title={t('a11ySettings')}
        onClick={() => setOpen((current) => !current)}
      >
        <Accessibility size={23} aria-hidden="true" />
        <span className="a11y-trigger-dot" aria-hidden="true" />
      </button>

      {open && (
        <section
          id="a11y-panel"
          className="a11y-panel"
          role="region"
          aria-label={t('a11ySettings')}
        >
          <header className="a11y-head">
            <span className="a11y-head-icon" aria-hidden="true">
              <Accessibility size={20} />
            </span>
            <div>
              <h2>{t('a11yTitle')}</h2>
              <p>{t('a11ySubtitle')}</p>
            </div>
            <button
              type="button"
              className="icon-button"
              aria-label={t('closeA11y')}
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <X size={17} aria-hidden="true" />
            </button>
          </header>

          <div className="a11y-section">
            <div className="a11y-label-row">
              <span id="font-size-label" className="a11y-label">
                <Type size={15} aria-hidden="true" />
                {t('fontSize')}
              </span>
              <button
                type="button"
                className="a11y-reset-inline"
                onClick={() => setFontScale(1)}
                disabled={settings.fontScale === 1}
              >
                <RotateCcw size={12} aria-hidden="true" />
                {t('reset')}
              </button>
            </div>
            <div className="font-stepper" role="group" aria-labelledby="font-size-label">
              <button
                type="button"
                className="stepper-button"
                onClick={() => setFontScale(settings.fontScale - 1)}
                disabled={settings.fontScale <= 0}
                aria-label={t('smaller')}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <div className="font-meter" aria-live="polite">
                <span className="font-meter-value">{formatNumber(fontPercent, locale)}%</span>
                <span className="font-meter-bars" aria-hidden="true">
                  {FONT_PERCENTS.map((_, index) => (
                    <i key={index} className={index <= settings.fontScale ? 'is-on' : ''} />
                  ))}
                </span>
              </div>
              <button
                type="button"
                className="stepper-button"
                onClick={() => setFontScale(settings.fontScale + 1)}
                disabled={settings.fontScale >= FONT_PERCENTS.length - 1}
                aria-label={t('larger')}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
            <span className="sr-only">{t('currentSize', { percent: fontPercent })}</span>
          </div>

          <div className="a11y-section">
            <span className="a11y-label" id="theme-label">
              <Contrast size={15} aria-hidden="true" />
              {t('contrast')}
            </span>
            <div className="theme-options" role="group" aria-labelledby="theme-label">
              {themeOptions.map((option) => {
                const Icon = option.icon;
                const active = settings.theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={`theme-option theme-dot-${option.value}${active ? ' is-active' : ''}`}
                    aria-pressed={active}
                    onClick={() => setTheme(option.value)}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{t(option.key)}</span>
                    {active && <Check size={13} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            {settings.theme === 'contrast' && <p className="a11y-hint">{t('contrastHint')}</p>}
          </div>

          <div className="a11y-section">
            <span className="a11y-label" id="color-label">
              <Palette size={15} aria-hidden="true" />
              {t('textColor')}
            </span>
            <div className="color-options" role="group" aria-labelledby="color-label">
              {colorOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`color-swatch swatch-${option.value}${settings.fontColor === option.value ? ' is-active' : ''}`}
                  aria-pressed={settings.fontColor === option.value}
                  aria-label={t(option.key)}
                  title={t(option.key)}
                  onClick={() => setFontColor(option.value)}
                >
                  <span aria-hidden="true">Aa</span>
                </button>
              ))}
            </div>
          </div>

          <div className="a11y-section">
            <span className="a11y-label" id="language-label">
              <Globe size={15} aria-hidden="true" />
              {t('languageLabel')}
            </span>
            <div className="language-options" role="group" aria-labelledby="language-label">
              <button
                type="button"
                className={locale === 'ar' ? 'is-active' : ''}
                aria-pressed={locale === 'ar'}
                onClick={() => setLocale('ar')}
              >
                العربية
              </button>
              <button
                type="button"
                className={locale === 'en' ? 'is-active' : ''}
                aria-pressed={locale === 'en'}
                onClick={() => setLocale('en')}
              >
                English
              </button>
            </div>
          </div>

          <button type="button" className="a11y-reset-all" onClick={resetAccessibility}>
            <RotateCcw size={14} aria-hidden="true" />
            {t('resetA11y')}
          </button>
        </section>
      )}
    </div>
  );
}
