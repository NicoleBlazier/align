import { create } from 'zustand';

import type { Database } from '../types/database.types';

import { CaptchaRequiredError, initializeDemoSession } from '../services/auth.service';

import { getWorkspace, getWorkspaceProjects } from '../services/workspace.service';

type Workspace = Database['public']['Tables']['workspaces']['Row'];
type Project = Database['public']['Tables']['projects']['Row'];

interface WorkspaceState {
  userId: string | null;
  workspaceId: string | null;
  workspace: Workspace | null;
  projects: Project[];

  status: 'idle' | 'loading' | 'verification_required' | 'ready' | 'error';

  error: string | null;

  initialize: (captchaToken?: string) => Promise<void>;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  userId: null,
  workspaceId: null,
  workspace: null,
  projects: [],
  status: 'idle',
  error: null,

  initialize: async (captchaToken) => {
    if (get().status === 'loading' || get().status === 'ready') {
      return;
    }

    set({
      status: 'loading',
      error: null,
    });

    try {
      const { userId, workspaceId } = await initializeDemoSession(captchaToken);

      const [workspace, projects] = await Promise.all([
        getWorkspace(workspaceId),
        getWorkspaceProjects(workspaceId),
      ]);

      set({
        userId,
        workspaceId,
        workspace,
        projects,
        status: 'ready',
      });
    } catch (error) {
      if (error instanceof CaptchaRequiredError) {
        set({
          status: 'verification_required',
          error: null,
        });

        return;
      }

      set({
        status: 'error',
        error: error instanceof Error ? error.message : 'Unable to initialize Align.',
      });
    }
  },
}));
