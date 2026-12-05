import { AppProvider, useApp } from './context/AppContext';
import Landing from './components/Landing';
import AppShell from './components/AppShell';
import AccessibilityDock from './components/AccessibilityDock';
import Toast from './components/Toast';

function Root() {
  const { session, liveMessage, t } = useApp();

  return (
    <>
      <a className="skip-link" href="#main-content">
        <span className="skip-link-text">{t('skipToContent')}</span>
      </a>
      {session ? <AppShell /> : <Landing />}
      <AccessibilityDock />
      <Toast />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </div>
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Root />
    </AppProvider>
  );
}
