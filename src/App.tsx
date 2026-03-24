import React, { useState, useEffect } from 'react';
import { useStore } from './store/useStore';
import { useURLState } from './hooks/useURLState';
import { useCollabSimulation } from './hooks/useCollabSimulation';
import { CollabBar } from './components/Collaboration/CollabBar';
import { FilterBar } from './components/Filters/FilterBar';
import { KanbanBoard } from './components/KanbanView/KanbanBoard';
import { ListView } from './components/ListView/ListView';
import { TimelineView } from './components/TimelineView/TimelineView';
import { TaskDetailSidebar } from './components/TaskDetail/TaskDetailSidebar';
import { AnalyticsBar } from './components/Analytics/AnalyticsBar';
import { NotificationPanel } from './components/Notifications/NotificationPanel';

// ── Icons ──
const KanbanIcon = () => (
  <svg viewBox="0 0 16 16" fill="none">
    <rect x="1" y="1" width="4" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
    <rect x="6" y="1" width="4" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
    <rect x="11" y="1" width="4" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.3"/>
  </svg>
);
const ListIcon = () => (
  <svg viewBox="0 0 16 16" fill="none">
    <path d="M1 4h14M1 8h14M1 12h14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>
);
const TimelineIcon = () => (
  <svg viewBox="0 0 16 16" fill="none">
    <rect x="1" y="3" width="6" height="3" rx="1" stroke="currentColor" strokeWidth="1.3"/>
    <rect x="5" y="7" width="9" height="3" rx="1" stroke="currentColor" strokeWidth="1.3"/>
    <rect x="2" y="11" width="5" height="3" rx="1" stroke="currentColor" strokeWidth="1.3"/>
  </svg>
);
const BellIcon = () => (
  <svg viewBox="0 0 16 16" fill="none">
    <path d="M8 1a5 5 0 00-5 5v3l-1.5 2h13L13 9V6a5 5 0 00-5-5z" stroke="currentColor" strokeWidth="1.3"/>
    <path d="M6.5 13a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.3"/>
  </svg>
);
const SearchIcon = () => (
  <svg viewBox="0 0 14 14" fill="none">
    <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3"/>
    <path d="M9.5 9.5L13 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
  </svg>
);
const LogoMark = () => (
  <svg viewBox="0 0 20 20" fill="none" width="16" height="16">
    <path d="M3 10L8 15L17 5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const App: React.FC = () => {
  const { view, setView, notifications, filters, setFilters, getStats } = useStore();
  const { hasActiveFilters } = useURLState();
  const [showNotif, setShowNotif] = useState(false);
  useCollabSimulation();

  const unreadCount = notifications.filter(n => !n.read).length;
  const stats = getStats();

  // Global keyboard shortcut: Cmd/Ctrl+K focuses search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        (document.querySelector('.header-search input') as HTMLInputElement)?.focus();
      }
      if (e.key === 'Escape') setShowNotif(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="app">

      {/* ── HEADER ── */}
      <header className="header">
        {/* Brand */}
        <div className="header-brand">
          <div className="header-logo"><LogoMark /></div>
          <div>
            <div className="header-title">Velozity</div>
          </div>
          <span className="header-badge">Beta</span>
        </div>

        {/* Search */}
        <div className="header-search">
          <SearchIcon />
          <input
            type="text"
            placeholder="Search tasks…"
            value={filters.search}
            onChange={e => setFilters({ search: e.target.value })}
          />
          {!filters.search && <span className="search-shortcut">⌘K</span>}
        </div>

        {/* View switcher */}
        <div className="view-switcher">
          <button className={`view-btn${view === 'kanban' ? ' active' : ''}`} onClick={() => setView('kanban')}>
            <KanbanIcon /> Kanban
          </button>
          <button className={`view-btn${view === 'list' ? ' active' : ''}`} onClick={() => setView('list')}>
            <ListIcon /> List
          </button>
          <button className={`view-btn${view === 'timeline' ? ' active' : ''}`} onClick={() => setView('timeline')}>
            <TimelineIcon /> Timeline
          </button>
        </div>

        {/* Right actions */}
        <div className="header-actions">
          {/* Live stats */}
          <div className="stats-strip">
            <div className="stat-item">
              <span className="stat-num" style={{ color: 'var(--accent)' }}>{stats.total}</span>
              <span className="stat-label">Total</span>
            </div>
            <div className="stat-item">
              <span className="stat-num" style={{ color: '#22c55e' }}>{stats.done}</span>
              <span className="stat-label">Done</span>
            </div>
            <div className="stat-item">
              <span className="stat-num" style={{ color: 'var(--danger)' }}>{stats.overdue}</span>
              <span className="stat-label">Overdue</span>
            </div>
            <div className="stat-item" style={{ borderRight: 'none' }}>
              <span className="stat-num" style={{ color: '#6366f1' }}>{stats.inProgress}</span>
              <span className="stat-label">Active</span>
            </div>
          </div>

          {/* Notification bell */}
          <div style={{ position: 'relative' }}>
            <button className="notif-btn" onClick={() => setShowNotif(s => !s)}>
              <BellIcon />
              {unreadCount > 0 && <span className="notif-dot" />}
            </button>
            {showNotif && <NotificationPanel onClose={() => setShowNotif(false)} />}
          </div>

          {/* Collab bar */}
          <CollabBar />
        </div>
      </header>

      {/* ── ANALYTICS BAR ── */}
      <AnalyticsBar />

      {/* ── FILTER BAR ── */}
      <FilterBar hasActiveFilters={hasActiveFilters} />

      {/* ── MAIN CONTENT ── */}
      <main className="main">
        <div className="view-content">
          {view === 'kanban'   && <KanbanBoard   key="kanban" />}
          {view === 'list'     && <ListView       key="list" />}
          {view === 'timeline' && <TimelineView   key="timeline" />}
        </div>
      </main>

      {/* ── TASK DETAIL SIDEBAR ── */}
      <TaskDetailSidebar />
    </div>
  );
};

export default App;
