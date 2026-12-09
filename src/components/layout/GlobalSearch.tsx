import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Folder, ListTodo, Search, X } from 'lucide-react';
import { useWorkspaceStore } from '../../stores/workspace.store';
import { useTaskData } from '../../hooks/useTaskData';
import './GlobalSearch.css';

function SearchDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();

  const projects = useWorkspaceStore((state) => state.projects);
  const { data, error, loading } = useTaskData();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) dialog.showModal();

    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const term = query.trim().toLowerCase();

  const projectResults = term
    ? projects
        .filter((project) =>
          [project.name, project.project_key, project.description ?? ''].some((value) =>
            value.toLowerCase().includes(term),
          ),
        )
        .slice(0, 6)
    : [];

  const taskResults = term
    ? (data?.tasks ?? [])
        .filter((task) =>
          [task.title, task.task_key, task.description ?? ''].some((value) =>
            value.toLowerCase().includes(term),
          ),
        )
        .slice(0, 10)
    : [];

  function openResult(path: string) {
    onClose();
    navigate(path);
  }

  return (
    <dialog
      ref={dialogRef}
      className="global-search-dialog"
      aria-label="Search workspace"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="global-search-dialog-header">
        <Search size={20} aria-hidden="true" />

        <input
          type="search"
          value={query}
          autoFocus
          aria-label="Search projects and tasks"
          placeholder="Search projects and tasks..."
          onChange={(event) => setQuery(event.target.value)}
        />

        <button
          type="button"
          className="project-icon-button"
          aria-label="Close search"
          onClick={onClose}
        >
          <X size={18} />
        </button>
      </div>

      <div className="global-search-results">
        {!term && <p className="text-muted">Enter a project name, task name or identifier.</p>}

        {projectResults.length > 0 && (
          <section>
            <h3>Projects</h3>

            {projectResults.map((project) => (
              <button
                type="button"
                className="global-search-result"
                key={project.id}
                onClick={() => openResult(`/projects/${project.id}`)}
              >
                <Folder size={18} aria-hidden="true" />

                <span>
                  <strong>{project.name}</strong>
                  <small>{project.project_key}</small>
                </span>
              </button>
            ))}
          </section>
        )}

        {taskResults.length > 0 && (
          <section>
            <h3>Tasks</h3>

            {taskResults.map((task) => (
              <button
                type="button"
                className="global-search-result"
                key={task.id}
                onClick={() => openResult(`/projects/${task.project_id}/tasks?task=${task.id}`)}
              >
                <ListTodo size={18} aria-hidden="true" />

                <span>
                  <strong>{task.title}</strong>
                  <small>{task.task_key}</small>
                </span>
              </button>
            ))}
          </section>
        )}

        {loading && (
          <p className="text-muted" role="status">
            Loading tasks...
          </p>
        )}

        {error && (
          <p className="text-error" role="alert">
            Task search is temporarily unavailable.
          </p>
        )}

        {term && !loading && !error && !projectResults.length && !taskResults.length && (
          <p className="text-muted">No matching results.</p>
        )}
      </div>

      <div className="global-search-dialog-footer">Search your workspace · Press Esc to close</div>
    </dialog>
  );
}

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((value) => !value);
      }
    }

    window.addEventListener('keydown', handleShortcut);

    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  return (
    <>
      <button
        type="button"
        className="global-search global-search-trigger"
        aria-label="Search workspace"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Search size={17} aria-hidden="true" />
        <span>Search anything...</span>
        <kbd>⌘ / Ctrl K</kbd>
      </button>

      {open && <SearchDialog onClose={() => setOpen(false)} />}
    </>
  );
}
