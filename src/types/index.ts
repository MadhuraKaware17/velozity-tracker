export type Priority = 'critical' | 'high' | 'medium' | 'low';
export type Status = 'todo' | 'in-progress' | 'in-review' | 'done';

export interface User {
  id: string;
  name: string;
  color: string;
  initials: string;
}

export interface TaskComment {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assigneeId: string;
  startDate: string | null;
  dueDate: string;
  tags: string[];
  createdAt: string;
  comments: TaskComment[];
  progress: number;
  estimatedHours: number;
  loggedHours: number;
}

export type ViewType = 'kanban' | 'list' | 'timeline';
export type SortField = 'title' | 'priority' | 'dueDate' | 'status';
export type SortDir = 'asc' | 'desc';

export interface SortConfig {
  field: SortField;
  dir: SortDir;
}

export interface FilterState {
  statuses: Status[];
  priorities: Priority[];
  assigneeIds: string[];
  dueDateFrom: string;
  dueDateTo: string;
  search: string;
}

export interface CollabUser {
  id: string;
  name: string;
  color: string;
  initials: string;
  activeTaskId: string | null;
  action: 'viewing' | 'editing' | 'commenting';
}

export interface DragState {
  draggingTaskId: string | null;
  sourceColumn: Status | null;
  overColumn: Status | null;
  placeholderHeight: number;
}

export interface Notification {
  id: string;
  type: 'move' | 'comment' | 'overdue' | 'collab';
  message: string;
  taskId?: string;
  timestamp: number;
  read: boolean;
}
