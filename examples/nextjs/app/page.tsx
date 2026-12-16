import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getDatabase } from '../lib/database';
import { MutationForm } from './mutation-form';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function positiveNumber(value: string | string[] | undefined, fallback: number) {
  if (value === undefined) return fallback;
  if (
    typeof value !== 'string' ||
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < 1
  )
    notFound();
  return Number(value);
}

export default async function Notebook({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const { Project, Task } = await getDatabase();
  const projects = await Project.all({ order: 'id ASC' });
  const selectedId = positiveNumber(query.project, projects[0]?.id ?? 0);
  const project = projects.find((item) => item.id === selectedId);
  if (query.project !== undefined && !project) notFound();
  const status = query.status ?? 'all';
  if (status !== 'all' && status !== 'open' && status !== 'done') notFound();
  const requestedPage = positiveNumber(query.page, 1);
  const where: { projectId: number; completed?: boolean } = { projectId: selectedId };
  if (status !== 'all') where.completed = status === 'done';
  const [total, all, done] = project
    ? await Promise.all([
        Task.count(where),
        Task.count({ projectId: selectedId }),
        Task.count({ projectId: selectedId, completed: true }),
      ])
    : [0, 0, 0];
  const pages = Math.max(1, Math.ceil(total / 8));
  const page = Math.min(requestedPage, pages);
  const tasks = project ? await Task.all({ where, order: 'id DESC', skip: (page - 1) * 8, limit: 8 }) : [];
  const pageUrl = (value: number) => `/?project=${selectedId}&status=${status}&page=${value}`;

  return (
    <div className="notebook">
      <aside>
        <Link href="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            c.
          </span>
          <span>
            caminte<small>THE NEXT CHAPTER</small>
          </span>
        </Link>
        <div className="section-label">
          YOUR PROJECTS <span>{String(projects.length).padStart(2, '0')}</span>
        </div>
        <nav aria-label="Projects">
          {projects.map((item, index) => (
            <Link
              key={item.id}
              href={`/?project=${item.id}`}
              aria-current={item.id === selectedId ? 'page' : undefined}
            >
              <span>{String(index + 1).padStart(2, '0')}</span>
              {item.name}
            </Link>
          ))}
        </nav>
        <details className="new-project">
          <summary>＋ New project</summary>
          <MutationForm label="Create project">
            <input type="hidden" name="intent" value="create-project" />
            <label htmlFor="project-name">Project name</label>
            <input id="project-name" name="name" maxLength={100} placeholder="A new beginning…" />
            <label htmlFor="project-description">
              Description <small>(optional)</small>
            </label>
            <textarea id="project-description" name="description" maxLength={500} rows={3} />
          </MutationForm>
        </details>
        <div className="aside-note">
          <span aria-hidden="true">✳</span>
          <p>
            A place for the work
            <br />
            that matters to you.
          </p>
          <small>A local, shared notebook.</small>
        </div>
      </aside>

      <main>
        <header className="topbar">
          <span>WORKSPACE / NEXT CHAPTER</span>
          <a href="https://github.com/biggora/caminte-examples" target="_blank" rel="noreferrer">
            The example guide ↗
          </a>
        </header>
        <section className="introduction">
          <div>
            <p className="eyebrow">A LITTLE CLARITY. A LITTLE PROGRESS.</p>
            <h1>
              Make room
              <br />
              for <em>what’s next.</em>
            </h1>
          </div>
          <span className="sun" aria-hidden="true">
            ✳
          </span>
        </section>

        {project ? (
          <section className="project" aria-labelledby="project-heading">
            <p className="eyebrow">ON YOUR DESK</p>
            <h2 id="project-heading">{project.name}</h2>
            <p className="description">
              {project.description || 'Every good project begins with a first step.'}
            </p>
            <details className="project-settings">
              <summary>Project settings</summary>
              <div className="settings-content">
                <MutationForm label="Save project" key={project.name + project.description}>
                  <input type="hidden" name="intent" value="edit-project" />
                  <input type="hidden" name="projectId" value={project.id} />
                  <label htmlFor="edit-project-name">Project name</label>
                  <input id="edit-project-name" name="name" defaultValue={project.name} maxLength={100} />
                  <label htmlFor="edit-project-description">Description</label>
                  <textarea
                    id="edit-project-description"
                    name="description"
                    defaultValue={project.description}
                    maxLength={500}
                    rows={2}
                  />
                </MutationForm>
                <MutationForm
                  label="Delete project"
                  className="danger"
                  confirmation={`Delete “${project.name}” and all of its tasks?`}
                >
                  <input type="hidden" name="intent" value="delete-project" />
                  <input type="hidden" name="projectId" value={project.id} />
                  <p>This deletes the project and its tasks.</p>
                </MutationForm>
              </div>
            </details>

            <div className="toolbar">
              <nav className="filters" aria-label="Task status">
                {(['all', 'open', 'done'] as const).map((value) => (
                  <Link
                    key={value}
                    href={`/?project=${project.id}&status=${value}`}
                    aria-current={status === value ? 'page' : undefined}
                  >
                    {value === 'all' ? 'All tasks' : value === 'open' ? 'To do' : 'Done'}{' '}
                    <span>{value === 'all' ? all : value === 'open' ? all - done : done}</span>
                  </Link>
                ))}
              </nav>
              <span className="progress">
                {done} of {all} complete
              </span>
            </div>
            <MutationForm label="Add task" className="add-task">
              <input type="hidden" name="intent" value="create-task" />
              <input type="hidden" name="projectId" value={project.id} />
              <label htmlFor="task-title" className="visually-hidden">
                Task title
              </label>
              <input
                id="task-title"
                name="title"
                maxLength={200}
                placeholder="What is the next small step?"
              />
            </MutationForm>

            {tasks.length ? (
              <ul className="task-list">
                {tasks.map((task) => (
                  <li key={task.id} className={task.completed ? 'completed' : ''}>
                    <div className="task-line">
                      <span className="task-indicator" aria-hidden="true">
                        {task.completed ? '✓' : ''}
                      </span>
                      <span className="task-title">{task.title}</span>
                      <MutationForm label={task.completed ? 'Reopen' : 'Mark done'} className="quiet">
                        <input type="hidden" name="intent" value="toggle-task" />
                        <input type="hidden" name="projectId" value={project.id} />
                        <input type="hidden" name="taskId" value={task.id} />
                        <input type="hidden" name="completed" value={String(!task.completed)} />
                      </MutationForm>
                    </div>
                    <details className="task-settings">
                      <summary>Edit task</summary>
                      <div className="settings-content">
                        <MutationForm label="Save task" key={task.title}>
                          <input type="hidden" name="intent" value="edit-task" />
                          <input type="hidden" name="projectId" value={project.id} />
                          <input type="hidden" name="taskId" value={task.id} />
                          <label htmlFor={`title-${task.id}`}>Task title</label>
                          <input
                            id={`title-${task.id}`}
                            name="title"
                            defaultValue={task.title}
                            maxLength={200}
                          />
                        </MutationForm>
                        <MutationForm
                          label="Delete task"
                          className="danger quiet"
                          confirmation={`Delete “${task.title}”?`}
                        >
                          <input type="hidden" name="intent" value="delete-task" />
                          <input type="hidden" name="projectId" value={project.id} />
                          <input type="hidden" name="taskId" value={task.id} />
                        </MutationForm>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-state">
                <span aria-hidden="true">✳</span>
                <h3>{status === 'all' ? 'A fresh page.' : 'A little breathing room.'}</h3>
                <p>
                  {status === 'all'
                    ? 'Add your first task and give this project a direction.'
                    : 'No tasks match this filter.'}
                </p>
              </div>
            )}

            <div className="pagination">
              {page > 1 ? <Link href={pageUrl(page - 1)}>← Previous page</Link> : <span />}
              <span>
                Page {page} of {pages}
              </span>
              {page < pages ? <Link href={pageUrl(page + 1)}>Next page →</Link> : <span />}
            </div>
          </section>
        ) : (
          <section className="empty-state">
            <h2>Your next idea belongs here.</h2>
            <p>Open “New project” and give it a name.</p>
          </section>
        )}
        <footer>
          <span>BUILT WITH CAMINTEJS</span>
          <span>Keep it simple. Make it yours.</span>
        </footer>
      </main>
    </div>
  );
}
