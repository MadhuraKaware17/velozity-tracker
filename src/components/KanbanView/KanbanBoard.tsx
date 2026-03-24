import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Task, Status } from '../../types';
import { useStore } from '../../store/useStore';
import { TaskCard } from './TaskCard';
import { STATUSES, STATUS_LABEL, STATUS_COLOR, STATUS_COLUMN_COLOR, PRIORITY_COLOR, PRIORITY_LABEL } from '../../utils/constants';
import ReactDOM from 'react-dom';
import { USERS } from '../../data/seed';
import { formatDueDate } from '../../utils/date';

// Ghost card rendered via portal at cursor position
const GhostCard: React.FC<{ task: Task; x: number; y: number; width: number }> = ({ task, x, y, width }) => {
  const assignee = USERS.find(u => u.id === task.assigneeId);
  const pc = PRIORITY_COLOR[task.priority];
  const { label, isOverdue, isDueToday } = formatDueDate(task.dueDate);

  return ReactDOM.createPortal(
    <div
      className="drag-ghost task-card"
      style={{
        left: x,
        top: y,
        width,
        transform: 'rotate(2deg) scale(1.03) translate(-50%, -50%)',
        pointerEvents: 'none',
        background: 'var(--bg-card)',
        border: '1px solid var(--accent)',
        position: 'fixed',
        zIndex: 9999,
      }}
    >
      <div className="task-card-top">
        <span className="task-card-title">{task.title}</span>
        <span className="priority-badge" style={{ background: pc.bg, color: pc.text }}>
          <span className="priority-dot" style={{ background: pc.dot }} />
          {PRIORITY_LABEL[task.priority]}
        </span>
      </div>
      <div className="task-card-meta">
        <span className={`task-due${isOverdue ? ' overdue' : isDueToday ? ' due-today' : ''}`}>
          {label}
        </span>
        {assignee && (
          <div className="task-assignee" style={{ background: assignee.color }}>
            {assignee.initials}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

// A single kanban column
const KanbanColumn: React.FC<{
  status: Status;
  tasks: Task[];
  draggingTaskId: string | null;
  isOver: boolean;
  placeholderHeight: number;
  onDragStart: (e: React.PointerEvent, task: Task) => void;
  onDragOver: (status: Status) => void;
  columnRef: (el: HTMLDivElement | null) => void;
}> = ({ status, tasks, draggingTaskId, isOver, placeholderHeight, onDragStart, onDragOver, columnRef }) => {
  const colors = STATUS_COLUMN_COLOR[status];
  const avgProgress = tasks.length > 0
    ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length)
    : 0;

  return (
    <div
      ref={columnRef}
      className={`kanban-col${isOver ? ' drag-over' : ''}`}
      onPointerEnter={() => draggingTaskId && onDragOver(status)}
    >
      <div className="col-header" style={{ background: colors.header }}>
        <div className="col-title-wrap">
          <span className="col-dot" style={{ background: STATUS_COLOR[status] }} />
          <span className="col-title">{STATUS_LABEL[status]}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {tasks.length > 0 && (
            <span style={{ fontSize: 10, color: STATUS_COLOR[status], fontWeight: 600, opacity: 0.8 }}>
              {avgProgress}%
            </span>
          )}
          <span className="col-count">{tasks.length}</span>
        </div>
      </div>
      {/* Column progress bar */}
      <div className="col-progress-bar">
        <div
          className="col-progress-fill"
          style={{ width: `${avgProgress}%`, background: STATUS_COLOR[status] }}
        />
      </div>
      <div className="col-body">
        {tasks.length === 0 && !isOver ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              {status === 'done' ? '✅' : status === 'todo' ? '📋' : status === 'in-progress' ? '⚡' : '🔍'}
            </div>
            <div className="empty-state-title">
              {status === 'done' ? 'No completed tasks' : `Nothing ${STATUS_LABEL[status].toLowerCase()}`}
            </div>
            <div className="empty-state-desc">
              {status === 'todo'
                ? 'Drag tasks here or apply filters'
                : `No tasks in ${STATUS_LABEL[status]} yet`}
            </div>
          </div>
        ) : (
          tasks.map((task) => (
            task.id === draggingTaskId ? (
              <div
                key={task.id}
                className="drag-placeholder"
                style={{ height: placeholderHeight || 90 }}
              />
            ) : (
              <TaskCard
                key={task.id}
                task={task}
                onDragStart={onDragStart}
                isDragging={false}
              />
            )
          ))
        )}
        {/* Show placeholder at bottom of over column if task not already there */}
        {isOver && draggingTaskId && !tasks.find(t => t.id === draggingTaskId) && (
          <div
            className="drag-placeholder"
            style={{ height: placeholderHeight || 90 }}
          />
        )}
      </div>
    </div>
  );
};

export const KanbanBoard: React.FC = () => {
  const { getFilteredTasks, moveTask } = useStore();
  const filteredTasks = getFilteredTasks();

  const [draggingTask, setDraggingTask] = useState<Task | null>(null);
  const [overColumn, setOverColumn] = useState<Status | null>(null);
  const [ghostPos, setGhostPos] = useState({ x: 0, y: 0 });
  const [ghostWidth, setGhostWidth] = useState(240);
  const [placeholderH, setPlaceholderH] = useState(90);
  const [snapBack, setSnapBack] = useState(false);

  const columnRefs = useRef<Partial<Record<Status, HTMLDivElement>>>({});
  const originalColumn = useRef<Status | null>(null);
  const isDragging = useRef(false);
  const cardRef = useRef<HTMLElement | null>(null);

  const setColRef = useCallback((status: Status) => (el: HTMLDivElement | null) => {
    if (el) columnRefs.current[status] = el;
  }, []);

  const handleDragStart = useCallback((e: React.PointerEvent, task: Task) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    cardRef.current = target;
    const rect = target.getBoundingClientRect();
    setPlaceholderH(rect.height);
    setGhostWidth(rect.width);
    setGhostPos({ x: e.clientX, y: e.clientY });
    setDraggingTask(task);
    setOverColumn(task.status);
    originalColumn.current = task.status;
    isDragging.current = true;
    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
  }, []);

  useEffect(() => {
    if (!draggingTask) return;

    const handleMove = (e: PointerEvent | TouchEvent) => {
      if (!isDragging.current) return;
      let clientX: number, clientY: number;
      if ('touches' in e) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      } else {
        clientX = (e as PointerEvent).clientX;
        clientY = (e as PointerEvent).clientY;
      }
      setGhostPos({ x: clientX, y: clientY });

      // Detect over which column
      let foundCol: Status | null = null;
      for (const status of STATUSES) {
        const col = columnRefs.current[status];
        if (!col) continue;
        const rect = col.getBoundingClientRect();
        if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
          foundCol = status;
          break;
        }
      }
      setOverColumn(foundCol);
    };

    const handleEnd = (e: PointerEvent | TouchEvent) => {
      if (!isDragging.current) return;
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      if (overColumn && overColumn !== null) {
        moveTask(draggingTask.id, overColumn);
      } else {
        // Snap back animation - just restore (no movement since ghost is CSS-only)
        setSnapBack(true);
        setTimeout(() => setSnapBack(false), 400);
      }

      setDraggingTask(null);
      setOverColumn(null);
    };

    window.addEventListener('pointermove', handleMove as EventListener);
    window.addEventListener('pointerup', handleEnd as EventListener);
    window.addEventListener('touchmove', handleMove as EventListener, { passive: false });
    window.addEventListener('touchend', handleEnd as EventListener);

    return () => {
      window.removeEventListener('pointermove', handleMove as EventListener);
      window.removeEventListener('pointerup', handleEnd as EventListener);
      window.removeEventListener('touchmove', handleMove as EventListener);
      window.removeEventListener('touchend', handleEnd as EventListener);
    };
  }, [draggingTask, overColumn, moveTask]);

  // Group tasks by status
  const byStatus = STATUSES.reduce((acc, s) => {
    acc[s] = filteredTasks.filter(t => t.status === s);
    return acc;
  }, {} as Record<Status, Task[]>);

  return (
    <div className="kanban view-enter">
      {STATUSES.map(status => (
        <KanbanColumn
          key={status}
          status={status}
          tasks={byStatus[status]}
          draggingTaskId={draggingTask?.id ?? null}
          isOver={overColumn === status}
          placeholderHeight={placeholderH}
          onDragStart={handleDragStart}
          onDragOver={setOverColumn}
          columnRef={setColRef(status)}
        />
      ))}

      {draggingTask && (
        <GhostCard
          task={draggingTask}
          x={ghostPos.x}
          y={ghostPos.y}
          width={ghostWidth}
        />
      )}
    </div>
  );
};
