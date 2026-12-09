import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Ellipsis, Plus, Search } from 'lucide-react';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  PageHeading,
  PriorityIndicator,
  StatusBadge,
} from '../../components/ui';
import ProjectTabs from '../projects/ProjectTabs';
import { useTaskData } from '../../hooks/useTaskData';
import { useWorkspaceStore } from '../../stores/workspace.store';
import { WORKFLOW_STATUSES, formatDueDate, isOverdue } from '../../utils/task.utils';
import TaskDialog from './TaskDialog';
import './TaskListPage.css';

const priorityRank: Record<string, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export default function TaskListPage() {
  const { projectId } = useParams();
  const [params, setParams] = useSearchParams();

  const { workspaceId, data, error, refresh } = useTaskData();
  const projects = useWorkspaceStore((state) => state.projects);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [priority, setPriority] = useState('all');
  const [assignee, setAssignee] = useState('all');
  const [sort, setSort] = useState('task_key');

  const project = projects.find((item) => item.id === projectId);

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
    return <p role="status">Loading tasks...</p>;
  }

  if (!project) {
    return (
      <Card>
        <EmptyState title="Project not found" />
        <Link to="/projects">Back to all projects</Link>
      </Card>
    );
  }

  const projectTasks = data.tasks.filter((task) => task.project_id === project.id);

  const tasks = projectTasks
    .filter((task) => {
      const query = search.trim().toLowerCase();

      return (
        [task.title, task.task_key, task.description ?? ''].some((value) =>
          value.toLowerCase().includes(query),
        ) &&
        (status === 'all' || task.status === status) &&
        (priority === 'all' || task.priority === priority) &&
        (assignee === 'all' || (task.assignee_id ?? '') === assignee)
      );
    })
    .sort((a, b) => {
      if (sort === 'priority') {
        return (priorityRank[a.priority] ?? 4) - (priorityRank[b.priority] ?? 4);
      }

      if (sort === 'due_date') {
        return (a.due_date ?? '9999-12-31').localeCompare(b.due_date ?? '9999-12-31');
      }

      if (sort === 'title') {
        return a.title.localeCompare(b.title);
      }

      return a.task_key.localeCompare(b.task_key, undefined, { numeric: true });
    });

  const selectedTask = projectTasks.find((task) => task.id === params.get('task'));

  const creating = params.get('create') === 'true';

  return (
    <div className="projects-page">
      <PageHeading
        eyebrow={`Project / ${project.project_key}`}
        title={project.name}
        description={project.description ?? undefined}
        action={
          <Button onClick={() => setParams({ create: 'true' })}>
            <Plus size={16} /> New task
          </Button>
        }
      />

      <ProjectTabs projectId={project.id} />

      <div className="projects-toolbar">
        <label className="project-search">
          <Search size={17} aria-hidden="true" />
          <input
            value={search}
            aria-label="Search tasks"
            placeholder="Search tasks..."
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <select
          className="project-filter"
          aria-label="Filter status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">Status: All</option>
          {WORKFLOW_STATUSES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>

        <select
          className="project-filter"
          aria-label="Filter priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
        >
          <option value="all">Priority: All</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          className="project-filter"
          aria-label="Filter assignee"
          value={assignee}
          onChange={(event) => setAssignee(event.target.value)}
        >
          <option value="all">Assignee: Anyone</option>
          {data.team.map((member) => (
            <option key={member.id} value={member.id}>
              {member.full_name}
            </option>
          ))}
          <option value="">Unassigned</option>
        </select>

        <select
          className="project-filter"
          aria-label="Sort tasks"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        >
          <option value="task_key">Sort: Task ID</option>
          <option value="priority">Priority</option>
          <option value="due_date">Due date</option>
          <option value="title">Task name</option>
        </select>
      </div>

      <div className="task-table-panel">
        <div className="task-table-scroll">
          <table className="task-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Task name</th>
                <th>Status</th>
                <th className="task-optional-column">Priority</th>
                <th>Assignee</th>
                <th className="task-optional-column">Labels</th>
                <th>Due date</th>
                <th className="task-optional-column">Subtasks</th>
                <th aria-label="Task actions" />
              </tr>
            </thead>

            <tbody>
              {tasks.map((task) => {
                const member = data.team.find((item) => item.id === task.assignee_id);

                const labelIds = data.taskLabels
                  .filter((item) => item.task_id === task.id)
                  .map((item) => item.label_id);

                const labels = data.labels.filter((label) => labelIds.includes(label.id));

                const subtasks = data.subtasks.filter((item) => item.task_id === task.id);

                const complete = subtasks.filter((item) => item.is_completed).length;

                return (
                  <tr key={task.id}>
                    <td className="text-muted">{task.task_key}</td>

                    <td>
                      <button
                        type="button"
                        className="task-title-button"
                        onClick={() => setParams({ task: task.id })}
                      >
                        {task.title}
                      </button>
                    </td>

                    <td>
                      <StatusBadge status={task.status} />
                    </td>

                    <td className="task-optional-column">
                      <PriorityIndicator priority={task.priority} />
                    </td>

                    <td>
                      <div className="task-table-assignee">
                        <Avatar
                          name={member?.full_name ?? 'Unassigned'}
                          src={member?.avatar_url}
                          size={24}
                        />
                        <span>{member?.full_name ?? 'Unassigned'}</span>
                      </div>
                    </td>

                    <td className="task-optional-column">
                      <div className="task-table-labels">
                        {labels.map((label) => (
                          <span
                            key={label.id}
                            className="kanban-label"
                            style={{ color: label.color ?? undefined }}
                          >
                            {label.name}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className={isOverdue(task) ? 'text-error' : 'text-muted'}>
                      {formatDueDate(task.due_date)}
                    </td>

                    <td className="task-optional-column text-muted">
                      {complete}/{subtasks.length}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="project-icon-button"
                        aria-label={`Open ${task.task_key}`}
                        onClick={() => setParams({ task: task.id })}
                      >
                        <Ellipsis size={18} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!tasks.length && (
          <EmptyState title="No tasks found" description="Try adjusting your search or filters." />
        )}

        <div className="task-table-footer">
          <span>
            {projectTasks.length} tasks · {project.name}
          </span>
          <span>
            {tasks.length} of {projectTasks.length} shown
          </span>
        </div>
      </div>

      {(creating || selectedTask) && (
        <TaskDialog
          key={selectedTask?.id ?? 'new'}
          workspaceId={workspaceId}
          project={project}
          task={selectedTask}
          data={data}
          initialStatus={params.get('status') ?? 'todo'}
          onClose={() => setParams({})}
          onSaved={refresh}
        />
      )}
    </div>
  );
}
