import TaskDialog from './TaskDialog';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  closestCorners,
  pointerWithin,
  useSensor,
  useSensors,
  type DragEndEvent,
  type CollisionDetection,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus, Search } from 'lucide-react';
import { Button, Card, EmptyState, PageHeading } from '../../components/ui';
import ProjectTabs from '../projects/ProjectTabs';
import { useTaskData } from '../../hooks/useTaskData';
import { useWorkspaceStore } from '../../stores/workspace.store';
import { moveTask } from '../../services/task.service';
import { WORKFLOW_STATUSES, type Task } from '../../utils/task.utils';
import KanbanColumn from './KanbanColumn';
import './KanbanPage.css';

const priorityRank: Record<string, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const collisionDetection: CollisionDetection = (args) => {
  const collisions = pointerWithin(args);
  const taskCollisions = collisions.filter(
    (collision) => !String(collision.id).startsWith('column-'),
  );

  if (taskCollisions.length) return taskCollisions;
  if (collisions.length) return collisions;

  return closestCorners(args);
};

export default function KanbanPage() {
  const { projectId } = useParams();
  const [params, setParams] = useSearchParams();

  const projects = useWorkspaceStore((state) => state.projects);
  const { workspaceId, data, loading, error, refresh } = useTaskData();

  const [search, setSearch] = useState('');
  const [assignee, setAssignee] = useState('all');
  const [priority, setPriority] = useState('all');
  const [sort, setSort] = useState('display_order');
  const [saving, setSaving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pendingTasks, setPendingTasks] = useState<Task[] | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const project = projects.find((item) => item.id === projectId);

  if (error) {
    return (
      <Card>
        <h2>Unable to load board</h2>
        <p className="text-error" role="alert">
          {error}
        </p>
        <Button onClick={() => void refresh()}>Try again</Button>
      </Card>
    );
  }

  if (!data || !workspaceId) {
    return <p role="status">Loading board...</p>;
  }

  if (!project) {
    return (
      <Card>
        <EmptyState title="Project not found" />
        <Link to="/projects">Back to all projects</Link>
      </Card>
    );
  }

  const baseTasks = data.tasks.filter((task) => task.project_id === project.id);

  const projectTasks = pendingTasks ?? baseTasks;

  const selectedTask = baseTasks.find((task) => task.id === params.get('task'));

  const creating = params.get('create') === 'true';

  const filtersActive =
    search.trim() !== '' || assignee !== 'all' || priority !== 'all' || sort !== 'display_order';

  const dragDisabled = filtersActive || saving || loading;

  function sortTasks(tasks: Task[]) {
    return [...tasks].sort((a, b) => {
      if (sort === 'priority') {
        return (priorityRank[a.priority] ?? 4) - (priorityRank[b.priority] ?? 4);
      }

      if (sort === 'due_date') {
        return (a.due_date ?? '9999-12-31').localeCompare(b.due_date ?? '9999-12-31');
      }

      if (sort === 'task_key') {
        return a.task_key.localeCompare(b.task_key, undefined, { numeric: true });
      }

      return a.display_order - b.display_order || a.task_key.localeCompare(b.task_key);
    });
  }

  const filteredTasks = projectTasks.filter((task) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [task.title, task.task_key, task.description ?? ''].some((value) =>
      value.toLowerCase().includes(query),
    );

    const matchesAssignee = assignee === 'all' || (task.assignee_id ?? '') === assignee;

    const matchesPriority = priority === 'all' || task.priority === priority;

    return matchesSearch && matchesAssignee && matchesPriority;
  });

  function openTask(taskId: string) {
    setParams({ task: taskId });
  }

  function addTask(status = 'todo') {
    setParams({ create: 'true', status });
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveId(null);

    if (dragDisabled || !event.over) return;

    const taskId = String(event.active.id);
    const overId = String(event.over.id);

    if (taskId === overId) return;

    const movingTask = projectTasks.find((task) => task.id === taskId);

    if (!movingTask) return;

    const destinationTask = projectTasks.find((task) => task.id === overId);

    const destinationStatus = overId.startsWith('column-')
      ? overId.replace('column-', '')
      : destinationTask?.status;

    if (
      !destinationStatus ||
      !WORKFLOW_STATUSES.some((status) => status.value === destinationStatus)
    ) {
      return;
    }

    const originalColumn = sortTasks(
      projectTasks.filter((task) => task.status === movingTask.status),
    );

    const destinationColumn = sortTasks(
      projectTasks.filter((task) => task.status === destinationStatus),
    ).filter((task) => task.id !== movingTask.id);

    let newPosition = destinationColumn.length;

    if (destinationTask) {
      const targetIndex = destinationColumn.findIndex((task) => task.id === destinationTask.id);

      if (targetIndex >= 0) {
        const activeRect = event.active.rect.current.translated;
        const overRect = event.over.rect;

        const isBelow = activeRect
          ? activeRect.top + activeRect.height / 2 > overRect.top + overRect.height / 2
          : false;

        newPosition = targetIndex + (isBelow ? 1 : 0);
      }
    }

    const oldPosition = originalColumn.findIndex((task) => task.id === movingTask.id);

    if (movingTask.status === destinationStatus && oldPosition === newPosition) {
      return;
    }

    destinationColumn.splice(newPosition, 0, {
      ...movingTask,
      status: destinationStatus,
    });

    const optimisticTasks = projectTasks.map((task) => {
      const destinationIndex = destinationColumn.findIndex((item) => item.id === task.id);

      if (destinationIndex >= 0) {
        return {
          ...task,
          status: destinationStatus,
          display_order: destinationIndex,
        };
      }

      if (movingTask.status !== destinationStatus && task.status === movingTask.status) {
        const sourceColumn = originalColumn.filter((item) => item.id !== movingTask.id);

        return {
          ...task,
          display_order: sourceColumn.findIndex((item) => item.id === task.id),
        };
      }

      return task;
    });

    setMoveError(null);
    setSaving(true);
    setPendingTasks(optimisticTasks);

    try {
      await moveTask(taskId, destinationStatus, newPosition);
      await refresh();
    } catch (err) {
      setMoveError(err instanceof Error ? err.message : 'Unable to move task.');
    } finally {
      setPendingTasks(null);
      setSaving(false);
    }
  }

  const activeTask = projectTasks.find((task) => task.id === activeId);

  return (
    <div className="projects-page">
      <PageHeading
        eyebrow={`Project / ${project.project_key}`}
        title={project.name}
        description={project.description ?? undefined}
        action={
          <Button onClick={() => addTask()}>
            <Plus size={16} />
            New task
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
          aria-label="Filter by priority"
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
          aria-label="Filter by assignee"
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
          <option value="display_order">Sort: Display order</option>
          <option value="task_key">Task ID</option>
          <option value="priority">Priority</option>
          <option value="due_date">Due date</option>
        </select>
      </div>

      {filtersActive && (
        <div className="kanban-notice">
          <span>Clear filters and restore display order to move tasks.</span>

          <button
            type="button"
            onClick={() => {
              setSearch('');
              setAssignee('all');
              setPriority('all');
              setSort('display_order');
            }}
          >
            Clear filters
          </button>
        </div>
      )}

      {moveError && (
        <p className="text-error" role="alert">
          {moveError}
        </p>
      )}

      {saving && (
        <p className="text-muted" role="status">
          Saving task position...
        </p>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={(event) => setActiveId(String(event.active.id))}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={(event) => void handleDragEnd(event)}
      >
        <div className="kanban-scroll">
          <div className="kanban-board" aria-busy={saving}>
            {WORKFLOW_STATUSES.map((status) => (
              <KanbanColumn
                key={status.value}
                status={status.value}
                label={status.label}
                color={status.color}
                tasks={sortTasks(filteredTasks.filter((task) => task.status === status.value))}
                data={data}
                disabled={dragDisabled}
                onOpen={openTask}
                onAdd={addTask}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeTask && (
            <div className="kanban-card kanban-overlay">
              <span className="text-muted">{activeTask.task_key}</span>
              <strong>{activeTask.title}</strong>
            </div>
          )}
        </DragOverlay>
      </DndContext>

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
