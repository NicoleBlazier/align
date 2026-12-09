import { supabase } from '../lib/supabase';
import type { Database } from '../types/database.types';

type TaskInsert = Database['public']['Tables']['tasks']['Insert'];
type TaskUpdate = Database['public']['Tables']['tasks']['Update'];

export async function getTaskData(workspaceId: string) {
  const [tasks, team, labels, taskLabels, subtasks] = await Promise.all([
    supabase.from('tasks').select('*').eq('workspace_id', workspaceId),
    supabase.from('team_members').select('*').eq('workspace_id', workspaceId),
    supabase.from('labels').select('*').eq('workspace_id', workspaceId),
    supabase.from('task_labels').select('*').eq('workspace_id', workspaceId),
    supabase.from('subtasks').select('*').eq('workspace_id', workspaceId),
  ]);

  const error = tasks.error ?? team.error ?? labels.error ?? taskLabels.error ?? subtasks.error;

  if (error) throw new Error(error.message);

  return {
    tasks: tasks.data ?? [],
    team: team.data ?? [],
    labels: labels.data ?? [],
    taskLabels: taskLabels.data ?? [],
    subtasks: subtasks.data ?? [],
  };
}

export type TaskData = Awaited<ReturnType<typeof getTaskData>>;

export async function createTask(task: TaskInsert) {
  const { data, error } = await supabase.from('tasks').insert(task).select().single();

  if (error) throw new Error(error.message);

  return data;
}

export async function updateTask(
  workspaceId: string,
  taskId: string,
  updates: Omit<TaskUpdate, 'status' | 'display_order' | 'project_id'>,
) {
  const { data, error } = await supabase
    .from('tasks')
    .update(updates)
    .eq('workspace_id', workspaceId)
    .eq('id', taskId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function moveTask(taskId: string, status: string, position: number) {
  const { data, error } = await supabase.rpc('move_task', {
    p_task_id: taskId,
    p_new_status: status,
    p_new_position: position,
  });

  if (error) throw new Error(error.message);

  return data;
}

export async function deleteTask(workspaceId: string, taskId: string) {
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', taskId)
    .select('id')
    .single();

  if (error) throw new Error(error.message);
}

type SubtaskInsert = Database['public']['Tables']['subtasks']['Insert'];

export async function createSubtask(subtask: SubtaskInsert) {
  const { data, error } = await supabase.from('subtasks').insert(subtask).select().single();

  if (error) throw new Error(error.message);

  return data;
}

export async function toggleSubtask(workspaceId: string, subtaskId: string, completed: boolean) {
  const { data, error } = await supabase
    .from('subtasks')
    .update({ is_completed: completed })
    .eq('workspace_id', workspaceId)
    .eq('id', subtaskId)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data;
}

export async function deleteSubtask(workspaceId: string, subtaskId: string) {
  const { error } = await supabase
    .from('subtasks')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('id', subtaskId)
    .select('id')
    .single();

  if (error) throw new Error(error.message);
}

export async function assignTaskLabel(workspaceId: string, taskId: string, labelId: string) {
  const { error } = await supabase.from('task_labels').insert({
    workspace_id: workspaceId,
    task_id: taskId,
    label_id: labelId,
  });

  if (error) throw new Error(error.message);
}

export async function removeTaskLabel(workspaceId: string, taskId: string, labelId: string) {
  const { error } = await supabase
    .from('task_labels')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('task_id', taskId)
    .eq('label_id', labelId);

  if (error) throw new Error(error.message);
}

export async function getTaskActivity(workspaceId: string, taskId: string) {
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('workspace_id', workspaceId)
    .eq('task_id', taskId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);

  return data ?? [];
}
