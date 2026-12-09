import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Circle, Plus, Search } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  MetricCard,
  PageHeading,
  PriorityIndicator,
  StatusBadge,
} from '../../components/ui';
import { useTaskData } from '../../hooks/useTaskData';
import { useWorkspaceStore } from '../../stores/workspace.store';
import { moveTask } from '../../services/task.service';
import {
  WORKFLOW_STATUSES,
  formatDueDate,
  getToday,
  isOverdue,
  type Task,
} from '../../utils/task.utils';
import TaskDialog from './TaskDialog';
import './MyTasksPage.css';

export default function MyTasksPage() {
  const { workspaceId, data, error, refresh } = useTaskData();
  const projects = useWorkspaceStore((state) => state.projects);
  const [params] = useSearchParams();

  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [ascending, setAscending] = useState(true);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createProjectId, setCreateProjectId] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (error) {
    return (
      <Card>
        <h2>Unable to load tasks</h2>
        <p className="text-error" role="alert">
          {error}
        </p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </Card>
    );
  }

  if (!data || !workspaceId) {
    return <p role="status">Loading your tasks...</p>;
  }

  const maya = data.team.find((member) => member.full_name === 'Maya Chen');

  const requestedMember = params.get('member');

  const member = requestedMember ? data.team.find((item) => item.id === requestedMember) : maya;

  if (!member) {
    return (
      <Card>
        <EmptyState title="Team member not found" />
        <Link to="/team" className="project-text-link">
          View team
        </Link>
      </Card>
    );
  }

  const memberTasks = data.tasks.filter((task) => task.assignee_id === member.id);

  const today = getToday();

  const completed = memberTasks.filter((task) => task.status === 'done');

  const overdue = memberTasks.filter((task) => isOverdue(task, today));

  const dueToday = memberTasks.filter((task) => task.status !== 'done' && task.due_date === today);

  const visibleTasks = memberTasks
    .filter((task) => {
      const query = search.trim().toLowerCase();

      return (
        [task.title, task.task_key, task.description ?? ''].some((value) =>
          value.toLowerCase().includes(query),
        ) &&
        (projectFilter === 'all' || task.project_id === projectFilter) &&
        (statusFilter === 'all' || task.status === statusFilter) &&
        (priorityFilter === 'all' || task.priority === priorityFilter)
      );
    })
    .sort((a, b) => {
      if (!a.due_date && !b.due_date) return 0;
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;

      const comparison = a.due_date.localeCompare(b.due_date);
      return ascending ? comparison : -comparison;
    });

  const groups = [
    {
      label: 'Overdue',
      color: 'var(--color-error)',
      tasks: visibleTasks.filter((task) => isOverdue(task, today)),
    },
    {
      label: 'Due today',
      color: 'var(--color-warning)',
      tasks: visibleTasks.filter((task) => task.status !== 'done' && task.due_date === today),
    },
    {
      label: 'Upcoming',
      color: 'var(--color-lavender)',
      tasks: visibleTasks.filter(
        (task) => task.status !== 'done' && task.due_date !== null && task.due_date > today,
      ),
    },
    {
      label: 'Unscheduled',
      color: 'var(--color-muted)',
      tasks: visibleTasks.filter((task) => task.status !== 'done' && !task.due_date),
    },
    {
      label: 'Completed',
      color: 'var(--color-success)',
      tasks: visibleTasks.filter((task) => task.status === 'done'),
    },
  ];

  async function toggleCompleted(task: Task) {
    if (!data || saving) return;

    const destination = task.status === 'done' ? 'todo' : 'done';

    const position = data.tasks.filter(
      (item) =>
        item.project_id === task.project_id && item.status === destination && item.id !== task.id,
    ).length;

    setSaving(true);
    setActionError(null);

    try {
      await moveTask(task.id, destination, position);
      await refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update task.');
    } finally {
      setSaving(false);
    }
  }

  const selectedTask = memberTasks.find((task) => task.id === selectedId);

  const editorProject = projects.find(
    (project) => project.id === (selectedTask?.project_id ?? createProjectId),
  );

  function closeEditor() {
    setCreating(false);
    setSelectedId(null);
    setCreateProjectId('');
  }

  return (
    <div className="projects-page">
      <PageHeading
        eyebrow="Workspace / Northstar"
        title={requestedMember ? `${member.full_name}'s tasks` : 'My Tasks'}
        description="Your priorities, in one place."
        action={
          <Button
            disabled={!projects.length}
            onClick={() => {
              setSelectedId(null);
              setCreating(true);
              setCreateProjectId(projectFilter !== 'all' ? projectFilter : '');
            }}
          >
            <Plus size={16} /> New task
          </Button>
        }
      />

      {requestedMember && (
        <Link to="/team" className="project-text-link">
          ← Back to team
        </Link>
      )}

      <div className="dashboard-metrics">
        <MetricCard label="Assigned to me" value={memberTasks.length} />
        <MetricCard label="Overdue" value={overdue.length} color="var(--color-error)" />
        <MetricCard label="Due today" value={dueToday.length} color="var(--color-warning)" />
        <MetricCard label="Completed" value={completed.length} color="var(--color-success)" />
      </div>

      <div className="projects-toolbar">
        <label className="project-search">
          <Search size={17} aria-hidden="true" />
          <input
            value={search}
            placeholder="Search your tasks..."
            aria-label="Search assigned tasks"
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <select
          className="project-filter"
          aria-label="Filter by project"
          value={projectFilter}
          onChange={(event) => setProjectFilter(event.target.value)}
        >
          <option value="all">Project: All</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </select>

        <select
          className="project-filter"
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">Status: All</option>
          {WORKFLOW_STATUSES.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>

        <select
          className="project-filter"
          aria-label="Filter by priority"
          value={priorityFilter}
          onChange={(event) => setPriorityFilter(event.target.value)}
        >
          <option value="all">Priority: All</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <Button variant="secondary" onClick={() => setAscending((value) => !value)}>
          Due date {ascending ? '↑' : '↓'}
        </Button>
      </div>

      {actionError && (
        <p className="text-error" role="alert">
          {actionError}
        </p>
      )}

      {creating && !createProjectId && (
        <Card className="my-task-project-picker">
          <h3>Choose a project for your new task</h3>

          <select
            className="project-filter"
            aria-label="Choose task project"
            value={createProjectId}
            onChange={(event) => setCreateProjectId(event.target.value)}
          >
            <option value="">Select a project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>

          <Button variant="secondary" onClick={closeEditor}>
            Cancel
          </Button>
        </Card>
      )}

      <div className="my-task-groups">
        {groups
          .filter((group) => group.label !== 'Unscheduled' || group.tasks.length > 0)
          .map((group) => (
            <Card className="my-task-group" key={group.label}>
              <div className="my-task-group-heading">
                <h3 style={{ color: group.color }}>{group.label}</h3>
                <span className="text-muted">{group.tasks.length}</span>
              </div>

              {group.tasks.map((task) => {
                const project = projects.find((item) => item.id === task.project_id);

                return (
                  <div className="my-task-row" key={task.id}>
                    <button
                      type="button"
                      className={`my-task-check ${task.status === 'done' ? 'is-completed' : ''}`}
                      disabled={saving}
                      aria-pressed={task.status === 'done'}
                      aria-label={
                        task.status === 'done' ? `Reopen ${task.title}` : `Complete ${task.title}`
                      }
                      onClick={() => void toggleCompleted(task)}
                    >
                      {task.status === 'done' ? <Check size={18} /> : <Circle size={16} />}
                    </button>

                    <button
                      type="button"
                      className="my-task-title"
                      onClick={() => setSelectedId(task.id)}
                    >
                      <span>{task.title}</span>
                      <span className="text-muted">
                        {task.task_key} · {project?.name ?? 'Project'}
                      </span>
                    </button>

                    <div className="my-task-status">
                      <StatusBadge status={task.status} />
                    </div>

                    <div className="my-task-priority">
                      <PriorityIndicator priority={task.priority} />
                    </div>

                    <span
                      className={`my-task-date ${
                        isOverdue(task, today) ? 'text-error' : 'text-muted'
                      }`}
                    >
                      {formatDueDate(task.due_date)}
                    </span>
                  </div>
                );
              })}

              {!group.tasks.length && (
                <p className="my-task-empty text-muted">
                  {group.label === 'Due today'
                    ? 'No tasks due today in this view.'
                    : 'No tasks in this group.'}
                </p>
              )}
            </Card>
          ))}
      </div>

      {(selectedTask || creating) && editorProject && (
        <TaskDialog
          key={selectedTask?.id ?? `new-${editorProject.id}`}
          workspaceId={workspaceId}
          project={editorProject}
          task={selectedTask}
          data={data}
          initialAssignee={member.id}
          onClose={closeEditor}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
