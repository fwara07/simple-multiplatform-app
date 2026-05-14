// src/hooks/usePush.ts
import { useState, useEffect } from 'react';
import {
  subscribeToPush,
  unsubscribeFromPush,
  getExistingSubscription,
} from '@/lib/push';
import { savePushSubscription, removePushSubscription } from '@/lib/api';

type PushStatus = 'unsupported' | 'denied' | 'subscribed' | 'unsubscribed';

export function usePush() {
  const [status, setStatus] = useState<PushStatus>('unsubscribed');
  const [loading, setLoading] = useState(false);

  // Check existing subscription on mount
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setStatus('unsupported');
      return;
    }

    if (Notification.permission === 'denied') {
      setStatus('denied');
      return;
    }

    getExistingSubscription().then((sub) => {
      setStatus(sub ? 'subscribed' : 'unsubscribed');
    });
  }, []);

  const subscribe = async () => {
    setLoading(true);
    try {
      const subscription = await subscribeToPush();
      if (!subscription) {
        setStatus(
          Notification.permission === 'denied' ? 'denied' : 'unsubscribed'
        );
        return;
      }
      await savePushSubscription(subscription);
      setStatus('subscribed');
    } finally {
      setLoading(false);
    }
  };

  const unsubscribe = async () => {
    setLoading(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await unsubscribeFromPush();
      }
      setStatus('unsubscribed');
    } finally {
      setLoading(false);
    }
  };

  return { status, loading, subscribe, unsubscribe };
}