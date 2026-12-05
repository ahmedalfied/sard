import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toast, dismissToast, t, currentFile } = useApp();
  if (!toast) return null;
  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'warning' ? AlertCircle : Info;

  return (
    <div
      className={`toast toast-${toast.tone}${currentFile ? ' toast-above-player' : ''}`}
      key={toast.id}
    >
      <span className="toast-icon">
        <Icon size={19} aria-hidden="true" />
      </span>
      <p>{toast.message}</p>
      <button type="button" className="toast-close" onClick={dismissToast} aria-label={t('dismiss')}>
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
