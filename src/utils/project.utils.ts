import type { Project } from './task.utils';

const preferredOrder = ['WEB', 'MOB', 'DS', 'CP'];

export function sortProjects(projects: Project[]): Project[] {
  function rank(key: string) {
    const index = preferredOrder.indexOf(key);
    return index === -1 ? preferredOrder.length : index;
  }

  return [...projects].sort(
    (a, b) => rank(a.project_key) - rank(b.project_key) || a.name.localeCompare(b.name),
  );
}

export function formatProjectDate(date: string | null, fallback = 'Not scheduled'): string {
  if (!date) return fallback;

  const parsed = new Date(`${date.slice(0, 10)}T12:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(parsed);
}
