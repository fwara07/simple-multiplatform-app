// src/types/index.ts

export type User = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user' | 'viewer';
  createdAt: string;
};

export type LessonStatus = 'scheduled' | 'completed' | 'cancelled';

export type Course = {
  id: string;
  userId: string;
  scheduledAt: string;
  durationMinutes: number;
  instructorName: string;
  vehicle: string;
  status: LessonStatus;
  notes?: string;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
};

export type ApiError = {
  message: string;
  code: string;
  status: number;
};