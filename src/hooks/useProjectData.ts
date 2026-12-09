import { getProjectMemberships } from '../services/team.service';
import { useCallback, useEffect, useState } from 'react';
import { getDashboardData, type DashboardData } from '../services/dashboard.service';
import { useWorkspaceStore } from '../stores/workspace.store';

async function getProjectPageData(workspaceId: string) {
  const [data, memberships] = await Promise.all([
    getDashboardData(workspaceId),
    getProjectMemberships(workspaceId),
  ]);

  return { ...data, memberships };
}

type ProjectPageData = DashboardData & {
  memberships: Awaited<ReturnType<typeof getProjectMemberships>>;
};

export function useProjectData() {
  const workspaceId = useWorkspaceStore((state) => state.workspaceId);

  const [data, setData] = useState<ProjectPageData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;

    setLoading(true);
    setError(null);

    try {
      const result = await getProjectPageData(workspaceId);

      setData(result);

      useWorkspaceStore.setState({
        projects: result.projects,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return;

    let cancelled = false;

    getProjectPageData(workspaceId)
      .then((result) => {
        if (cancelled) return;

        setData(result);
        setError(null);
        setLoading(false);

        useWorkspaceStore.setState({
          projects: result.projects,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        setError(err instanceof Error ? err.message : 'Unable to load projects.');

        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  return { workspaceId, data, loading, error, refresh };
}
