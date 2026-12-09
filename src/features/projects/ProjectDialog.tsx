import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X } from 'lucide-react';
import { Button } from '../../components/ui';
import { createProject, updateProject } from '../../services/project.service';
import type { Project, TeamMember } from '../../utils/task.utils';
import './Projects.css';

const colors = ['#C7A9F1', '#A9D5B4', '#E7C38F', '#BDB2C9', '#F0A6AA', '#7046B8'];

const projectSchema = z
  .object({
    name: z.string().trim().min(1, 'Project name is required').max(100),
    projectKey: z
      .string()
      .trim()
      .regex(/^[A-Z][A-Z0-9]{1,7}$/, 'Use 2–8 uppercase letters or numbers'),
    description: z.string().max(2000),
    ownerId: z.string(),
    startDate: z.string(),
    dueDate: z.string(),
    color: z.string(),
  })
  .refine((values) => !values.startDate || !values.dueDate || values.dueDate >= values.startDate, {
    path: ['dueDate'],
    message: 'Due date must be on or after the start date',
  });

type ProjectForm = z.infer<typeof projectSchema>;

interface ProjectDialogProps {
  workspaceId: string;
  project?: Project;
  team: TeamMember[];
  onClose: () => void;
  onSaved: () => void | Promise<void>;
}

export default function ProjectDialog({
  workspaceId,
  project,
  team,
  onClose,
  onSaved,
}: ProjectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      name: project?.name ?? '',
      projectKey: project?.project_key ?? '',
      description: project?.description ?? '',
      ownerId: project?.owner_id ?? '',
      startDate: project?.start_date ?? '',
      dueDate: project?.due_date ?? '',
      color: project?.color ?? colors[0],
    },
  });

  const selectedColor = useWatch({ control, name: 'color' });

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function submit(values: ProjectForm) {
    setError(null);

    const fields = {
      name: values.name.trim(),
      description: values.description.trim() || null,
      owner_id: values.ownerId || null,
      start_date: values.startDate || null,
      due_date: values.dueDate || null,
      color: values.color,
    };

    try {
      if (project) {
        await updateProject(workspaceId, project.id, fields);
      } else {
        await createProject({
          ...fields,
          workspace_id: workspaceId,
          project_key: values.projectKey.toUpperCase(),
        });
      }

      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="project-dialog"
      aria-labelledby="project-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isSubmitting) onClose();
      }}
    >
      <div className="project-dialog-heading">
        <div>
          <h2 id="project-dialog-title">{project ? 'Edit project' : 'New project'}</h2>
          <p className="text-muted">
            {project
              ? 'Update your project details.'
              : 'Bring a new initiative into your workspace.'}
          </p>
        </div>

        <button
          type="button"
          className="project-icon-button"
          aria-label="Close dialog"
          onClick={onClose}
          disabled={isSubmitting}
        >
          <X size={20} />
        </button>
      </div>

      <form className="project-form" onSubmit={handleSubmit(submit)}>
        <label className="project-field">
          Project name
          <input {...register('name')} placeholder="Enter project name" />
          {errors.name && <span className="text-error">{errors.name.message}</span>}
        </label>

        <label className="project-field">
          Project key
          <input
            {...register('projectKey')}
            placeholder="WEB"
            readOnly={Boolean(project)}
            maxLength={8}
            onChange={(event) =>
              setValue('projectKey', event.target.value.toUpperCase(), {
                shouldValidate: true,
              })
            }
          />
          {errors.projectKey && <span className="text-error">{errors.projectKey.message}</span>}
        </label>

        <label className="project-field">
          Description
          <textarea {...register('description')} rows={3} placeholder="Describe the project..." />
        </label>

        <label className="project-field">
          Project owner
          <select {...register('ownerId')}>
            <option value="">Unassigned</option>
            {team.map((member) => (
              <option key={member.id} value={member.id}>
                {member.full_name}
              </option>
            ))}
          </select>
        </label>

        <div className="project-form-row">
          <label className="project-field">
            Start date
            <input type="date" {...register('startDate')} />
          </label>

          <label className="project-field">
            Due date
            <input type="date" {...register('dueDate')} />
            {errors.dueDate && <span className="text-error">{errors.dueDate.message}</span>}
          </label>
        </div>

        <fieldset className="project-color-field">
          <legend>Project color</legend>

          <div className="project-color-options">
            {colors.map((color) => (
              <button
                type="button"
                key={color}
                className={`project-color-option ${selectedColor === color ? 'is-selected' : ''}`}
                style={{ backgroundColor: color }}
                aria-label={`Select color ${color}`}
                aria-pressed={selectedColor === color}
                onClick={() => setValue('color', color)}
              />
            ))}
          </div>
        </fieldset>

        {error && (
          <p className="text-error" role="alert">
            {error}
          </p>
        )}

        <div className="project-dialog-actions">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : project ? 'Save changes' : 'Create project'}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
