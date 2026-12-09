import { formatActivityAction } from '../../utils/activity.utils';
import { useEffect, useRef, useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { Avatar, Button } from '../../components/ui';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import {
  createTask,
  updateTask,
  deleteTask,
  moveTask,
  createSubtask,
  toggleSubtask,
  deleteSubtask,
  assignTaskLabel,
  removeTaskLabel,
  getTaskActivity,
  type TaskData,
} from '../../services/task.service';
import {
  WORKFLOW_STATUSES,
  formatActivityTime,
  type Project,
  type Task,
} from '../../utils/task.utils';
import './TaskListPage.css';

interface TaskDialogProps {
  workspaceId: string;
  project: Project;
  task?: Task;
  data: TaskData;
  initialStatus?: string;
  initialAssignee?: string;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

type ActivityEntry = Awaited<ReturnType<typeof getTaskActivity>>[number];

export default function TaskDialog({
  workspaceId,
  project,
  task,
  data,
  initialStatus = 'todo',
  initialAssignee = '',
  onClose,
  onSaved,
}: TaskDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [title, setTitle] = useState(task?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [status, setStatus] = useState(
    task?.status ??
      (WORKFLOW_STATUSES.some((item) => item.value === initialStatus) ? initialStatus : 'todo'),
  );
  const [priority, setPriority] = useState(task?.priority ?? 'medium');
  const [assignee, setAssignee] = useState(task?.assignee_id ?? initialAssignee);
  const [dueDate, setDueDate] = useState(task?.due_date ?? '');

  const [selectedLabels, setSelectedLabels] = useState<string[]>(
    data.taskLabels.filter((item) => item.task_id === task?.id).map((item) => item.label_id),
  );

  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [activityError, setActivityError] = useState(false);
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [createdTaskId, setCreatedTaskId] = useState<string | null>(null);

  const taskId = task?.id ?? createdTaskId;

  const subtasks = data.subtasks.filter((item) => item.task_id === taskId);

  const completed = subtasks.filter((item) => item.is_completed).length;

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) dialog.showModal();

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (!taskId) return;

    let cancelled = false;

    getTaskActivity(workspaceId, taskId)
      .then((result) => {
        if (!cancelled) setActivity(result);
      })
      .catch(() => {
        if (!cancelled) setActivityError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [workspaceId, taskId]);

  function changeLabel(labelId: string) {
    setSelectedLabels((current) =>
      current.includes(labelId) ? current.filter((id) => id !== labelId) : [...current, labelId],
    );
  }

  function closeEditor() {
    if (saving) return;

    const originalLabels = data.taskLabels
      .filter((item) => item.task_id === taskId)
      .map((item) => item.label_id)
      .sort()
      .join(',');

    const dirty =
      title !== (task?.title ?? '') ||
      description !== (task?.description ?? '') ||
      priority !== (task?.priority ?? 'medium') ||
      assignee !== (task?.assignee_id ?? initialAssignee) ||
      dueDate !== (task?.due_date ?? '') ||
      status !== (task?.status ?? initialStatus) ||
      [...selectedLabels].sort().join(',') !== originalLabels;

    if (!dirty || window.confirm('Discard unsaved task changes?')) {
      onClose();
    }
  }

  async function save() {
    if (!title.trim()) {
      setError('Task name is required.');
      return;
    }

    setSaving(true);
    setError(null);

    let savedId = taskId;

    try {
      const fields = {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        assignee_id: assignee || null,
        due_date: dueDate || null,
      };

      const destinationTasks = data.tasks.filter(
        (item) => item.project_id === project.id && item.status === status && item.id !== savedId,
      );

      if (savedId) {
        const existing = data.tasks.find((item) => item.id === savedId);

        await updateTask(workspaceId, savedId, fields);

        if (existing && existing.status !== status) {
          await moveTask(savedId, status, destinationTasks.length);
        }
      } else {
        const result = await createTask({
          ...fields,
          workspace_id: workspaceId,
          project_id: project.id,
          task_key: '',
          status,
          display_order: Math.max(-1, ...destinationTasks.map((item) => item.display_order)) + 1,
        });

        savedId = result.id;
        setCreatedTaskId(result.id);
      }

      const existingLabels = data.taskLabels
        .filter((item) => item.task_id === savedId)
        .map((item) => item.label_id);

      for (const labelId of existingLabels) {
        if (!selectedLabels.includes(labelId)) {
          await removeTaskLabel(workspaceId, savedId, labelId);
        }
      }

      for (const labelId of selectedLabels) {
        if (!existingLabels.includes(labelId)) {
          await assignTaskLabel(workspaceId, savedId, labelId);
        }
      }

      await onSaved();
      onClose();
    } catch (err) {
      setError(
        `${err instanceof Error ? err.message : 'Unable to save task.'}
Some changes may already have been saved. Review them before retrying.`,
      );

      await onSaved();
    } finally {
      setSaving(false);
    }
  }

  async function runSubtaskAction(action: () => Promise<unknown>) {
    setSaving(true);
    setError(null);

    try {
      await action();
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update subtask.');
    } finally {
      setSaving(false);
    }
  }

  async function addSubtask() {
    if (!taskId || !subtaskTitle.trim()) return;

    await runSubtaskAction(async () => {
      await createSubtask({
        workspace_id: workspaceId,
        task_id: taskId,
        title: subtaskTitle.trim(),
      });

      setSubtaskTitle('');
    });
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        className={`task-editor ${task ? 'task-editor--drawer' : ''}`}
        aria-labelledby="task-editor-heading"
        onCancel={(event) => {
          event.preventDefault();
          closeEditor();
        }}
      >
        <div className="task-editor-header">
          <div>
            {task && <p className="text-muted">{task.task_key}</p>}

            <h2 id="task-editor-heading">{task ? 'Task details' : 'New task'}</h2>
          </div>

          <button
            type="button"
            className="project-icon-button"
            aria-label="Close task editor"
            onClick={closeEditor}
            disabled={saving}
          >
            <X size={20} />
          </button>
        </div>

        <form
          className="task-editor-form"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <div className="task-editor-body">
            <label className="project-field">
              Task name
              <input
                value={title}
                required
                maxLength={200}
                placeholder="Enter task name"
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>

            <label className="project-field">
              Description
              <textarea
                value={description}
                rows={4}
                placeholder="Describe the task..."
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>

            <div className="task-editor-fields">
              <label className="project-field">
                Status
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                  {WORKFLOW_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="project-field">
                Priority
                <select value={priority} onChange={(event) => setPriority(event.target.value)}>
                  <option value="urgent">Urgent</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>

              <label className="project-field">
                Assignee
                <select value={assignee} onChange={(event) => setAssignee(event.target.value)}>
                  <option value="">Unassigned</option>
                  {data.team.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.full_name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="project-field">
                Project
                <input value={project.name} readOnly />
              </label>

              <label className="project-field">
                Due date
                <input
                  type="date"
                  value={dueDate}
                  onChange={(event) => setDueDate(event.target.value)}
                />
              </label>
            </div>

            <fieldset className="task-label-fieldset">
              <legend>Labels</legend>

              <div className="task-label-options">
                {data.labels.map((label) => (
                  <label
                    key={label.id}
                    className={`task-label-option ${
                      selectedLabels.includes(label.id) ? 'is-selected' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedLabels.includes(label.id)}
                      onChange={() => changeLabel(label.id)}
                    />

                    <span style={{ color: label.color ?? undefined }}>{label.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {taskId && (
              <section className="task-editor-section">
                <div className="flex-between">
                  <h3>Subtasks</h3>
                  <span className="text-muted">
                    {completed}/{subtasks.length}
                  </span>
                </div>

                {subtasks.map((subtask) => (
                  <div className="task-subtask-row" key={subtask.id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={subtask.is_completed}
                        disabled={saving}
                        onChange={(event) => {
                          const checked = event.target.checked;

                          void runSubtaskAction(() =>
                            toggleSubtask(workspaceId, subtask.id, checked),
                          );
                        }}
                      />

                      <span>{subtask.title}</span>
                    </label>

                    <button
                      type="button"
                      className="project-icon-button"
                      aria-label={`Remove ${subtask.title}`}
                      disabled={saving}
                      onClick={() => {
                        if (window.confirm('Remove this subtask?')) {
                          void runSubtaskAction(() => deleteSubtask(workspaceId, subtask.id));
                        }
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}

                <div className="task-add-subtask">
                  <input
                    value={subtaskTitle}
                    placeholder="Add a subtask..."
                    aria-label="New subtask name"
                    onChange={(event) => setSubtaskTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        void addSubtask();
                      }
                    }}
                  />

                  <Button
                    variant="secondary"
                    disabled={saving || !subtaskTitle.trim()}
                    onClick={() => void addSubtask()}
                  >
                    <Plus size={16} /> Add
                  </Button>
                </div>

                <p className="text-muted">Subtask changes are saved immediately.</p>
              </section>
            )}

            {task && (
              <section className="task-editor-section">
                <div className="task-timestamps text-muted">
                  <span>Created {formatActivityTime(task.created_at)}</span>
                  <span>Updated {formatActivityTime(task.updated_at)}</span>
                </div>

                <h3>Activity</h3>

                {activity.map((entry) => {
                  const actor = data.team.find((member) => member.id === entry.actor_id);

                  return (
                    <div className="task-activity-row" key={entry.id}>
                      <Avatar
                        name={actor?.full_name ?? 'Unknown actor'}
                        src={actor?.avatar_url}
                        size={28}
                      />

                      <div>
                        <p>
                          {actor?.full_name ?? 'Unknown actor'} · {formatActivityAction(entry)}
                        </p>

                        <span className="text-muted">{formatActivityTime(entry.created_at)}</span>
                      </div>
                    </div>
                  );
                })}

                {activityError && <p className="text-error">Unable to load activity.</p>}

                {!activity.length && !activityError && (
                  <p className="text-muted">No recent activity.</p>
                )}
              </section>
            )}

            {error && (
              <p className="text-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="task-editor-footer">
            {taskId ? (
              <Button variant="danger" disabled={saving} onClick={() => setConfirmDelete(true)}>
                Delete task
              </Button>
            ) : (
              <Button variant="secondary" disabled={saving} onClick={closeEditor}>
                Cancel
              </Button>
            )}

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : taskId ? 'Save changes' : 'Create task'}
            </Button>
          </div>
        </form>
      </dialog>

      {confirmDelete && taskId && (
        <ConfirmDialog
          title="Delete task?"
          description={`Permanently delete "${title}" and its associated subtasks? This action cannot be undone.`}
          onClose={() => setConfirmDelete(false)}
          onConfirm={async () => {
            await deleteTask(workspaceId, taskId);
            await onSaved();
            onClose();
          }}
        />
      )}
    </>
  );
}
