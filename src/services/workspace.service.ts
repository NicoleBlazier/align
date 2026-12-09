import { sortProjects } from '../utils/project.utils';
import { supabase } from '../lib/supabase';

export async function getWorkspace(workspaceId: string) {
  const { data, error } = await supabase
    .from('workspaces')
    .select('*')
    .eq('id', workspaceId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function getWorkspaceProjects(workspaceId: string) {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('workspace_id', workspaceId);

  if (error) {
    throw new Error(error.message);
  }

  return sortProjects(data ?? []);
}
