import type { Database } from '../types/database.types';

export type Task = Database['public']['Tables']['tasks']['Row'];
export type Project = Database['public']['Tables']['projects']['Row'];
export type TeamMember = Database['public']['Tables']['team_members']['Row'];

export const WORKFLOW_STATUSES = [
  { value: 'todo', label: 'To Do', color: 'var(--color-status-todo)' },
  { value: 'in_progress', label: 'In Progress', color: 'var(--color-status-in-progress)' },
  { value: 'in_review', label: 'In Review', color: 'var(--color-status-in-review)' },
  { value: 'done', label: 'Done', color: 'var(--color-status-done)' },
] as const;

export function getToday(): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;

  return `${year}-${month}-${day}`;
}

export function isOverdue(task: Task, today = getToday()): boolean {
  return task.status !== 'done' && task.due_date !== null && task.due_date < today;
}

export function getCompletionPercentage(tasks: Task[]): number {
  if (!tasks.length) return 0;

  const completed = tasks.filter((task) => task.status === 'done').length;

  return Math.round((completed / tasks.length) * 100);
}

export function getProjectHealth(project: Project, tasks: Task[]) {
  const projectTasks = tasks.filter((task) => task.project_id === project.id);

  const overdue = projectTasks.some((task) => isOverdue(task));

  const pastProjectDeadline =
    project.due_date !== null &&
    project.due_date < getToday() &&
    projectTasks.some((task) => task.status !== 'done');

  return overdue || pastProjectDeadline ? 'at_risk' : 'on_track';
}

export function formatDueDate(date: string | null): string {
  if (!date) return 'No due date';

  const parsed = new Date(`${date.slice(0, 10)}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

export function formatActivityTime(date: string): string {
  const timestamp = new Date(date);

  if (Number.isNaN(timestamp.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'America/Chicago',
  }).format(timestamp);
}

export function getGreeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'America/Chicago',
    }).format(new Date()),
  );

  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';

  return 'Good evening';
}
