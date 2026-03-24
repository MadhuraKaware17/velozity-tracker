import { create } from 'zustand';
import { Task, FilterState, SortConfig, ViewType, Status, CollabUser, DragState, Notification, TaskComment } from '../types';
import { INITIAL_TASKS, USERS } from '../data/seed';

interface AppState {
  tasks: Task[];
  view: ViewType;
  filters: FilterState;
  sort: SortConfig;
  dragState: DragState;
  collabUsers: CollabUser[];
  notifications: Notification[];
  selectedTaskId: string | null;
  sidebarOpen: boolean;

  setView: (view: ViewType) => void;
  setFilters: (filters: Partial<FilterState>) => void;
  clearFilters: () => void;
  setSort: (sort: SortConfig) => void;
  moveTask: (taskId: string, newStatus: Status) => void;
  updateTaskStatus: (taskId: string, status: Status) => void;
  updateTaskProgress: (taskId: string, progress: number) => void;
  addComment: (taskId: string, comment: TaskComment) => void;
  setDragState: (state: Partial<DragState>) => void;
  resetDragState: () => void;
  updateCollabUsers: (users: CollabUser[]) => void;
  addNotification: (n: Omit<Notification,'id'|'timestamp'|'read'>) => void;
  markAllRead: () => void;
  selectTask: (id: string | null) => void;
  setSidebarOpen: (open: boolean) => void;
  getFilteredTasks: () => Task[];
  getStats: () => { total: number; done: number; overdue: number; inProgress: number };
}

const DEFAULT_FILTERS: FilterState = {
  statuses: [], priorities: [], assigneeIds: [],
  dueDateFrom: '', dueDateTo: '', search: '',
};

const DEFAULT_DRAG: DragState = {
  draggingTaskId: null, sourceColumn: null, overColumn: null, placeholderHeight: 0,
};

const COLLAB_COLORS  = ['#f43f5e','#3b82f6','#a855f7','#f97316'];
const COLLAB_NAMES   = ['Shreya','Vikram','Pooja','Aditya'];
const COLLAB_ACTIONS: Array<'viewing'|'editing'|'commenting'> = ['viewing','editing','commenting'];

function makeCollabUsers(tasks: Task[]): CollabUser[] {
  const ids = tasks.map(t => t.id);
  return COLLAB_NAMES.slice(0,3).map((name,i) => ({
    id: `collab-${i}`, name, color: COLLAB_COLORS[i],
    initials: name.slice(0,2).toUpperCase(),
    activeTaskId: ids[Math.floor(Math.random()*Math.min(ids.length,20))] || null,
    action: COLLAB_ACTIONS[Math.floor(Math.random()*3)],
  }));
}

export const useStore = create<AppState>((set, get) => ({
  tasks: INITIAL_TASKS,
  view: 'kanban',
  filters: DEFAULT_FILTERS,
  sort: { field: 'dueDate', dir: 'asc' },
  dragState: DEFAULT_DRAG,
  collabUsers: makeCollabUsers(INITIAL_TASKS),
  notifications: [],
  selectedTaskId: null,
  sidebarOpen: false,

  setView: (view) => set({ view }),
  setFilters: (partial) => set((s) => ({ filters: { ...s.filters, ...partial } })),
  clearFilters: () => set({ filters: DEFAULT_FILTERS }),
  setSort: (sort) => set({ sort }),

  moveTask: (taskId, newStatus) => {
    const task = get().tasks.find(t => t.id === taskId);
    if (task && task.status !== newStatus) {
      get().addNotification({ type: 'move', message: `"${task.title.slice(0,30)}..." moved to ${newStatus.replace('-',' ')}`, taskId });
    }
    set((s) => ({ tasks: s.tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t) }));
  },

  updateTaskStatus: (taskId, status) =>
    set((s) => ({ tasks: s.tasks.map(t => t.id === taskId ? { ...t, status } : t) })),

  updateTaskProgress: (taskId, progress) =>
    set((s) => ({ tasks: s.tasks.map(t => t.id === taskId ? { ...t, progress } : t) })),

  addComment: (taskId, comment) =>
    set((s) => ({ tasks: s.tasks.map(t => t.id === taskId ? { ...t, comments: [...t.comments, comment] } : t) })),

  setDragState: (partial) => set((s) => ({ dragState: { ...s.dragState, ...partial } })),
  resetDragState: () => set({ dragState: DEFAULT_DRAG }),
  updateCollabUsers: (users) => set({ collabUsers: users }),

  addNotification: (n) => set((s) => ({
    notifications: [{
      ...n, id: `notif-${Date.now()}-${Math.random()}`,
      timestamp: Date.now(), read: false,
    }, ...s.notifications].slice(0, 20),
  })),

  markAllRead: () => set((s) => ({
    notifications: s.notifications.map(n => ({ ...n, read: true })),
  })),

  selectTask: (id) => set({ selectedTaskId: id, sidebarOpen: id !== null }),
  setSidebarOpen: (open) => set({ sidebarOpen: open, selectedTaskId: open ? get().selectedTaskId : null }),

  getFilteredTasks: () => {
    const { tasks, filters } = get();
    return tasks.filter((task) => {
      if (filters.statuses.length > 0    && !filters.statuses.includes(task.status))       return false;
      if (filters.priorities.length > 0  && !filters.priorities.includes(task.priority))   return false;
      if (filters.assigneeIds.length > 0 && !filters.assigneeIds.includes(task.assigneeId))return false;
      if (filters.dueDateFrom && task.dueDate < filters.dueDateFrom) return false;
      if (filters.dueDateTo   && task.dueDate > filters.dueDateTo)   return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!task.title.toLowerCase().includes(q) && !task.description.toLowerCase().includes(q) && !task.tags.some(t => t.includes(q))) return false;
      }
      return true;
    });
  },

  getStats: () => {
    const tasks = get().tasks;
    const today = new Date().toISOString().split('T')[0];
    return {
      total: tasks.length,
      done: tasks.filter(t => t.status === 'done').length,
      overdue: tasks.filter(t => t.dueDate < today && t.status !== 'done').length,
      inProgress: tasks.filter(t => t.status === 'in-progress').length,
    };
  },
}));
