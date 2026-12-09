import { formatActivityAction } from '../../utils/activity.utils';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Activity, Plus, LoaderCircle } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  MetricCard,
  PageHeading,
  ProgressBar,
  StatusBadge,
} from '../../components/ui';
import { getDashboardData, type DashboardData } from '../../services/dashboard.service';
import { useWorkspaceStore } from '../../stores/workspace.store';
import {
  WORKFLOW_STATUSES,
  formatActivityTime,
  formatDueDate,
  getCompletionPercentage,
  getGreeting,
  getProjectHealth,
  getToday,
  isOverdue,
} from '../../utils/task.utils';
import './DashboardPage.css';

export default function DashboardPage() {
  const workspaceId = useWorkspaceStore((state) => state.workspaceId);

  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    if (!workspaceId) return;

    let cancelled = false;

    getDashboardData(workspaceId)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId, requestVersion]);

  if (error) {
    return (
      <Card className="dashboard-loading">
        <h2>Unable to load dashboard</h2>
        <p className="text-error" role="alert">
          {error}
        </p>
        <Button
          onClick={() => {
            setError(null);
            setRequestVersion((version) => version + 1);
          }}
        >
          Try again
        </Button>
      </Card>
    );
  }

  if (!data) {
    return (
      <div className="dashboard-loading" role="status">
        <LoaderCircle className="dashboard-spinner" size={28} />
        <p className="text-muted">Loading your dashboard...</p>
      </div>
    );
  }

  const { projects, tasks, team, activity } = data;
  const today = getToday();

  const completed = tasks.filter((task) => task.status === 'done');
  const active = tasks.filter((task) => task.status !== 'done');
  const overdue = active.filter((task) => isOverdue(task, today));

  const completionPercentage = getCompletionPercentage(tasks);

  const distribution = WORKFLOW_STATUSES.map((status) => ({
    ...status,
    count: tasks.filter((task) => task.status === status.value).length,
  }));

  const upcoming = active
    .filter((task) => task.due_date && task.due_date >= today)
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
    .slice(0, 4);

  const projectMap = new Map(projects.map((project) => [project.id, project]));
  const taskMap = new Map(tasks.map((task) => [task.id, task]));
  const memberMap = new Map(team.map((member) => [member.id, member]));

  const workload = team.map((member) => {
    const activeCount = active.filter((task) => task.assignee_id === member.id).length;

    const capacity = member.task_capacity > 0 ? member.task_capacity : 6;

    return {
      ...member,
      activeCount,
      capacity,
      percentage: Math.round((activeCount / capacity) * 100),
    };
  });

  const currentDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'America/Chicago',
  }).format(new Date());

  return (
    <div className="dashboard">
      <PageHeading
        eyebrow="Workspace / Dashboard"
        title={`${getGreeting()}, Maya`}
        description={`${currentDate} — Here's what's happening across your workspace.`}
        action={
          <Link to="/projects?create=true" className="ui-button ui-button--primary">
            <Plus size={16} aria-hidden="true" />
            New project
          </Link>
        }
      />

      <div className="dashboard-metrics">
        <MetricCard
          label="Total projects"
          value={projects.length}
          description="Across your workspace"
        />
        <MetricCard
          label="Active tasks"
          value={active.length}
          description="Currently in your workflow"
          color="var(--color-lavender)"
        />
        <MetricCard
          label="Completed"
          value={completed.length}
          description="Successfully delivered"
          color="var(--color-green)"
        />
        <MetricCard
          label="Overdue"
          value={overdue.length}
          description="Require attention"
          color="var(--color-red)"
        />
      </div>

      <div className="dashboard-summary-grid">
        <Card className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <h3>Project progress</h3>
            <Link to="/projects" className="dashboard-link">
              View all <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="dashboard-project-list">
            {projects.map((project) => {
              const projectTasks = tasks.filter((task) => task.project_id === project.id);

              const progress = getCompletionPercentage(projectTasks);
              const health = getProjectHealth(project, tasks);

              return (
                <Link to={`/projects/${project.id}`} className="dashboard-project" key={project.id}>
                  <div className="dashboard-project-heading">
                    <div className="dashboard-project-name">
                      <span
                        className="dashboard-project-dot"
                        style={{
                          backgroundColor: project.color ?? 'var(--color-lavender)',
                        }}
                      />
                      <span className="text-truncate">{project.name}</span>
                    </div>
                    <StatusBadge status={health} />
                  </div>

                  <div className="dashboard-progress-row">
                    <ProgressBar value={progress} label={`${project.name} completion`} />
                    <span className="dashboard-percentage">{progress}%</span>
                  </div>
                </Link>
              );
            })}

            {!projects.length && <EmptyState title="No projects yet" />}
          </div>
        </Card>

        <Card className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <h3>Task distribution</h3>
            <span className="text-muted">{tasks.length} total tasks</span>
          </div>

          <div className="dashboard-completion">
            <strong className="dashboard-completion-value">{completionPercentage}%</strong>
            <span className="text-muted">
              {completed.length} of {tasks.length} tasks completed
            </span>
          </div>

          <div
            className="dashboard-distribution"
            role="img"
            aria-label={distribution.map((status) => `${status.label}: ${status.count}`).join(', ')}
          >
            {distribution
              .filter((status) => status.count > 0)
              .map((status) => (
                <div
                  key={status.value}
                  className="dashboard-distribution-segment"
                  style={{
                    flexGrow: status.count,
                    backgroundColor: status.color,
                  }}
                />
              ))}
          </div>

          <div className="dashboard-distribution-legend">
            {distribution.map((status) => (
              <div className="dashboard-legend-item" key={status.value}>
                <span className="dashboard-legend-dot" style={{ backgroundColor: status.color }} />
                <span className="text-muted">{status.label}</span>
                <strong>{status.count}</strong>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="dashboard-detail-grid">
        <Card className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <h3>Upcoming deadlines</h3>
            <CalendarDays size={17} className="text-muted" />
          </div>

          <div className="dashboard-detail-list">
            {upcoming.map((task) => (
              <Link
                key={task.id}
                to={`/projects/${task.project_id}/tasks?task=${task.id}`}
                className="dashboard-detail-item"
              >
                <div className="dashboard-detail-text">
                  <span className="dashboard-task-title">{task.title}</span>
                  <span className="dashboard-task-meta">
                    {task.task_key} · {projectMap.get(task.project_id)?.name ?? 'Project'}
                  </span>
                </div>
                <span className="dashboard-date">{formatDueDate(task.due_date)}</span>
              </Link>
            ))}

            {!upcoming.length && <EmptyState title="No upcoming deadlines" />}
          </div>
        </Card>

        <Card className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <h3>Recent activity</h3>
            <Activity size={17} className="text-muted" />
          </div>

          <div className="dashboard-detail-list">
            {activity.map((entry) => {
              const actor = entry.actor_id ? memberMap.get(entry.actor_id) : undefined;

              const actorName = actor?.full_name ?? 'Unknown actor';
              const task = taskMap.get(entry.task_id);
              const action = formatActivityAction(entry);

              return (
                <div className="dashboard-detail-item" key={entry.id}>
                  <Avatar name={actorName} src={actor?.avatar_url} size={28} />

                  <div className="dashboard-detail-text">
                    <span>
                      <strong>{actorName}</strong> · {action}
                    </span>
                    <span className="dashboard-task-meta">
                      {task?.task_key ?? 'Task'} · {formatActivityTime(entry.created_at)}
                    </span>
                  </div>
                </div>
              );
            })}

            {!activity.length && <EmptyState title="No recent activity" />}
          </div>
        </Card>

        <Card className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <h3>Team workload</h3>
            <Link to="/team" className="dashboard-link">
              View team <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="dashboard-detail-list">
            {workload.slice(0, 4).map((member) => (
              <div className="dashboard-workload-item" key={member.id}>
                <Avatar name={member.full_name} src={member.avatar_url} size={30} />

                <div className="dashboard-workload-content">
                  <div className="dashboard-workload-heading">
                    <span className="text-truncate">{member.full_name}</span>
                    <span className="text-muted">{member.activeCount} active</span>
                  </div>

                  <ProgressBar
                    value={member.percentage}
                    label={`${member.full_name} workload`}
                    color={member.percentage >= 100 ? 'var(--color-workload-high)' : undefined}
                  />
                </div>
              </div>
            ))}

            {!workload.length && <EmptyState title="No team members" />}
          </div>
        </Card>
      </div>
    </div>
  );
}
