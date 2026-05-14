// src/lib/queryKeys.ts
export const userKeys = {
  all: ['users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  detail: (id: string) => [...userKeys.all, 'detail', id] as const,
};

export const courseKeys = {
  all: ['courses'] as const,
  byUser: (userId: string) => ['courses', 'byUser', userId] as const,
  mine: () => ['courses', 'mine'] as const,
};

export const meKeys = {
  all: ['me'] as const,
};