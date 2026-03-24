import React from 'react';
import { Task } from '../../types';
import { USERS } from '../../data/seed';
import { PRIORITY_COLOR, PRIORITY_LABEL } from '../../utils/constants';
import { formatDueDate } from '../../utils/date';
import { useStore } from '../../store/useStore';

interface Props {
  task: Task;
  onDragStart: (e: React.PointerEvent, task: Task) => void;
  isDragging: boolean;
}

const CalIcon = () => (
  <svg viewBox="0 0 12 12" fill="none">
    <rect x="1" y="2" width="10" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
    <path d="M4 1v2M8 1v2M1 5h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
  </svg>
);

const CommentIcon = () => (
  <svg viewBox="0 0 12 12" fill="none">
    <path d="M1.5 1.5h9a1 1 0 011 1v5a1 1 0 01-1 1H4l-3 2V2.5a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.2"/>
  </svg>
);

export const TaskCard: React.FC<Props> = ({ task, onDragStart, isDragging }) => {
  const { collabUsers, selectTask } = useStore();
  const assignee = USERS.find(u => u.id === task.assigneeId);
  const { label, isOverdue, isDueToday } = formatDueDate(task.dueDate);
  const pc = PRIORITY_COLOR[task.priority];
  const collabOnCard = collabUsers.filter(u => u.activeTaskId === task.id);

  const handleOpenDetail = (e: React.MouseEvent) => {
    e.stopPropagation();
    selectTask(task.id);
  };

  return (
    <div
      className={`task-card pri-${task.priority}${isDragging ? ' dragging' : ''}`}
      onPointerDown={(e) => onDragStart(e, task)}
    >
      {/* Collab indicators */}
      {collabOnCard.length > 0 && (
        <div className="card-collab">
          {collabOnCard.slice(0, 2).map(u => (
            <div
              key={u.id}
              className="card-collab-av"
              style={{ background: u.color }}
              title={`${u.name} is ${u.action}`}
            >
              {u.initials}
            </div>
          ))}
          {collabOnCard.length > 2 && (
            <div className="card-collab-ov">+{collabOnCard.length - 2}</div>
          )}
        </div>
      )}

      <div className="task-card-top">
        <span
          className="task-card-title"
          onClick={handleOpenDetail}
          style={{ cursor: 'pointer' }}
        >
          {task.title}
        </span>
        <span className="priority-badge" style={{ background: pc.bg, color: pc.text }}>
          <span className="priority-dot" style={{ background: pc.dot }} />
          {PRIORITY_LABEL[task.priority]}
        </span>
      </div>

      <div className="task-card-meta">
        <span className={`task-due${isOverdue ? ' overdue' : isDueToday ? ' due-today' : ''}`}>
          <CalIcon />
          {label}
        </span>
        {assignee && (
          <div className="task-assignee" style={{ background: assignee.color }} title={assignee.name}>
            {assignee.initials}
          </div>
        )}
      </div>

      {/* Progress bar */}
      {task.progress > 0 && (
        <div className="card-progress">
          <div className="card-progress-fill" style={{ width: `${task.progress}%` }} />
        </div>
      )}

      {/* Tags */}
      {task.tags.length > 0 && (
        <div style={{ display: 'flex', gap: 3, marginTop: 7, flexWrap: 'wrap' }}>
          {task.tags.slice(0, 2).map(tag => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>
      )}

      {/* Action row */}
      <div className="card-actions">
        <span className="card-comments">
          <CommentIcon />
          {task.comments.length}
        </span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          {task.progress}%
        </span>
        <button
          className="card-detail-btn"
          onClick={handleOpenDetail}
          onPointerDown={e => e.stopPropagation()}
        >
          Details →
        </button>
      </div>
    </div>
  );
};
