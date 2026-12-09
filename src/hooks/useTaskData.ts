import { useCallback, useEffect, useState } from 'react';
import { getTaskData, type TaskData } from '../services/task.service';
import { useWorkspaceStore } from '../stores/workspace.store';

export function useTaskData() {
  const workspaceId = useWorkspaceStore((state) => state.workspaceId);

  const [data, setData] = useState<TaskData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!workspaceId) return;

    setLoading(true);
    setError(null);

    try {
      const result = await getTaskData(workspaceId);
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    if (!workspaceId) return;

    let cancelled = false;

    getTaskData(workspaceId)
      .then((result) => {
        if (cancelled) return;

        setData(result);
        setError(null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;

        setError(err instanceof Error ? err.message : 'Unable to load tasks.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  return { workspaceId, data, loading, error, refresh };
}
