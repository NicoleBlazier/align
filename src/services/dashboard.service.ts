import { sortProjects } from '../utils/project.utils';
import { supabase } from '../lib/supabase';

export async function getDashboardData(workspaceId: string) {
  const [projects, tasks, team, activity] = await Promise.all([
    supabase.from('projects').select('*').eq('workspace_id', workspaceId),
    supabase.from('tasks').select('*').eq('workspace_id', workspaceId),
    supabase.from('team_members').select('*').eq('workspace_id', workspaceId),
    supabase
      .from('activity_logs')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false })
      .limit(4),
  ]);

  const error = projects.error ?? tasks.error ?? team.error ?? activity.error;

  if (error) {
    throw new Error(error.message);
  }

  return {
    projects: sortProjects(projects.data ?? []),
    tasks: tasks.data ?? [],
    team: team.data ?? [],
    activity: activity.data ?? [],
  };
}

export type DashboardData = Awaited<ReturnType<typeof getDashboardData>>;
