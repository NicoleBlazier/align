import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspace.store';

export default function Breadcrumbs() {
  const location = useLocation();
  const projects = useWorkspaceStore((state) => state.projects);

  const segments = location.pathname.split('/').filter(Boolean);

  const project =
    segments[0] === 'projects' && segments[1]
      ? projects.find((item) => item.id === segments[1])
      : undefined;

  const pageNames: Record<string, string> = {
    dashboard: 'Dashboard',
    projects: 'All Projects',
    'my-tasks': 'My Tasks',
    team: 'Team',
  };

  const viewNames: Record<string, string> = {
    board: 'Board',
    tasks: 'List',
  };

  return (
    <nav className="app-breadcrumbs" aria-label="Breadcrumb">
      <Link to="/dashboard">Workspace</Link>

      <ChevronRight size={12} aria-hidden="true" />

      {project ? (
        <>
          <Link to={`/projects/${project.id}`}>{project.name}</Link>

          {segments[2] && (
            <>
              <ChevronRight size={12} aria-hidden="true" />
              <span aria-current="page">{viewNames[segments[2]] ?? 'Overview'}</span>
            </>
          )}
        </>
      ) : (
        <span aria-current="page">{pageNames[segments[0]] ?? 'Dashboard'}</span>
      )}
    </nav>
  );
}
