import { useEffect, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { api, ApiError } from './api';
import type { Project, Task, TaskPage } from './api';

type Filter = 'all' | 'open' | 'done';
type Editor = { kind: 'project'; project?: Project } | { kind: 'task'; task?: Task };

function Icon({ name }: { name: 'plus' | 'arrow' | 'edit' | 'trash' | 'close' | 'book' }) {
  const paths = {
    plus: 'M12 5v14M5 12h14',
    arrow: 'M5 12h14m-6-6 6 6-6 6',
    edit: 'm15 5 4 4M4 20l5-1L20 8l-4-4L5 15l-1 5Z',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5',
    close: 'm6 6 12 12M6 18 18 6',
    book: 'M4 4h6c2 0 2 2 2 2s0-2 2-2h6v15h-6c-2 0-2 1-2 1s0-1-2-1H4V4Zm8 2v14',
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-heading">
        <h2 id="dialog-title">{title}</h2>
        <button className="icon-button" aria-label="Close dialog" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

function EditorDialog({
  editor,
  projectId,
  onSaved,
  onClose,
}: {
  editor: Editor;
  projectId: number | null;
  onSaved: (project?: Project) => void;
  onClose: () => void;
}) {
  const existing = editor.kind === 'project' ? editor.project : editor.task;
  const [name, setName] = useState(
    editor.kind === 'project' ? (editor.project?.name ?? '') : (editor.task?.title ?? ''),
  );
  const [description, setDescription] = useState(
    editor.kind === 'project' ? (editor.project?.description ?? '') : '',
  );
  const [error, setError] = useState<ApiError | null>(null);
  const [saving, setSaving] = useState(false);
  const field = editor.kind === 'project' ? 'name' : 'title';

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editor.kind === 'project') {
        const project = await api<Project>(
          `/projects${existing ? `/${existing.id}` : ''}`,
          existing ? 'PATCH' : 'POST',
          { name, description },
        );
        onSaved(project);
      } else {
        await api(
          `/projects/${projectId}/tasks${existing ? `/${existing.id}` : ''}`,
          existing ? 'PATCH' : 'POST',
          { title: name },
        );
        onSaved();
      }
    } catch (failure) {
      setError(
        failure instanceof ApiError
          ? failure
          : new ApiError('Could not connect to the API. Please try again.'),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      title={`${existing ? 'Edit' : 'New'} ${editor.kind}`}
      onClose={() => {
        if (!saving) onClose();
      }}
    >
      <form onSubmit={submit} noValidate>
        <label htmlFor="editor-name">{editor.kind === 'project' ? 'Project name' : 'Task title'}</label>
        <input
          id="editor-name"
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={editor.kind === 'project' ? 100 : 200}
          aria-invalid={Boolean(error?.fields[field])}
          aria-describedby={error?.fields[field] ? 'field-error' : undefined}
          placeholder={editor.kind === 'project' ? 'A new beginning…' : 'What is the next small step?'}
        />
        {error?.fields[field] && (
          <p id="field-error" className="field-error">
            {error.fields[field]}
          </p>
        )}
        {editor.kind === 'project' && (
          <>
            <label htmlFor="editor-description">
              A little context <span className="muted">(optional)</span>
            </label>
            <textarea
              id="editor-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={500}
              rows={3}
            />
          </>
        )}
        {error && (
          <p role="alert" className="field-error">
            {error.message}
          </p>
        )}
        <div className="dialog-actions">
          <button type="button" className="button secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button className="button primary" disabled={saving}>
            {saving ? 'Saving…' : existing ? 'Save changes' : `Create ${editor.kind}`}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<number | null>(null);
  const [tasks, setTasks] = useState<TaskPage | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState<Editor | null>(null);
  const [deletion, setDeletion] = useState<{ kind: 'project' | 'task'; id: number; name: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const project = projects.find((item) => item.id === projectId);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api<Project[]>('/projects', 'GET', undefined, controller.signal),
      api<{ selectedProjectId: number | null }>('/session', 'GET', undefined, controller.signal),
    ])
      .then(([items, preferences]) => {
        setProjects(items);
        setProjectId(
          items.find((item) => item.id === preferences.selectedProjectId)?.id ?? items[0]?.id ?? null,
        );
        setError('');
      })
      .catch((failure) => {
        if (!controller.signal.aborted)
          setError(
            failure instanceof ApiError
              ? failure.message
              : 'The notebook could not connect. Check that the API is running.',
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (projectId === null) return;
    const controller = new AbortController();
    api<TaskPage>(
      `/projects/${projectId}/tasks?status=${filter}&page=${page}`,
      'GET',
      undefined,
      controller.signal,
    )
      .then((result) => {
        if (page > 1 && result.items.length === 0) setPage(page - 1);
        else setTasks(result);
      })
      .catch((failure) => {
        if (!controller.signal.aborted)
          setError(failure instanceof ApiError ? failure.message : 'Could not load tasks. Please try again.');
      });
    return () => controller.abort();
  }, [projectId, filter, page, revision]);

  function showError(failure: unknown) {
    setError(
      failure instanceof ApiError ? failure.message : 'Could not connect to the API. Please try again.',
    );
  }

  async function selectProject(id: number) {
    setBusy(true);
    setError('');
    try {
      await api('/session', 'PUT', { selectedProjectId: id });
      setProjectId(id);
      setTasks(null);
      setFilter('all');
      setPage(1);
      setRevision((value) => value + 1);
      setNavigationOpen(false);
    } catch (failure) {
      showError(failure);
    } finally {
      setBusy(false);
    }
  }

  async function saved(savedProject?: Project) {
    setEditor(null);
    setError('');
    if (savedProject) {
      setProjects((items) =>
        items.some((item) => item.id === savedProject.id)
          ? items.map((item) => (item.id === savedProject.id ? savedProject : item))
          : [...items, savedProject],
      );
      await selectProject(savedProject.id);
    } else {
      setFilter('all');
      setPage(1);
      setRevision((value) => value + 1);
      setTasks(null);
    }
  }

  async function toggleTask(task: Task) {
    const previous = tasks;
    setBusy(true);
    setError('');
    setTasks(
      (current) =>
        current && {
          ...current,
          items: current.items.map((item) =>
            item.id === task.id ? { ...item, completed: !item.completed } : item,
          ),
        },
    );
    try {
      await api(`/projects/${projectId}/tasks/${task.id}`, 'PATCH', { completed: !task.completed });
      setRevision((value) => value + 1);
    } catch (failure) {
      setTasks(previous);
      showError(failure);
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem() {
    if (!deletion) return;
    setBusy(true);
    setError('');
    try {
      const url =
        deletion.kind === 'project'
          ? `/projects/${deletion.id}`
          : `/projects/${projectId}/tasks/${deletion.id}`;
      await api(url, 'DELETE');
      if (deletion.kind === 'project') {
        const remaining = projects.filter((item) => item.id !== deletion.id);
        setProjects(remaining);
        setProjectId(remaining[0]?.id ?? null);
        setPage(1);
        setFilter('all');
      }
      setTasks(null);
      setRevision((value) => value + 1);
      setDeletion(null);
    } catch (failure) {
      showError(failure);
    } finally {
      setBusy(false);
    }
  }

  async function forgetSelection() {
    setBusy(true);
    try {
      await api('/session', 'DELETE');
      setError('');
      setProjectId(projects[0]?.id ?? null);
      setTasks(null);
      setPage(1);
      setFilter('all');
      setRevision((value) => value + 1);
    } catch (failure) {
      showError(failure);
    } finally {
      setBusy(false);
    }
  }

  const totalPages = tasks ? Math.max(1, Math.ceil(tasks.total / tasks.pageSize)) : 1;

  return (
    <div className="notebook">
      <aside className={`sidebar ${navigationOpen ? 'is-open' : ''}`}>
        <a
          className="brand"
          href="https://github.com/biggora/caminte-examples"
          target="_blank"
          rel="noreferrer"
          aria-label="CaminteJS examples on GitHub"
        >
          <span className="brand-mark">
            <Icon name="book" />
          </span>
          <span>
            caminte<span className="brand-caption">A PROJECT NOTEBOOK</span>
          </span>
        </a>
        <button
          className="mobile-toggle button secondary"
          onClick={() => setNavigationOpen(!navigationOpen)}
          aria-expanded={navigationOpen}
          aria-controls="project-navigation"
        >
          {navigationOpen ? 'Close projects' : 'Your projects'}{' '}
          <Icon name={navigationOpen ? 'close' : 'plus'} />
        </button>
        <div id="project-navigation" className="sidebar-body">
          <div className="section-label">
            YOUR PROJECTS <span>{String(projects.length).padStart(2, '0')}</span>
          </div>
          <nav aria-label="Projects">
            {projects.map((item, index) => (
              <button
                key={item.id}
                className={`project-link ${item.id === projectId ? 'active' : ''}`}
                aria-current={item.id === projectId ? 'page' : undefined}
                onClick={() => void selectProject(item.id)}
                disabled={busy}
              >
                <span className="project-number">{String(index + 1).padStart(2, '0')}</span>
                <span>{item.name}</span>
                <span className="project-dot" />
              </button>
            ))}
          </nav>
          <button className="new-project" onClick={() => setEditor({ kind: 'project' })} disabled={busy}>
            <Icon name="plus" /> New project
          </button>
          <div className="sidebar-note">
            <span className="small-spark">✳</span>
            <p>
              A place for the work
              <br />
              that matters to you.
            </p>
            <span className="note-line" />
          </div>
          <div className="sidebar-footer">
            <span className="status-dot" /> A local, shared workspace
            <button onClick={() => void forgetSelection()} disabled={busy} className="text-button">
              Forget project selection
            </button>
          </div>
        </div>
      </aside>

      <main>
        <header className="topbar">
          <span>
            WORKSPACE <span className="slash">/</span> PROJECTS
          </span>
          <a href="https://github.com/biggora/caminte-examples#readme" target="_blank" rel="noreferrer">
            The example guide <Icon name="arrow" />
          </a>
        </header>
        <section className="introduction">
          <div>
            <p className="eyebrow">A LITTLE CLARITY. A LITTLE PROGRESS.</p>
            <h1>
              Good things
              <br />
              start <em>small.</em>
            </h1>
          </div>
          <div className="intro-note">
            <span className="sun" aria-hidden="true">
              ✳
            </span>
            <p>
              One project.
              <br />
              One next step.
              <br />
              Room to make it happen.
            </p>
          </div>
        </section>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>
            <button
              className="text-button"
              onClick={() => {
                setError('');
                setRetry((value) => value + 1);
                setRevision((value) => value + 1);
              }}
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <p className="loading" role="status">
            Opening your notebook…
          </p>
        ) : project ? (
          <section className="project-section" aria-labelledby="project-heading">
            <div className="project-heading">
              <div>
                <p className="eyebrow">ON YOUR DESK</p>
                <h2 id="project-heading">{project.name}</h2>
                <p className="project-description">
                  {project.description || 'Every good project begins with a first step.'}
                </p>
              </div>
              <div className="project-actions">
                <button
                  className="icon-button"
                  aria-label="Edit project"
                  onClick={() => setEditor({ kind: 'project', project })}
                  disabled={busy}
                >
                  <Icon name="edit" />
                </button>
                <button
                  className="icon-button"
                  aria-label="Delete project"
                  onClick={() => setDeletion({ kind: 'project', id: project.id, name: project.name })}
                  disabled={busy}
                >
                  <Icon name="trash" />
                </button>
              </div>
            </div>
            <div className="task-toolbar">
              <div className="filters" role="group" aria-label="Filter tasks">
                {(['all', 'open', 'done'] as const).map((value) => (
                  <button
                    key={value}
                    aria-pressed={filter === value}
                    onClick={() => {
                      if (filter !== value) {
                        setFilter(value);
                        setPage(1);
                        setTasks(null);
                      }
                    }}
                    disabled={busy}
                  >
                    <span>{value === 'all' ? 'All tasks' : value === 'open' ? 'To do' : 'Done'}</span>
                    <span className="filter-count">
                      {tasks
                        ? value === 'all'
                          ? tasks.all
                          : value === 'open'
                            ? tasks.all - tasks.completed
                            : tasks.completed
                        : '–'}
                    </span>
                  </button>
                ))}
              </div>
              <button className="button primary" onClick={() => setEditor({ kind: 'task' })} disabled={busy}>
                <Icon name="plus" /> New task
              </button>
            </div>
            <div className="task-list" aria-busy={!tasks}>
              {!tasks ? (
                <p className="loading" role="status">
                  Getting your tasks…
                </p>
              ) : tasks.items.length ? (
                <ul>
                  {tasks.items.map((task) => (
                    <li key={task.id} className={task.completed ? 'is-completed' : ''}>
                      <label className="task-label">
                        <input
                          type="checkbox"
                          checked={task.completed}
                          onChange={() => void toggleTask(task)}
                          aria-label={`${task.completed ? 'Reopen' : 'Complete'} ${task.title}`}
                          disabled={busy}
                        />
                        <span>{task.title}</span>
                      </label>
                      <div className="task-actions">
                        <span className="task-state">{task.completed ? 'DONE' : 'TO DO'}</span>
                        <button
                          className="icon-button"
                          aria-label={`Edit ${task.title}`}
                          onClick={() => setEditor({ kind: 'task', task })}
                          disabled={busy}
                        >
                          <Icon name="edit" />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={`Delete ${task.title}`}
                          onClick={() => setDeletion({ kind: 'task', id: task.id, name: task.title })}
                          disabled={busy}
                        >
                          <Icon name="trash" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-state">
                  <Icon name="book" />
                  <h3>
                    {filter === 'all'
                      ? 'A fresh page.'
                      : filter === 'done'
                        ? 'Good things take a first step.'
                        : 'A little breathing room.'}
                  </h3>
                  <p>
                    {filter === 'all'
                      ? 'Add your first task and give this project a direction.'
                      : filter === 'done'
                        ? 'Complete a task to see it here.'
                        : 'No open tasks. Enjoy the progress you have made.'}
                  </p>
                </div>
              )}
            </div>
            <div className="task-footer">
              <span>{tasks ? `${tasks.completed} of ${tasks.all} tasks complete` : 'Loading progress…'}</span>
              <div className="pagination">
                <button
                  aria-label="Previous page"
                  disabled={!tasks || page <= 1 || busy}
                  onClick={() => {
                    setPage(page - 1);
                    setTasks(null);
                  }}
                >
                  ←
                </button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <button
                  aria-label="Next page"
                  disabled={!tasks || page >= totalPages || busy}
                  onClick={() => {
                    setPage(page + 1);
                    setTasks(null);
                  }}
                >
                  →
                </button>
              </div>
            </div>
          </section>
        ) : (
          <section className="empty-state no-projects">
            <Icon name="book" />
            <h2>Your next idea belongs here.</h2>
            <p>Create a project, add a few tasks, and make a little progress.</p>
            <button className="button primary" onClick={() => setEditor({ kind: 'project' })}>
              <Icon name="plus" /> Create your first project
            </button>
          </section>
        )}

        <footer className="page-footer">
          <span>BUILT WITH CAMINTEJS</span>
          <span>Keep it simple. Make it yours.</span>
        </footer>
      </main>
      {editor && (
        <EditorDialog
          editor={editor}
          projectId={projectId}
          onSaved={(value) => void saved(value)}
          onClose={() => setEditor(null)}
        />
      )}
      {deletion && (
        <Dialog
          title={`Delete ${deletion.kind}?`}
          onClose={() => {
            if (!busy) setDeletion(null);
          }}
        >
          <p className="delete-description">
            “{deletion.name}” will be deleted
            {deletion.kind === 'project' ? ' together with all of its tasks' : ''}. This cannot be undone.
          </p>
          {error && <p role="alert" className="field-error">{error}</p>}
          <div className="dialog-actions">
            <button className="button secondary" onClick={() => setDeletion(null)} disabled={busy}>
              Keep it
            </button>
            <button className="button danger" onClick={() => void deleteItem()} disabled={busy}>
              {busy ? 'Deleting…' : `Delete ${deletion.kind}`}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
