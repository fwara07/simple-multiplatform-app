import { useEffect, useSyncExternalStore } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getUserById } from '@/lib/api';
import { userKeys } from '@/lib/queryKeys';

const STORAGE_KEY = 'currentUserId';
const DEFAULT_USER_ID = '1';

const listeners = new Set<() => void>();

function getSnapshot(): string {
  if (typeof window === 'undefined') return DEFAULT_USER_ID;
  return sessionStorage.getItem(STORAGE_KEY) ?? DEFAULT_USER_ID;
}

function getServerSnapshot(): string {
  return DEFAULT_USER_ID;
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notifyAll() {
  listeners.forEach((cb) => cb());
}

export function setCurrentUserId(id: string) {
  sessionStorage.setItem(STORAGE_KEY, id);
  notifyAll();
}

export function useCurrentUserId() {
  const id = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { id, setCurrentUser: setCurrentUserId };
}

export function useCurrentUser() {
  const { id, setCurrentUser } = useCurrentUserId();

  const query = useQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => getUserById(id),
    retry: false,
  });

  // If the current user got deleted, jump back to the default
  useEffect(() => {
    if (query.isError && id !== DEFAULT_USER_ID) {
      setCurrentUser(DEFAULT_USER_ID);
    }
  }, [query.isError, id, setCurrentUser]);

  return { ...query, setCurrentUser, currentUserId: id };
}
