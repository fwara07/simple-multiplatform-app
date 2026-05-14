// src/lib/mock/data.ts
import type { Course, User } from '@/types';

export const mockUsers: User[] = [
  {
    id: '1',
    name: 'Alice Martin',
    email: 'alice@example.com',
    role: 'admin',
    createdAt: '2024-01-15T09:00:00Z',
  },
  {
    id: '2',
    name: 'Bob Chen',
    email: 'bob@example.com',
    role: 'user',
    createdAt: '2024-03-22T14:30:00Z',
  },
  {
    id: '3',
    name: 'Carol White',
    email: 'carol@example.com',
    role: 'viewer',
    createdAt: '2024-06-01T08:15:00Z',
  },
  {
    id: '4',
    name: 'David Kim',
    email: 'david@example.com',
    role: 'user',
    createdAt: '2024-08-10T11:45:00Z',
  },
];

export const mockCourses: Course[] = [
  {
    id: 'c1',
    userId: '1',
    scheduledAt: '2026-05-20T13:00:00Z',
    durationMinutes: 60,
    instructorName: 'Marc Tremblay',
    vehicle: 'Toyota Corolla — ABC 123',
    status: 'scheduled',
  },
  {
    id: 'c2',
    userId: '1',
    scheduledAt: '2026-05-22T15:30:00Z',
    durationMinutes: 90,
    instructorName: 'Sophie Lavoie',
    vehicle: 'Honda Civic — XYZ 789',
    status: 'scheduled',
    notes: 'Highway practice',
  },
  {
    id: 'c3',
    userId: '1',
    scheduledAt: '2026-05-10T10:00:00Z',
    durationMinutes: 60,
    instructorName: 'Marc Tremblay',
    vehicle: 'Toyota Corolla — ABC 123',
    status: 'completed',
    notes: 'Parallel parking',
  },
  {
    id: 'c4',
    userId: '1',
    scheduledAt: '2026-05-05T14:00:00Z',
    durationMinutes: 60,
    instructorName: 'Sophie Lavoie',
    vehicle: 'Honda Civic — XYZ 789',
    status: 'cancelled',
  },
  {
    id: 'c5',
    userId: '2',
    scheduledAt: '2026-05-21T09:00:00Z',
    durationMinutes: 60,
    instructorName: 'Marc Tremblay',
    vehicle: 'Toyota Corolla — ABC 123',
    status: 'scheduled',
  },
];
