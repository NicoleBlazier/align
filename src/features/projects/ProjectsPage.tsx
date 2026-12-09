import AvatarGroup from '../../components/ui/AvatarGroup';
import { getProjectTeam } from '../../services/team.service';
import { formatProjectDate } from '../../utils/project.utils';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Ellipsis, Plus, Search } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  PageHeading,
  ProgressBar,
  StatusBadge,
} from '../../components/ui';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useProjectData } from '../../hooks/useProjectData';
import { deleteProject } from '../../services/project.service';
import { getCompletionPercentage, getProjectHealth, type Project } from '../../utils/task.utils';
import ProjectDialog from './ProjectDialog';
import './Projects.css';

export default function ProjectsPage() {
  const { workspaceId, data, loading, error, refresh } = useProjectData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [owner, setOwner] = useState('all');
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);

  const creating = searchParams.get('create') === 'true';

  function closeDialog() {
    setEditing(null);
    setSearchParams({});
  }

  if (error) {
    return (
      <Card>
        <h2>Unable to load projects</h2>
        <p className="text-error" role="alert">
          {error}
        </p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </Card>
    );
  }

  if (!data || !workspaceId) {
    return <p role="status">Loading projects...</p>;
  }

  const { projects, tasks, team } = data;

  const filteredProjects = projects.filter((project) => {
    const query = search.toLowerCase().trim();

    const matchesSearch = [project.name, project.description ?? '', project.project_key].some(
      (value) => value.toLowerCase().includes(query),
    );

    const matchesStatus = status === 'all' || getProjectHealth(project, tasks) === status;

    const matchesOwner = owner === 'all' || (project.owner_id ?? '') === owner;

    return matchesSearch && matchesStatus && matchesOwner;
  });

  return (
    <div className="projects-page">
      <PageHeading
        eyebrow="Workspace / Northstar"
        title="All Projects"
        description={`${projects.length} projects. One shared direction.`}
        action={
          <Button onClick={() => setSearchParams({ create: 'true' })}>
            <Plus size={16} />
            New project
          </Button>
        }
      />

      <div className="projects-toolbar">
        <label className="project-search">
          <Search size={17} aria-hidden="true" />
          <input
            aria-label="Search projects"
            placeholder="Search projects..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <select
          className="project-filter"
          aria-label="Filter by project status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">Status: All</option>
          <option value="on_track">On track</option>
          <option value="at_risk">At risk</option>
        </select>

        <select
          className="project-filter"
          aria-label="Filter by project owner"
          value={owner}
          onChange={(event) => setOwner(event.target.value)}
        >
          <option value="all">Owner: Anyone</option>
          {team.map((member) => (
            <option key={member.id} value={member.id}>
              {member.full_name}
            </option>
          ))}
          <option value="">Unassigned</option>
        </select>
      </div>

      <div className="projects-grid" aria-busy={loading}>
        {filteredProjects.map((project) => {
          const projectTasks = tasks.filter((task) => task.project_id === project.id);

          const completed = projectTasks.filter((task) => task.status === 'done').length;

          const progress = getCompletionPercentage(projectTasks);
          const health = getProjectHealth(project, tasks);
          const projectOwner = team.find((member) => member.id === project.owner_id);

          return (
            <Card key={project.id} className="project-card">
              <div className="project-card-top">
                <span className="project-key">{project.project_key}</span>

                <StatusBadge status={health} />

                <div className="project-card-menu">
                  <button
                    type="button"
                    className="project-icon-button"
                    aria-label={`Actions for ${project.name}`}
                    aria-expanded={menuId === project.id}
                    onClick={() => setMenuId(menuId === project.id ? null : project.id)}
                  >
                    <Ellipsis size={20} />
                  </button>

                  {menuId === project.id && (
                    <div className="project-menu">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(project);
                          setMenuId(null);
                        }}
                      >
                        Edit project
                      </button>
                      <button
                        type="button"
                        className="text-error"
                        onClick={() => {
                          setDeleting(project);
                          setMenuId(null);
                        }}
                      >
                        Delete project
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <Link to={`/projects/${project.id}`} className="project-card-title">
                <h2>{project.name}</h2>
              </Link>

              <p className="project-card-description text-muted">
                {project.description || 'No description provided.'}
              </p>

              <div className="project-card-progress">
                <div className="flex-between">
                  <span className="text-muted">
                    {completed} of {projectTasks.length} tasks completed
                  </span>
                  <span>{progress}%</span>
                </div>

                <ProgressBar value={progress} label={`${project.name} completion`} />
              </div>

              <div className="project-card-dates">
                <div>
                  <span className="project-field-caption">Start date</span>
                  <span>{formatProjectDate(project.start_date, 'No start date')}</span>
                </div>
                <span className="text-muted">→</span>
                <div>
                  <span className="project-field-caption">Due date</span>
                  <span>{formatProjectDate(project.due_date, 'No due date')}</span>
                </div>
              </div>

              <div className="project-card-footer">
                <AvatarGroup members={getProjectTeam(project.id, data.memberships, team)} />

                <Avatar
                  name={projectOwner?.full_name ?? 'Unassigned'}
                  src={projectOwner?.avatar_url}
                  size={30}
                />
                <span>{projectOwner?.full_name ?? 'Unassigned'}</span>
                <Link to={`/projects/${project.id}`} className="project-text-link">
                  View project →
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      {!filteredProjects.length && (
        <Card>
          <EmptyState
            title="No projects found"
            description="Try adjusting your search or filters."
          />
        </Card>
      )}

      {(creating || editing) && (
        <ProjectDialog
          key={editing?.id ?? 'new'}
          workspaceId={workspaceId}
          project={editing ?? undefined}
          team={team}
          onClose={closeDialog}
          onSaved={refresh}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete project?"
          description={`Delete ${deleting.name}? This may also remove its associated tasks and records. This action cannot be undone.`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteProject(workspaceId, deleting.id);
            await refresh();
          }}
        />
      )}
    </div>
  );
}
