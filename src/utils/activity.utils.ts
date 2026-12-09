import type { Database } from '../types/database.types';

type ActivityEntry = Database['public']['Tables']['activity_logs']['Row'];

const statusLabels: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
};

export function formatActivityAction(entry: ActivityEntry): string {
  const action = entry.action.toLowerCase().replaceAll('_', ' ');

  if (action === 'status changed' || entry.field_name === 'status') {
    if (typeof entry.new_value === 'string') {
      const status = statusLabels[entry.new_value];

      if (status) return `moved this task to ${status}`;
    }

    return 'changed the task status';
  }

  const descriptions: Record<string, string> = {
    'task created': 'created this task',
    'task updated': 'updated this task',
    'task completed': 'completed this task',
    'task reopened': 'reopened this task',
    'priority changed': 'changed the task priority',
    'assignee changed': 'changed the assignee',
    'due date changed': 'updated the due date',
    'subtask completed': 'completed a subtask',
    'subtask created': 'added a subtask',
    'label added': 'added a label',
    'label removed': 'removed a label',
  };

  return descriptions[action] ?? action;
}
