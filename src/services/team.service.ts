import { supabase } from '../lib/supabase';

export async function getProjectMemberships(workspaceId: string) {
  const { data, error } = await supabase
    .from('project_members')
    .select('*')
    .eq('workspace_id', workspaceId);

  if (error) throw new Error(error.message);

  return data ?? [];
}

export type ProjectMembership = Awaited<ReturnType<typeof getProjectMemberships>>[number];

export function getMembershipMemberId(membership: ProjectMembership): string | null {
  const record = membership as unknown as Record<string, unknown>;

  const value = record.team_member_id ?? record.member_id ?? record.user_id;

  return typeof value === 'string' ? value : null;
}

export function getProjectTeam(
  projectId: string,
  memberships: ProjectMembership[],
  team: import('../utils/task.utils').TeamMember[],
) {
  const memberIds = new Set(
    memberships
      .filter((membership) => membership.project_id === projectId)
      .map(getMembershipMemberId),
  );

  return team.filter((member) => memberIds.has(member.id));
}
