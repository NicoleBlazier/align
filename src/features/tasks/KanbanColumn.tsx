import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import type { TaskData } from '../../services/task.service';
import type { Task } from '../../utils/task.utils';
import KanbanCard from './KanbanCard';

interface KanbanColumnProps {
  status: string;
  label: string;
  color: string;
  tasks: Task[];
  data: TaskData;
  disabled: boolean;
  onOpen: (taskId: string) => void;
  onAdd: (status: string) => void;
}

export default function KanbanColumn({
  status,
  label,
  color,
  tasks,
  data,
  disabled,
  onOpen,
  onAdd,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column-${status}`,
    disabled,
    data: {
      type: 'column',
      status,
    },
  });

  return (
    <section
      ref={setNodeRef}
      className={`kanban-column ${isOver ? 'is-over' : ''}`}
      aria-label={`${label}: ${tasks.length} tasks`}
    >
      <div className="kanban-column-heading">
        <span className="kanban-status-dot" style={{ backgroundColor: color }} />
        <h3>{label}</h3>
        <span className="kanban-count">{tasks.length}</span>
      </div>

      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="kanban-column-cards">
          {tasks.map((task) => (
            <KanbanCard
              key={task.id}
              task={task}
              data={data}
              disabled={disabled}
              onOpen={() => onOpen(task.id)}
            />
          ))}

          {!tasks.length && <div className="kanban-empty">No tasks in this column</div>}
        </div>
      </SortableContext>

      <button type="button" className="kanban-add-task" onClick={() => onAdd(status)}>
        <Plus size={15} />
        Add task
      </button>
    </section>
  );
}
