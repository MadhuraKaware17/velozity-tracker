import { Priority, Status } from '../types';

export const PRIORITY_ORDER: Record<Priority, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const PRIORITY_COLOR: Record<Priority, { bg: string; text: string; dot: string }> = {
  critical: { bg: 'rgba(239,68,68,0.15)', text: '#ef4444', dot: '#ef4444' },
  high: { bg: 'rgba(249,115,22,0.15)', text: '#f97316', dot: '#f97316' },
  medium: { bg: 'rgba(234,179,8,0.15)', text: '#eab308', dot: '#eab308' },
  low: { bg: 'rgba(34,197,94,0.15)', text: '#22c55e', dot: '#22c55e' },
};

export const PRIORITY_GANTT_COLOR: Record<Priority, string> = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#6366f1',
  low: '#22c55e',
};

export const STATUS_LABEL: Record<Status, string> = {
  'todo': 'To Do',
  'in-progress': 'In Progress',
  'in-review': 'In Review',
  'done': 'Done',
};

export const STATUS_COLOR: Record<Status, string> = {
  'todo': '#94a3b8',
  'in-progress': '#6366f1',
  'in-review': '#f59e0b',
  'done': '#22c55e',
};

export const STATUS_COLUMN_COLOR: Record<Status, { header: string; border: string }> = {
  'todo': { header: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.3)' },
  'in-progress': { header: 'rgba(99,102,241,0.12)', border: 'rgba(99,102,241,0.3)' },
  'in-review': { header: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)' },
  'done': { header: 'rgba(34,197,94,0.12)', border: 'rgba(34,197,94,0.3)' },
};

export const STATUSES: Status[] = ['todo', 'in-progress', 'in-review', 'done'];
export const PRIORITIES: Priority[] = ['critical', 'high', 'medium', 'low'];
