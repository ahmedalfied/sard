import { Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function WelcomeBar() {
  const { t } = useApp();

  return (
    <div className="welcome-bar" role="note">
      <span className="welcome-bar-icon" aria-hidden="true">
        <Sparkles size={16} />
      </span>
      <p>
        <strong>{t('welcomeTitle')}</strong>
        <span>{t('welcomeMessage')}</span>
      </p>
    </div>
  );
}
