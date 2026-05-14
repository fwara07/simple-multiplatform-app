// src/components/ui/NotificationPrompt.tsx
import { useNotification } from '@/hooks/useNotification';

export function NotificationPrompt() {
  const { permission, requestPermission } = useNotification();

  if (permission !== 'default') return null; // already decided

  return (
    <div className="notification-banner">
      <p>Enable notifications to get real-time updates.</p>
      <button onClick={requestPermission}>Enable</button>
      <button onClick={() => {/* dismiss */}}>Not now</button>
    </div>
  );
}