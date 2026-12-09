import AvatarGroup from '../../components/ui/AvatarGroup';
import { getProjectTeam } from '../../services/team.service';
import { formatProjectDate } from '../../utils/project.utils';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  PageHeading,
  ProgressBar,
  StatusBadge,
} from '../../components/ui';
import { useProjectData } from '../../hooks/useProjectData';
import {
  WORKFLOW_STATUSES,
  formatDueDate,
  getCompletionPercentage,
  getProjectHealth,
  getToday,
  isOverdue,
  type Task,
} from '../../utils/task.utils';
import ProjectDialog from './ProjectDialog';
import ProjectTabs from './ProjectTabs';
import './Projects.css';

export default function ProjectOverviewPage() {
  const { projectId } = useParams();
  const { workspaceId, data, error, refresh } = useProjectData();
  const [editing, setEditing] = useState(false);

  if (error) {
    return (
      <Card>
        <h2>Unable to load project</h2>
        <p className="text-error" role="alert">
          {error}
        </p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </Card>
    );
  }

  if (!data || !workspaceId) {
    return <p role="status">Loading project...</p>;
  }

  const project = data.projects.find((item) => item.id === projectId);

  if (!project) {
    return (
      <Card>
        <EmptyState
          title="Project not found"
          description="This project may have been deleted or is unavailable."
        />
        <Link to="/projects" className="project-text-link">
          Back to all projects
        </Link>
      </Card>
    );
  }

  const tasks = data.tasks.filter((task) => task.project_id === project.id);
  const completed = tasks.filter((task) => task.status === 'done');
  const active = tasks.filter((task) => task.status !== 'done');
  const progress = getCompletionPercentage(tasks);
  const health = getProjectHealth(project, tasks);

  const owner = data.team.find((member) => member.id === project.owner_id);

  const today = getToday();

  const upcoming = active
    .filter((task) => task.due_date && task.due_date >= today)
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
    .slice(0, 3);

  const overdue = active
    .filter((task) => isOverdue(task, today))
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''));

  const memberMap = new Map(data.team.map((member) => [member.id, member]));

  function renderTask(task: Task) {
    const assignee = task.assignee_id ? memberMap.get(task.assignee_id) : undefined;

    return (
      <Link
        key={task.id}
        to={`/projects/${task.project_id}/tasks?task=${task.id}`}
        className="overview-task-row"
      >
        <div className="overview-task-text">
          <span>{task.title}</span>
          <span className="text-muted">{task.task_key}</span>
        </div>

        <Avatar name={assignee?.full_name ?? 'Unassigned'} src={assignee?.avatar_url} size={26} />

        <span className={isOverdue(task) ? 'text-error' : 'text-muted'}>
          {formatDueDate(task.due_date)}
        </span>
      </Link>
    );
  }

  return (
    <div className="projects-page">
      <PageHeading
        eyebrow={`Project / ${project.project_key}`}
        title={project.name}
        description={project.description ?? undefined}
        action={<Button onClick={() => setEditing(true)}>Edit project</Button>}
      />

      <ProjectTabs projectId={project.id} />

      <Card className="project-metadata">
        <div className="project-team-metadata">
          <span className="project-field-caption">
            Team · {getProjectTeam(project.id, data.memberships, data.team).length} people
          </span>

          <AvatarGroup members={getProjectTeam(project.id, data.memberships, data.team)} />
        </div>

        <div>
          <span className="project-field-caption">Status</span>
          <StatusBadge status={health} />
        </div>

        <div>
          <span className="project-field-caption">Project owner</span>
          <div className="project-owner">
            <Avatar name={owner?.full_name ?? 'Unassigned'} src={owner?.avatar_url} size={26} />
            <span>{owner?.full_name ?? 'Unassigned'}</span>
          </div>
        </div>

        <div>
          <span className="project-field-caption">Start date</span>
          <span>{formatProjectDate(project.start_date, 'No start date')}</span>
        </div>

        <div>
          <span className="project-field-caption">Due date</span>
          <span>{formatProjectDate(project.due_date, 'No due date')}</span>
        </div>
      </Card>

      <div className="overview-grid">
        <Card className="overview-panel">
          <h3>Project completion</h3>

          <div className="overview-completion">
            <strong>{progress}%</strong>

            <div>
              <p>
                {completed.length} of {tasks.length} tasks complete
              </p>
              <p className="text-muted">{active.length} tasks remaining</p>
            </div>
          </div>

          <ProgressBar value={progress} label="Project completion" />

          <div className="overview-status-grid">
            {WORKFLOW_STATUSES.map((status) => (
              <div key={status.value}>
                <strong style={{ color: status.color }}>
                  {tasks.filter((task) => task.status === status.value).length}
                </strong>
                <span className="text-muted">{status.label}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="overview-panel">
          <h3>Keep the launch moving</h3>

          <StatusBadge status={health} />

          <h2>
            {health === 'at_risk'
              ? 'Project delivery needs attention'
              : 'Project delivery is on track'}
          </h2>

          <p className="text-muted">
            {health === 'at_risk'
              ? `${overdue.length} overdue tasks. Review outstanding work and upcoming deadlines.`
              : 'Keep monitoring upcoming deadlines and completing remaining tasks.'}
          </p>

          {upcoming[0] && (
            <p className="text-accent">
              Next upcoming deadline · {upcoming[0].title} · {formatDueDate(upcoming[0].due_date)}
            </p>
          )}
        </Card>

        <Card className="overview-panel">
          <div className="flex-between">
            <h3>Upcoming deadlines</h3>
            <Link to={`/projects/${project.id}/board`} className="project-text-link">
              View board →
            </Link>
          </div>

          {upcoming.map(renderTask)}

          {!upcoming.length && <EmptyState title="No upcoming deadlines" />}
        </Card>

        <Card className="overview-panel">
          <div className="flex-between">
            <h3>Overdue tasks</h3>
            <span className="text-error">{overdue.length} need attention</span>
          </div>

          {overdue.map(renderTask)}

          {!overdue.length && (
            <EmptyState title="You're on track" description="There are no overdue tasks." />
          )}
        </Card>
      </div>

      {editing && (
        <ProjectDialog
          workspaceId={workspaceId}
          project={project}
          team={data.team}
          onClose={() => setEditing(false)}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
