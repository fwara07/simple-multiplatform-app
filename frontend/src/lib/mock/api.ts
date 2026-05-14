// src/lib/mock/api.ts
import type { User, PaginatedResponse } from '@/types';
import { mockUsers } from './data';
import { delay, maybeThrow } from './utils';
import type { Course } from '@/types';
import { mockCourses } from './data';


// In-memory "database" — resets on page refresh
let db: User[] = structuredClone(mockUsers);

// ── Users ─────────────────────────────────────────────────────

export async function getUsers(): Promise<PaginatedResponse<User>> {
  await delay();
  maybeThrow(0); // raise e.g. 0.2 to test error states
  return {
    data: db,
    total: db.length,
    page: 1,
    pageSize: 20,
  };
}

export async function getUserById(id: string): Promise<User> {
  await delay(300);
  const user = db.find((u) => u.id === id);
  if (!user) throw new Error(`User ${id} not found`);
  return structuredClone(user);
}

export async function createUser(
  payload: Omit<User, 'id' | 'createdAt'>
): Promise<User> {
  await delay(500);
  const newUser: User = {
    ...payload,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  db.push(newUser);
  return structuredClone(newUser);
}

export async function updateUser(
  id: string,
  payload: Partial<Omit<User, 'id' | 'createdAt'>>
): Promise<User> {
  await delay(400);
  const index = db.findIndex((u) => u.id === id);
  if (index === -1) throw new Error(`User ${id} not found`);
  db[index] = { ...db[index]!, ...payload };
  return structuredClone(db[index]!);
}

export async function deleteUser(id: string): Promise<void> {
  await delay(300);
  const index = db.findIndex((u) => u.id === id);
  if (index === -1) throw new Error(`User ${id} not found`);
  db.splice(index, 1);
}

type PushSubscriptionData = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

// In-memory store of subscriptions
let pushSubscriptions: PushSubscriptionData[] = [];

export async function savePushSubscription(
  subscription: PushSubscription
): Promise<void> {
  await delay(300);
  const data = subscription.toJSON() as PushSubscriptionData;
  pushSubscriptions.push(data);
  console.log('Push subscription saved:', data);
}

export async function removePushSubscription(
  endpoint: string
): Promise<void> {
  await delay(200);
  pushSubscriptions = pushSubscriptions.filter(
    (s) => s.endpoint !== endpoint
  );
}

// In-memory courses store
let coursesDb: Course[] = structuredClone(mockCourses);

// ── Current user (hardcoded for now) ──────────────────────────

const CURRENT_USER_ID = '1';

export async function getCurrentUser(): Promise<User> {
  await delay(200);
  const user = db.find((u) => u.id === CURRENT_USER_ID);
  if (!user) throw new Error('Current user not found');
  return structuredClone(user);
}

// ── Courses / lessons ─────────────────────────────────────────

export async function getCoursesForUser(userId: string): Promise<Course[]> {
  await delay(300);
  return structuredClone(coursesDb.filter((c) => c.userId === userId));
}

export async function getMyCourses(): Promise<Course[]> {
  return getCoursesForUser(CURRENT_USER_ID);
}

// ── Update email (already covered by updateUser, but a friendlier alias) ──

export async function updateMyEmail(email: string): Promise<User> {
  return updateUser(CURRENT_USER_ID, { email });
}

// Simulates what your real server would trigger
// In production this would go through the VAPID + Google flow
export async function simulatePushNotification(payload: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<void> {
  await delay(500);

  if (Notification.permission !== 'granted') {
    console.warn('Notification permission not granted');
    return;
  }

  const registration = await navigator.serviceWorker.ready;
  registration.showNotification(payload.title, {
    body: payload.body,
    icon: '/icons/logo.png',
    ...(payload.tag !== undefined && { tag: payload.tag }),
    data: { url: payload.url ?? '/' },
  });
}
