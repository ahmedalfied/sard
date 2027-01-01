import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../lib/locale';
import { FONT_PERCENTS } from '../context/constants';
import type { Palette, Theme } from '../types';
import Modal from './Modal';

const PALETTES: Array<{ value: Palette; labelKey: 'paletteEmber' | 'paletteOcean' | 'paletteForest' | 'paletteSand' | 'palettePlum' }> = [
  { value: 'ember', labelKey: 'paletteEmber' },
  { value: 'ocean', labelKey: 'paletteOcean' },
  { value: 'forest', labelKey: 'paletteForest' },
  { value: 'sand', labelKey: 'paletteSand' },
  { value: 'plum', labelKey: 'palettePlum' },
];

/** The four reading sizes the library offers, mapped onto the app's scale. */
const SIZES: Array<{ step: number; labelKey: 'fontSizeSmall' | 'fontSizeNormal' | 'fontSizeLarge' | 'fontSizeHuge' }> = [
  { step: 0, labelKey: 'fontSizeSmall' },
  { step: 2, labelKey: 'fontSizeNormal' },
  { step: 4, labelKey: 'fontSizeLarge' },
  { step: 5, labelKey: 'fontSizeHuge' },
];

const THEMES: Array<{ value: Theme; labelKey: 'themeLight' | 'themeDark' | 'themeContrast' }> = [
  { value: 'light', labelKey: 'themeLight' },
  { value: 'dark', labelKey: 'themeDark' },
  { value: 'contrast', labelKey: 'themeContrast' },
];

export default function SettingsDialog() {
  const {
    t,
    locale,
    setLocale,
    settings,
    setTheme,
    setPalette,
    setFontScale,
    settingsOpen,
    setSettingsOpen,
  } = useApp();

  if (!settingsOpen) return null;

  const close = () => setSettingsOpen(false);

  return (
    <Modal
      title={t('settingsTitle')}
      description={t('settingsSubtitle')}
      eyebrow={t('openSettings')}
      onClose={close}
      size="medium"
      footer={
        <>
          <span className="selection-count">{t('settingsSaved')}</span>
          <button type="button" className="button button-primary" onClick={close}>
            {t('done')}
          </button>
        </>
      }
    >
      <div className="settings-body">
        <section className="settings-block" aria-labelledby="settings-language">
          <h3 id="settings-language">{t('settingsLanguage')}</h3>
          <div className="settings-language-grid" role="group" aria-labelledby="settings-language">
            {LANGUAGES.map((language) => {
              const active = language.code === locale;
              return (
                <button
                  key={language.code}
                  type="button"
                  className={`settings-language${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => setLocale(language.code)}
                  lang={language.code}
                  dir={language.dir}
                >
                  <span>{language.name}</span>
                  {active && <Check size={14} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="settings-block" aria-labelledby="settings-theme">
          <h3 id="settings-theme">{t('settingsTheme')}</h3>
          <div className="settings-theme-row" role="group" aria-labelledby="settings-theme">
            {THEMES.map((theme) => (
              <button
                key={theme.value}
                type="button"
                className={`settings-pill${settings.theme === theme.value ? ' is-active' : ''}`}
                aria-pressed={settings.theme === theme.value}
                onClick={() => setTheme(theme.value)}
              >
                {t(theme.labelKey)}
              </button>
            ))}
          </div>
          <div className="settings-palette-row" role="group" aria-label={t('settingsPalette')}>
            {PALETTES.map((palette) => (
              <button
                key={palette.value}
                type="button"
                className={`settings-palette palette-${palette.value}${
                  settings.palette === palette.value ? ' is-active' : ''
                }`}
                aria-pressed={settings.palette === palette.value}
                onClick={() => setPalette(palette.value)}
              >
                <span className="settings-palette-dot" aria-hidden="true" />
                <span>{t(palette.labelKey)}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="settings-block" aria-labelledby="settings-size">
          <h3 id="settings-size">{t('settingsFontSize')}</h3>
          <div className="settings-theme-row" role="group" aria-labelledby="settings-size">
            {SIZES.map((size) => (
              <button
                key={size.labelKey}
                type="button"
                className={`settings-pill${settings.fontScale === size.step ? ' is-active' : ''}`}
                aria-pressed={settings.fontScale === size.step}
                onClick={() => setFontScale(size.step)}
              >
                {t(size.labelKey)}
              </button>
            ))}
          </div>
          <p className="settings-note">
            {t('settingsSizeNote', { percent: FONT_PERCENTS[Math.max(0, Math.min(FONT_PERCENTS.length - 1, settings.fontScale))] })}
          </p>
        </section>
      </div>
    </Modal>
  );
}
