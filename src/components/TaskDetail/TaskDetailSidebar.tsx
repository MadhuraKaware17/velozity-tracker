import React, { useState } from 'react';
import { useStore } from '../../store/useStore';
import { USERS } from '../../data/seed';
import { PRIORITY_COLOR, PRIORITY_LABEL, STATUS_COLOR, STATUS_LABEL, STATUSES } from '../../utils/constants';
import { formatDueDate } from '../../utils/date';
import { TaskComment } from '../../types';

const CloseIcon = () => (
  <svg viewBox="0 0 12 12" fill="none">
    <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
  </svg>
);

export const TaskDetailSidebar: React.FC = () => {
  const { tasks, selectedTaskId, sidebarOpen, setSidebarOpen, selectTask, updateTaskProgress, addComment, updateTaskStatus } = useStore();
  const [commentText, setCommentText] = useState('');

  if (!sidebarOpen || !selectedTaskId) return null;
  const task = tasks.find(t => t.id === selectedTaskId);
  if (!task) return null;

  const assignee = USERS.find(u => u.id === task.assigneeId);
  const pc = PRIORITY_COLOR[task.priority];
  const { label, isOverdue, isDueToday } = formatDueDate(task.dueDate);

  const handleClose = () => { setSidebarOpen(false); selectTask(null); };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    updateTaskProgress(task.id, Math.max(0, Math.min(100, pct)));
  };

  const handleAddComment = () => {
    if (!commentText.trim()) return;
    const comment: TaskComment = {
      id: `c-${Date.now()}`,
      authorId: USERS[0].id,
      text: commentText.trim(),
      createdAt: new Date().toISOString().split('T')[0],
    };
    addComment(task.id, comment);
    setCommentText('');
  };

  const progressSteps = [0, 25, 50, 75, 100];

  return (
    <>
      <div className="sidebar-overlay" onClick={handleClose} />
      <div className="sidebar">
        <div className="sidebar-header">
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span
                className="priority-badge"
                style={{ background: pc.bg, color: pc.text }}
              >
                <span className="priority-dot" style={{ background: pc.dot }} />
                {PRIORITY_LABEL[task.priority]}
              </span>
              <span style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '2px 8px', borderRadius: 20,
                background: STATUS_COLOR[task.status] + '20',
                border: `1px solid ${STATUS_COLOR[task.status]}40`,
                fontSize: 10, fontWeight: 600, color: STATUS_COLOR[task.status],
              }}>
                <span className="status-dot" style={{ background: STATUS_COLOR[task.status] }} />
                {STATUS_LABEL[task.status]}
              </span>
            </div>
            <div className="sidebar-title">{task.title}</div>
          </div>
          <button className="sidebar-close" onClick={handleClose}><CloseIcon /></button>
        </div>

        <div className="sidebar-body">

          {/* Description */}
          <div className="sidebar-section">
            <div className="sidebar-section-label">Description</div>
            <div className="sidebar-desc">{task.description}</div>
          </div>

          {/* Progress */}
          <div className="sidebar-section">
            <div className="sidebar-section-label">Progress</div>
            <div className="progress-wrap">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="progress-pct">{task.progress}%</span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {task.loggedHours}h / {task.estimatedHours}h logged
                </span>
              </div>
              <div className="progress-track" onClick={handleProgressClick}>
                <div className="progress-fill-bar" style={{ width: `${task.progress}%` }} />
              </div>
              <div className="progress-steps">
                {progressSteps.map(step => (
                  <button
                    key={step}
                    className={`progress-step${task.progress === step ? ' active' : ''}`}
                    onClick={() => updateTaskProgress(task.id, step)}
                  >
                    {step}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Meta grid */}
          <div className="sidebar-section">
            <div className="sidebar-section-label">Details</div>
            <div className="sidebar-meta-grid">
              <div className="sidebar-meta-item">
                <span className="sidebar-meta-key">Assignee</span>
                <span className="sidebar-meta-val" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {assignee && (
                    <span className="task-assignee" style={{ background: assignee.color, width: 20, height: 20, fontSize: 8 }}>
                      {assignee.initials}
                    </span>
                  )}
                  {assignee?.name ?? '—'}
                </span>
              </div>
              <div className="sidebar-meta-item">
                <span className="sidebar-meta-key">Due Date</span>
                <span className={`sidebar-meta-val${isOverdue ? ' task-due overdue' : isDueToday ? ' task-due due-today' : ''}`}>
                  {label}
                </span>
              </div>
              <div className="sidebar-meta-item">
                <span className="sidebar-meta-key">Start Date</span>
                <span className="sidebar-meta-val">{task.startDate ?? '—'}</span>
              </div>
              <div className="sidebar-meta-item">
                <span className="sidebar-meta-key">Created</span>
                <span className="sidebar-meta-val">{task.createdAt}</span>
              </div>
            </div>
          </div>

          {/* Change status */}
          <div className="sidebar-section">
            <div className="sidebar-section-label">Change Status</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {STATUSES.map(s => (
                <button
                  key={s}
                  onClick={() => updateTaskStatus(task.id, s)}
                  style={{
                    padding: '5px 12px',
                    borderRadius: 20,
                    border: `1px solid ${task.status === s ? STATUS_COLOR[s] : 'var(--border)'}`,
                    background: task.status === s ? STATUS_COLOR[s] + '20' : 'var(--bg-2)',
                    color: task.status === s ? STATUS_COLOR[s] : 'var(--text-muted)',
                    fontSize: 11, fontWeight: 600, cursor: 'pointer',
                    transition: 'all 0.18s',
                    fontFamily: 'var(--font-b)',
                  }}
                >
                  {STATUS_LABEL[s]}
                </button>
              ))}
            </div>
          </div>

          {/* Tags */}
          {task.tags.length > 0 && (
            <div className="sidebar-section">
              <div className="sidebar-section-label">Tags</div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {task.tags.map(tag => (
                  <span key={tag} className="tag" style={{ padding: '3px 10px', fontSize: 11 }}>{tag}</span>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="sidebar-section">
            <div className="sidebar-section-label">Comments ({task.comments.length})</div>
            {task.comments.length > 0 && (
              <div className="comments-list">
                {task.comments.map(c => {
                  const author = USERS.find(u => u.id === c.authorId);
                  return (
                    <div key={c.id} className="comment-item">
                      <div className="comment-header">
                        {author && (
                          <div className="comment-avatar" style={{ background: author.color }}>
                            {author.initials}
                          </div>
                        )}
                        <span className="comment-author">{author?.name}</span>
                        <span className="comment-time">{c.createdAt}</span>
                      </div>
                      <div className="comment-text">{c.text}</div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="comment-input-wrap">
              <textarea
                className="comment-input"
                placeholder="Add a comment…"
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAddComment(); }}
              />
              <button className="comment-submit" onClick={handleAddComment}>Post</button>
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>⌘+Enter to post</span>
          </div>

        </div>
      </div>
    </>
  );
};
