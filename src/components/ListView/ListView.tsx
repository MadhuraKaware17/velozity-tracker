import React, { useState, useRef, useEffect, useCallback, useMemo, useLayoutEffect } from 'react';
import ReactDOM from 'react-dom';
import { Task, SortField, SortDir, Status } from '../../types';
import { useStore } from '../../store/useStore';
import { USERS } from '../../data/seed';
import {
  PRIORITY_COLOR, PRIORITY_LABEL, PRIORITY_ORDER,
  STATUS_LABEL, STATUS_COLOR, STATUSES,
} from '../../utils/constants';
import { formatDueDate } from '../../utils/date';

const ROW_HEIGHT = 48;
const BUFFER = 5;

// ── Portal status dropdown ──────────────────────────────────────────────
const StatusDropdown: React.FC<{ taskId: string; current: Status }> = ({ taskId, current }) => {
  const { updateTaskStatus } = useStore();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const calcPos = useCallback(() => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    setPos({ top: r.bottom + window.scrollY + 4, left: r.left + window.scrollX });
  }, []);

  useLayoutEffect(() => { if (open) calcPos(); }, [open, calcPos]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (btnRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const id = setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => { clearTimeout(id); document.removeEventListener('mousedown', handler); };
  }, [open]);

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        ref={btnRef}
        className="status-select-trigger"
        onClick={e => { e.stopPropagation(); setOpen(o => !o); }}
      >
        <span className="status-dot" style={{ background: STATUS_COLOR[current] }} />
        <span style={{ fontSize: 11, fontWeight: 600 }}>{STATUS_LABEL[current]}</span>
        <svg viewBox="0 0 8 5" fill="none" style={{ width: 8, marginLeft: 2, flexShrink: 0 }}>
          <path d="M1 1l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </button>

      {open && pos && ReactDOM.createPortal(
        <div style={{
          position: 'absolute', top: pos.top, left: pos.left,
          minWidth: 150, zIndex: 99999,
          background: 'var(--bg-2)', border: '1px solid var(--border-act)',
          borderRadius: 'var(--r-sm)', padding: '4px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
          animation: 'dropIn 0.14s ease',
        }}>
          {STATUSES.map(s => (
            <div
              key={s}
              className="status-option"
              onClick={e => { e.stopPropagation(); updateTaskStatus(taskId, s); setOpen(false); }}
            >
              <span className="status-dot" style={{ background: STATUS_COLOR[s] }} />
              {STATUS_LABEL[s]}
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
};

// Sort arrow
const SortArrow: React.FC<{ active: boolean; dir: SortDir }> = ({ active, dir }) => (
  <div className={`sort-indicator${active ? ' active' : ''}`}>
    <svg viewBox="0 0 8 5" fill="none" style={{ opacity: dir === 'asc' && active ? 1 : 0.3 }}>
      <path d="M1 4L4 1l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
    <svg viewBox="0 0 8 5" fill="none" style={{ opacity: dir === 'desc' && active ? 1 : 0.3 }}>
      <path d="M1 1l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  </div>
);

// A single list row
const ListRow: React.FC<{ task: Task; style: React.CSSProperties }> = ({ task, style }) => {
  const assignee = USERS.find(u => u.id === task.assigneeId);
  const pc = PRIORITY_COLOR[task.priority];
  const { label, isOverdue, isDueToday } = formatDueDate(task.dueDate);
  const { selectTask } = useStore();

  return (
    <div className="list-row" style={style} onClick={() => selectTask(task.id)}>
      <div className="list-td">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {assignee && (
            <div className="task-assignee" style={{ background: assignee.color, width: 26, height: 26, fontSize: 10 }}>
              {assignee.initials}
            </div>
          )}
          <span className="list-title">{task.title}</span>
        </div>
      </div>
      <div className="list-td">
        <StatusDropdown taskId={task.id} current={task.status} />
      </div>
      <div className="list-td">
        <span className="priority-badge" style={{ background: pc.bg, color: pc.text }}>
          <span className="priority-dot" style={{ background: pc.dot }} />
          {PRIORITY_LABEL[task.priority]}
        </span>
      </div>
      <div className="list-td">
        <span className={`task-due${isOverdue ? ' overdue' : isDueToday ? ' due-today' : ''}`}>
          {label}
        </span>
      </div>
      <div className="list-td">
        {assignee && (
          <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>{assignee.name}</span>
        )}
      </div>
      <div className="list-td">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{task.progress}%</span>
          </div>
          <div style={{ height: 4, background: 'var(--bg-3)', borderRadius: 2, overflow: 'hidden', width: 60 }}>
            <div style={{
              width: `${task.progress}%`, height: '100%', borderRadius: 2,
              background: task.progress === 100 ? '#22c55e' : 'linear-gradient(90deg, var(--accent), var(--accent-2))',
              transition: 'width 0.3s ease',
            }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export const ListView: React.FC = () => {
  const { getFilteredTasks, sort, setSort, clearFilters } = useStore();
  const filtered = getFilteredTasks();

  // Sort
  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let cmp = 0;
      if (sort.field === 'title') cmp = a.title.localeCompare(b.title);
      else if (sort.field === 'priority') cmp = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
      else if (sort.field === 'dueDate') cmp = a.dueDate.localeCompare(b.dueDate);
      else if (sort.field === 'status') cmp = a.status.localeCompare(b.status);
      return sort.dir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [filtered, sort]);

  const toggleSort = (field: SortField) => {
    setSort(sort.field === field
      ? { field, dir: sort.dir === 'asc' ? 'desc' : 'asc' }
      : { field, dir: 'asc' }
    );
  };

  // Virtual scrolling
  const outerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(500);

  useEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setContainerHeight(el.clientHeight));
    ro.observe(el);
    setContainerHeight(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  const totalHeight = sorted.length * ROW_HEIGHT;
  const startIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER);
  const visibleCount = Math.ceil(containerHeight / ROW_HEIGHT) + BUFFER * 2;
  const endIdx = Math.min(sorted.length, startIdx + visibleCount);
  const visibleTasks = sorted.slice(startIdx, endIdx);
  const offsetY = startIdx * ROW_HEIGHT;

  const th = (field: SortField, label: string) => (
    <div
      className={`list-th${sort.field === field ? ' active' : ''}`}
      onClick={() => toggleSort(field)}
    >
      {label}
      <SortArrow active={sort.field === field} dir={sort.dir} />
    </div>
  );

  if (sorted.length === 0) {
    return (
      <div className="list-view view-enter">
        <div className="list-header">
          {th('title', 'Task')}
          <div className="list-th">Status</div>
          {th('priority', 'Priority')}
          {th('dueDate', 'Due Date')}
          <div className="list-th">Assignee</div>
          <div className="list-th">Progress</div>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <div className="empty-state-title">No tasks match your filters</div>
            <div className="empty-state-desc">Try adjusting or clearing your active filters</div>
            <button className="empty-state-cta" onClick={clearFilters}>Clear filters</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="list-view view-enter">
      {/* Header */}
      <div className="list-header">
        {th('title', 'Task')}
        <div className="list-th">Status</div>
        {th('priority', 'Priority')}
        {th('dueDate', 'Due Date')}
        <div className="list-th">Assignee</div>
        <div className="list-th">Progress</div>
      </div>

      {/* Row count indicator */}
      <div style={{
        padding: '6px 24px',
        fontSize: 11,
        color: 'var(--text-muted)',
        borderBottom: '1px solid var(--border)',
        background: 'var(--bg-1)',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 6,
      }}>
        <span style={{ color: 'var(--accent)', fontWeight: 600 }}>{sorted.length}</span> tasks
        <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>
          (showing rows {startIdx + 1}–{Math.min(endIdx, sorted.length)} of {sorted.length})
        </span>
      </div>

      {/* Virtual scroll area */}
      <div
        className="list-table-wrap"
        style={{ flex: 1, overflow: 'hidden', position: 'relative' }}
      >
        <div
          ref={outerRef}
          className="virtual-scroll-outer"
          style={{ height: '100%', overflowY: 'auto' }}
          onScroll={handleScroll}
        >
          {/* Total height spacer */}
          <div style={{ height: totalHeight, position: 'relative' }}>
            {/* Visible rows positioned absolutely */}
            <div style={{ position: 'absolute', top: offsetY, left: 0, right: 0 }}>
              {visibleTasks.map((task) => (
                <ListRow
                  key={task.id}
                  task={task}
                  style={{ height: ROW_HEIGHT }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
