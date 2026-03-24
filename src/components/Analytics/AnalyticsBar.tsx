import React, { useMemo } from 'react';
import { useStore } from '../../store/useStore';
import { PRIORITY_ORDER } from '../../utils/constants';

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const max = Math.max(...values, 1);
  return (
    <div className="sparkline">
      {values.map((v, i) => (
        <div
          key={i}
          className="spark-bar"
          style={{ height: `${Math.round((v / max) * 100)}%`, background: color }}
        />
      ))}
    </div>
  );
}

export const AnalyticsBar: React.FC = () => {
  const { tasks, getFilteredTasks } = useStore();
  const filtered = getFilteredTasks();

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'done').length;
    const overdue = tasks.filter(t => t.dueDate < today && t.status !== 'done').length;
    const inProgress = tasks.filter(t => t.status === 'in-progress').length;
    const completion = Math.round((done / total) * 100);
    const critical = tasks.filter(t => t.priority === 'critical' && t.status !== 'done').length;
    const avgProgress = Math.round(tasks.reduce((s, t) => s + t.progress, 0) / total);

    // Sparkline: tasks per status bucket (randomised but stable)
    const statusSpark = [
      tasks.filter(t => t.status === 'todo').length,
      tasks.filter(t => t.status === 'in-progress').length,
      tasks.filter(t => t.status === 'in-review').length,
      tasks.filter(t => t.status === 'done').length,
    ];

    // Last 7 days overdue trend (simulated)
    const overdueSpark = [12, 15, 11, 18, overdue - 3, overdue - 1, overdue];

    return { total, done, overdue, inProgress, completion, critical, avgProgress, statusSpark, overdueSpark, filtered: filtered.length };
  }, [tasks, filtered]);

  return (
    <div className="analytics-bar">
      <div className="analytics-card">
        <div className="analytics-icon" style={{ background: 'rgba(99,102,241,0.12)' }}>📋</div>
        <div className="analytics-info">
          <span className="analytics-num" style={{ color: 'var(--accent)' }}>{stats.total}</span>
          <span className="analytics-desc">Total Tasks</span>
        </div>
        <Sparkline values={stats.statusSpark} color="var(--accent)" />
      </div>

      <div className="analytics-card">
        <div className="analytics-icon" style={{ background: 'rgba(34,197,94,0.12)' }}>✅</div>
        <div className="analytics-info">
          <span className="analytics-num" style={{ color: '#22c55e' }}>{stats.completion}%</span>
          <span className="analytics-desc">Completion</span>
        </div>
        <div style={{ width: 48, height: 24, position: 'relative' }}>
          <svg viewBox="0 0 48 24" style={{ width: 48, height: 24 }}>
            <circle cx="24" cy="24" r="16" fill="none" stroke="rgba(34,197,94,0.15)" strokeWidth="4"/>
            <circle cx="24" cy="24" r="16" fill="none" stroke="#22c55e" strokeWidth="4"
              strokeDasharray={`${stats.completion} 100`}
              strokeLinecap="round"
              transform="rotate(-90 24 24)"
              style={{ transition: 'stroke-dasharray 0.6s ease' }}
            />
          </svg>
        </div>
      </div>

      <div className="analytics-card">
        <div className="analytics-icon" style={{ background: 'rgba(239,68,68,0.12)' }}>🔥</div>
        <div className="analytics-info">
          <span className="analytics-num" style={{ color: 'var(--danger)' }}>{stats.overdue}</span>
          <span className="analytics-desc">Overdue</span>
        </div>
        <Sparkline values={stats.overdueSpark} color="var(--danger)" />
      </div>

      <div className="analytics-card">
        <div className="analytics-icon" style={{ background: 'rgba(99,102,241,0.12)' }}>⚡</div>
        <div className="analytics-info">
          <span className="analytics-num" style={{ color: '#6366f1' }}>{stats.inProgress}</span>
          <span className="analytics-desc">In Progress</span>
        </div>
      </div>

      <div className="analytics-card">
        <div className="analytics-icon" style={{ background: 'rgba(239,68,68,0.12)' }}>🚨</div>
        <div className="analytics-info">
          <span className="analytics-num" style={{ color: 'var(--danger)' }}>{stats.critical}</span>
          <span className="analytics-desc">Critical Open</span>
        </div>
      </div>

      <div className="analytics-card">
        <div className="analytics-icon" style={{ background: 'rgba(168,85,247,0.12)' }}>📊</div>
        <div className="analytics-info">
          <span className="analytics-num" style={{ color: 'var(--accent-2)' }}>{stats.avgProgress}%</span>
          <span className="analytics-desc">Avg Progress</span>
        </div>
        <div style={{
          width: 48, height: 6, background: 'var(--bg-3)',
          borderRadius: 3, overflow: 'hidden', alignSelf: 'center',
        }}>
          <div style={{
            width: `${stats.avgProgress}%`, height: '100%',
            background: 'linear-gradient(90deg, var(--accent), var(--accent-2))',
            borderRadius: 3, transition: 'width 0.6s ease',
          }} />
        </div>
      </div>

      {stats.filtered < stats.total && (
        <div className="analytics-card" style={{ borderColor: 'var(--accent)', background: 'rgba(99,102,241,0.06)' }}>
          <div className="analytics-icon" style={{ background: 'rgba(99,102,241,0.12)' }}>🔍</div>
          <div className="analytics-info">
            <span className="analytics-num" style={{ color: 'var(--accent)' }}>{stats.filtered}</span>
            <span className="analytics-desc">Filtered</span>
          </div>
        </div>
      )}
    </div>
  );
};
