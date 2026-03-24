import { useEffect } from 'react';
import { useStore } from '../store/useStore';
import { CollabUser } from '../types';

const ACTIONS: Array<'viewing'|'editing'|'commenting'> = ['viewing','editing','commenting'];

export function useCollabSimulation() {
  const { tasks, collabUsers, updateCollabUsers, addNotification } = useStore();

  useEffect(() => {
    if (tasks.length === 0) return;
    const taskIds = tasks.slice(0, 30).map(t => t.id);

    const interval = setInterval(() => {
      const updated: CollabUser[] = collabUsers.map(user => {
        if (Math.random() < 0.4) {
          const newTaskId = taskIds[Math.floor(Math.random() * taskIds.length)];
          const newAction = ACTIONS[Math.floor(Math.random() * ACTIONS.length)];

          // Occasionally fire a collab notification
          if (Math.random() < 0.15 && newAction === 'commenting') {
            const taskTitle = tasks.find(t => t.id === newTaskId)?.title ?? '';
            addNotification({
              type: 'collab',
              message: `${user.name} commented on "${taskTitle.slice(0,28)}..."`,
              taskId: newTaskId,
            });
          }

          return { ...user, activeTaskId: newTaskId, action: newAction };
        }
        return user;
      });
      updateCollabUsers(updated);
    }, 3500);

    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks.length]);
}
