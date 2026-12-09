import { NavLink } from 'react-router-dom';

export default function ProjectTabs({ projectId }: { projectId: string }) {
  const basePath = `/projects/${projectId}`;

  return (
    <nav className="project-tabs" aria-label="Project views">
      <NavLink to={basePath} end>
        Overview
      </NavLink>
      <NavLink to={`${basePath}/board`}>Board</NavLink>
      <NavLink to={`${basePath}/tasks`}>List</NavLink>
    </nav>
  );
}
