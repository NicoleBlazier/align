import { supabase } from '../lib/supabase';
import type { Database } from '../types/database.types';

type ProjectInsert = Database['public']['Tables']['projects']['Insert'];
type ProjectUpdate = Database['public']['Tables']['projects']['Update'];

export async function createProject(project: ProjectInsert) {
  const { data, error } = await supabase.from('projects').insert(project).select().single();

  if (error) throw new Error(error.message);

  return data;
}

export async function updateProject(
  workspaceId: string,
  projectId: string,
  updates: ProjectUpdate,
) {
  const { data, error } = await supabase
    .from('projects')
    .update(updates)
    .eq('workspace_id', workspaceId)
    .eq('id', projectId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function deleteProject(workspaceId: string, projectId: string) {
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', projectId)
    .select('id')
    .single();

  if (error) throw new Error(error.message);
}
