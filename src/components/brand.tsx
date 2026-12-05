import { useApp } from '../context/AppContext';

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
    >
      <rect width="48" height="48" rx="14" fill="currentColor" />
      <circle cx="24" cy="24" r="13.4" stroke="var(--brand-ring, #ff7043)" strokeWidth="2.6" />
      <circle cx="24" cy="24" r="7.2" stroke="var(--brand-ring, #ff7043)" strokeWidth="1.4" opacity=".45" />
      <path d="M21 17.8v12.4l10-6.2z" fill="var(--brand-play, #f6b94b)" />
      <circle cx="24" cy="24" r="2.1" fill="var(--brand-dot, #f7f2e8)" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  const { locale, t } = useApp();
  return (
    <span className={`logo${compact ? ' logo-compact' : ''}`}>
      <BrandMark size={compact ? 34 : 40} />
      {compact ? (
        <span className="sr-only">{t('brand')}</span>
      ) : (
        <span className="logo-copy">
          <span className="logo-word">{locale === 'ar' ? 'سَرْد' : 'Sard'}</span>
          <span className="logo-sub">{t('brandTagline')}</span>
        </span>
      )}
    </span>
  );
}

export function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.4a5.5 5.5 0 0 1-2.4 3.6v3h3.8c2.2-2 3.7-5 3.7-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.8-3l-3.8-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.5v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.4 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.5a12 12 0 0 0 0 10.8l3.9-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.5 1.8l3.4-3.4A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.5 6.6l3.9 3.1C6.3 6.9 8.9 4.8 12 4.8Z" />
    </svg>
  );
}

export function MicrosoftIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path fill="#F25022" d="M1 1h10v10H1z" />
      <path fill="#7FBA00" d="M13 1h10v10H13z" />
      <path fill="#00A4EF" d="M1 13h10v10H1z" />
      <path fill="#FFB900" d="M13 13h10v10H13z" />
    </svg>
  );
}

export function YahooIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path fill="#5F01D1" d="M2 4h5.6l3.2 6.1L14 4h5.8l-7.6 12.4V20H7.8v-3.6L2 4Z" />
    </svg>
  );
}

export function AppleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="currentColor"
        d="M16.7 12.7c0-2.4 1.9-3.5 2-3.6a4.4 4.4 0 0 0-3.5-1.9c-1.5-.2-2.9.9-3.6.9-.8 0-1.9-.9-3.1-.8A4.6 4.6 0 0 0 4.6 9.6c-1.7 3-.4 7.5 1.2 10 .8 1.2 1.8 2.5 3.1 2.4 1.2 0 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4a10.7 10.7 0 0 0 1.4-2.9 4.2 4.2 0 0 1-3-4Zm-2.3-7.2a4.2 4.2 0 0 0 1-3.1 4.3 4.3 0 0 0-2.8 1.4 4 4 0 0 0-1 3 3.5 3.5 0 0 0 2.8-1.3Z"
      />
    </svg>
  );
}
