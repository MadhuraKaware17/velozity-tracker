import React from 'react';
import { useStore } from '../../store/useStore';

const ACTION_COLOR: Record<string,string> = {
  viewing:    '#22c55e',
  editing:    '#f59e0b',
  commenting: '#6366f1',
};

export const CollabBar: React.FC = () => {
  const { collabUsers } = useStore();

  return (
    <div className="collab-bar">
      <div className="collab-label">
        <span>{collabUsers.length}</span> online
      </div>
      <div className="collab-avatars">
        {collabUsers.map((u) => (
          <div
            key={u.id}
            className="collab-avatar"
            style={{ background: u.color }}
            title={`${u.name} — ${u.action}`}
          >
            {u.initials}
            <div
              className="collab-status-ring"
              style={{ borderTopColor: ACTION_COLOR[u.action], borderRightColor: ACTION_COLOR[u.action] }}
            />
            <span className="pulse-dot" style={{ background: ACTION_COLOR[u.action] }} />
          </div>
        ))}
      </div>
    </div>
  );
};
