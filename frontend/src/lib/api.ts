import type { User, Course, PaginatedResponse } from '@/types';

const API = import.meta.env.VITE_API_URL;

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    throw new Error(`${res.status} ${res.statusText}: ${await res.text()}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ── Users ──────────────────────────────────────────────────────
export const getUsers = () =>
  req<PaginatedResponse<User>>('/api/users');

export const getUserById = (id: string) =>
  req<User>(`/api/users/${id}`);

export const updateUser = (id: string, payload: Partial<Pick<User, 'name' | 'email' | 'role'>>) =>
  req<User>(`/api/users/${id}`, { method: 'PUT', body: JSON.stringify(payload) });

export const deleteUser = (id: string) =>
  req<{ ok: true }>(`/api/users/${id}`, { method: 'DELETE' });

// ── Courses ────────────────────────────────────────────────────
export const getCourses = () =>
  req<PaginatedResponse<Course>>('/api/courses');

export const getCoursesForUser = (userId: string) =>
  req<PaginatedResponse<Course>>(`/api/courses?userId=${encodeURIComponent(userId)}`);

export const createCourse = (payload: Omit<Course, 'id'>) =>
  req<Course>('/api/courses', { method: 'POST', body: JSON.stringify(payload) });

export const updateCourse = (id: string, payload: Partial<Course>) =>
  req<Course>(`/api/courses/${id}`, { method: 'PUT', body: JSON.stringify(payload) });

export const deleteCourse = (id: string) =>
  req<{ ok: true }>(`/api/courses/${id}`, { method: 'DELETE' });

// ── Push subscriptions (unchanged) ─────────────────────────────
export const savePushSubscription = (subscription: PushSubscription) =>
  req<{ ok: true }>('/api/push/subscribe', {
    method: 'POST',
    body: JSON.stringify(subscription),
  });

export const removePushSubscription = (endpoint: string) =>
  req<{ ok: true }>('/api/push/unsubscribe', {
    method: 'DELETE',
    body: JSON.stringify({ endpoint }),
  });

export const triggerServerPush = (payload: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  userId?: string;
}) =>
  req<unknown>('/api/push/send', { method: 'POST', body: JSON.stringify(payload) });

export { simulatePushNotification } from './mock/api';
