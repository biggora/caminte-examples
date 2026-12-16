const fs = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const express = require('express');
const session = require('express-session');
const { ValidationError } = require('caminte');
const CaminteStore = require('connect-caminte')(session);
const { openDatabase } = require('./database.cjs');

function httpError(status, message, fields) {
  return Object.assign(new Error(message), { status, fields });
}

function positiveInteger(value, name) {
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
    throw httpError(400, `${name} must be a positive integer.`);
  }
  return Number(value);
}

function text(value, field, max, optional = false) {
  if (typeof value !== 'string' || value.trim().length > max || (!optional && !value.trim())) {
    const message = `${field} must be ${optional ? 'at most' : 'between 1 and'} ${max} characters.`;
    throw httpError(422, 'Please check the highlighted field.', { [field]: message });
  }
  return value.trim();
}

async function createApplication(options) {
  if (!options.sessionSecret) throw new Error('SESSION_SECRET is required. Run npm run setup first.');
  const { schema, Project, Task } = await openDatabase(options.databaseFile);
  const sessionDatabaseFile =
    options.sessionDatabaseFile || path.join(path.dirname(options.databaseFile), 'sessions.sqlite');
  fs.mkdirSync(path.dirname(sessionDatabaseFile), { recursive: true });
  const store = new CaminteStore({
    driver: 'sqlite3',
    db: { database: sessionDatabaseFile },
    clear_interval: 60,
    maxAge: 86400000,
  });
  store.on('error', (error) => console.error('Session store:', error.message));

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    // Both clients use the same origin as the API (Vite proxy in development).
    // Reject cross-origin writes to this local, cookie-based example.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('origin')) {
      if (req.get('origin') !== `${req.protocol}://${req.get('host')}`) {
        return next(httpError(403, 'Cross-origin writes are not allowed.'));
      }
    }
    next();
  });
  app.use(
    '/api',
    session({
      name: 'caminte.examples.sid',
      secret: options.sessionSecret,
      store,
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: 'lax', secure: false, maxAge: 86400000 },
    }),
  );

  async function projectById(value) {
    const project = await Project.findById(positiveInteger(value, 'projectId'));
    if (!project) throw httpError(404, 'Project not found.');
    return project;
  }

  async function taskById(req) {
    await projectById(req.params.projectId);
    const task = await Task.findById(positiveInteger(req.params.taskId, 'taskId'));
    if (!task || task.projectId !== Number(req.params.projectId)) throw httpError(404, 'Task not found.');
    return task;
  }

  app.get('/api/health', (req, res) => res.json({ status: 'ok', database: 'sqlite3', sessions: 'sqlite3' }));

  app.get('/api/projects', async (req, res) => {
    const projects = await Project.all({ order: 'id ASC' });
    res.json(projects.map((project) => project.toObject()));
  });

  app.post('/api/projects', async (req, res) => {
    const project = await Project.create({
      name: text(req.body?.name, 'name', 100),
      description: text(req.body?.description ?? '', 'description', 500, true),
    });
    res.status(201).json(project.toObject());
  });

  app.patch('/api/projects/:projectId', async (req, res) => {
    const project = await projectById(req.params.projectId);
    await project.updateAttributes({
      name: text(req.body?.name, 'name', 100),
      description: text(req.body?.description ?? '', 'description', 500, true),
    });
    res.json(project.toObject());
  });

  app.delete('/api/projects/:projectId', async (req, res) => {
    const project = await projectById(req.params.projectId);
    // Explicit deletion: hasMany does not imply a database cascade.
    await Task.remove({ where: { projectId: project.id } });
    await project.destroy();
    if (req.session.selectedProjectId === project.id) delete req.session.selectedProjectId;
    res.sendStatus(204);
  });

  app.get('/api/projects/:projectId/tasks', async (req, res) => {
    const project = await projectById(req.params.projectId);
    const status = req.query.status || 'all';
    if (!['all', 'open', 'done'].includes(status)) throw httpError(400, 'Unknown task status.');
    const page = positiveInteger(req.query.page ?? 1, 'page');
    const pageSize = 8;
    const where = { projectId: project.id };
    if (status !== 'all') where.completed = status === 'done';
    const [tasks, total, completed, all] = await Promise.all([
      Task.all({ where, order: 'id DESC', limit: pageSize, skip: (page - 1) * pageSize }),
      Task.count(where),
      Task.count({ projectId: project.id, completed: true }),
      Task.count({ projectId: project.id }),
    ]);
    res.json({ items: tasks.map((task) => task.toObject()), total, completed, all, page, pageSize });
  });

  app.post('/api/projects/:projectId/tasks', async (req, res) => {
    const project = await projectById(req.params.projectId);
    const task = await Task.create({
      title: text(req.body?.title, 'title', 200),
      projectId: project.id,
      completed: false,
    });
    res.status(201).json(task.toObject());
  });

  app.patch('/api/projects/:projectId/tasks/:taskId', async (req, res) => {
    const task = await taskById(req);
    const changes = {};
    if (req.body?.title !== undefined) changes.title = text(req.body.title, 'title', 200);
    if (req.body?.completed !== undefined) {
      if (typeof req.body.completed !== 'boolean') throw httpError(422, 'completed must be a boolean.');
      changes.completed = req.body.completed;
    }
    if (!Object.keys(changes).length) throw httpError(422, 'Provide title or completed.');
    await task.updateAttributes(changes);
    res.json(task.toObject());
  });

  app.delete('/api/projects/:projectId/tasks/:taskId', async (req, res) => {
    const task = await taskById(req);
    await task.destroy();
    res.sendStatus(204);
  });

  app.get('/api/session', async (req, res) => {
    const id = req.session.selectedProjectId;
    const project = id ? await Project.findById(id) : null;
    res.json({ selectedProjectId: project?.id ?? null });
  });

  app.put('/api/session', async (req, res) => {
    const project = await projectById(req.body?.selectedProjectId);
    req.session.selectedProjectId = project.id;
    await promisify(req.session.save).call(req.session);
    res.json({ selectedProjectId: project.id });
  });

  app.delete('/api/session', async (req, res) => {
    await promisify(req.session.destroy).call(req.session);
    res.clearCookie('caminte.examples.sid', { httpOnly: true, sameSite: 'lax', secure: false });
    res.sendStatus(204);
  });

  app.use('/api', (req, res, next) => next(httpError(404, 'API endpoint not found.')));
  if (options.clientDirectory && fs.existsSync(path.join(options.clientDirectory, 'index.html'))) {
    app.use(express.static(options.clientDirectory));
    app.get('/{*path}', (req, res) => res.sendFile(path.join(options.clientDirectory, 'index.html')));
  }

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof ValidationError) {
      return res.status(422).json({ error: 'Validation failed.', fields: error.details?.instance?.errors });
    }
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    res
      .status(status)
      .json({
        error: status >= 500 ? 'Something went wrong on the server.' : error.message,
        fields: error.fields,
      });
  });

  return {
    app,
    async close() {
      try {
        await promisify(store.shutdown).call(store);
      } finally {
        await schema.disconnect();
      }
    },
  };
}

module.exports = { createApplication };
