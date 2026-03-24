import React, { useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';
import { Notification } from '../../types';

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

const NOTIF_ICONS: Record<Notification['type'], { icon: string; bg: string }> = {
  move:    { icon: '🔀', bg: 'rgba(99,102,241,0.15)' },
  comment: { icon: '💬', bg: 'rgba(34,197,94,0.15)' },
  overdue: { icon: '⏰', bg: 'rgba(239,68,68,0.15)' },
  collab:  { icon: '👥', bg: 'rgba(168,85,247,0.15)' },
};

interface Props {
  onClose: () => void;
}

export const NotificationPanel: React.FC<Props> = ({ onClose }) => {
  const { notifications, markAllRead } = useStore();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    setTimeout(() => document.addEventListener('mousedown', h), 0);
    return () => document.removeEventListener('mousedown', h);
  }, [onClose]);

  const unread = notifications.filter(n => !n.read).length;

  return (
    <div className="notif-panel" ref={ref}>
      <div className="notif-header">
        <span className="notif-title">
          Notifications
          {unread > 0 && (
            <span style={{
              marginLeft: 8, background: 'var(--danger)', color: 'white',
              borderRadius: 10, padding: '1px 7px', fontSize: 10, fontWeight: 700,
            }}>
              {unread}
            </span>
          )}
        </span>
        {unread > 0 && (
          <button className="notif-mark-btn" onClick={markAllRead}>Mark all read</button>
        )}
      </div>

      <div className="notif-list">
        {notifications.length === 0 ? (
          <div className="notif-empty">
            <div style={{ fontSize: 24, marginBottom: 8 }}>🔔</div>
            No notifications yet
          </div>
        ) : (
          notifications.map(n => {
            const { icon, bg } = NOTIF_ICONS[n.type];
            return (
              <div key={n.id} className={`notif-item${!n.read ? ' unread' : ''}`}>
                <div className="notif-icon" style={{ background: bg }}>{icon}</div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div className="notif-text">{n.message}</div>
                  <div className="notif-time">{timeAgo(n.timestamp)}</div>
                </div>
                {!n.read && <div className="notif-unread-dot" />}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
