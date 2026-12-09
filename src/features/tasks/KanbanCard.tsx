import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, ListChecks } from 'lucide-react';
import { Avatar, PriorityIndicator } from '../../components/ui';
import type { TaskData } from '../../services/task.service';
import { formatDueDate, isOverdue, type Task } from '../../utils/task.utils';

interface KanbanCardProps {
  task: Task;
  data: TaskData;
  disabled: boolean;
  onOpen: () => void;
}

export default function KanbanCard({ task, data, disabled, onOpen }: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled,
    data: {
      type: 'task',
      status: task.status,
    },
  });

  const assignee = data.team.find((member) => member.id === task.assignee_id);

  const labelIds = data.taskLabels
    .filter((entry) => entry.task_id === task.id)
    .map((entry) => entry.label_id);

  const labels = data.labels.filter((label) => labelIds.includes(label.id));

  const subtasks = data.subtasks.filter((subtask) => subtask.task_id === task.id);

  const completedSubtasks = subtasks.filter((subtask) => subtask.is_completed).length;

  return (
    <article
      ref={setNodeRef}
      className={`kanban-card ${isDragging ? 'is-dragging' : ''}`}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      <div className="kanban-card-top">
        <span className="text-muted">{task.task_key}</span>
        <PriorityIndicator priority={task.priority} />

        <button
          type="button"
          className="kanban-drag-handle"
          disabled={disabled}
          aria-label={`Move ${task.title}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={16} />
        </button>
      </div>

      <button type="button" className="kanban-card-title" onClick={onOpen}>
        {task.title}
      </button>

      {labels.length > 0 && (
        <div className="kanban-labels">
          {labels.map((label) => (
            <span
              key={label.id}
              className="kanban-label"
              style={{
                color: label.color ?? 'var(--color-lavender)',
              }}
            >
              {label.name}
            </span>
          ))}
        </div>
      )}

      <div className="kanban-card-meta">
        <span className={isOverdue(task) ? 'text-error' : 'text-muted'}>
          {formatDueDate(task.due_date)}
        </span>

        {subtasks.length > 0 && (
          <span className="kanban-subtasks text-muted">
            <ListChecks size={14} aria-hidden="true" />
            {completedSubtasks}/{subtasks.length} subtasks
          </span>
        )}
      </div>

      <div className="kanban-assignee">
        <Avatar name={assignee?.full_name ?? 'Unassigned'} src={assignee?.avatar_url} size={24} />
        <span className="text-muted text-truncate">{assignee?.full_name ?? 'Unassigned'}</span>
      </div>
    </article>
  );
}
