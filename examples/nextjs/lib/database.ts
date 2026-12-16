import 'server-only';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { Schema } from 'caminte';

export interface ProjectFields {
  id: number;
  name: string;
  description: string;
}

export interface TaskFields {
  id: number;
  projectId: number;
  title: string;
  completed: boolean;
}

async function openDatabase() {
  // Mutable runtime data must not be included in Next's deployment file tracing.
  const database = path.resolve(
    /* turbopackIgnore: true */ process.cwd(),
    process.env.DATABASE_FILE || 'data/notebook.sqlite',
  );
  mkdirSync(path.dirname(database), { recursive: true });
  const schema = new Schema('sqlite3', { database });
  const Project = schema.define<ProjectFields>('project', {
    name: { type: String },
    description: { type: Schema.Text, default: '' },
  });
  const Task = schema.define<TaskFields>('task', {
    title: { type: String },
    completed: { type: Boolean, default: false },
    projectId: { type: Number },
  });
  Project.validatesPresenceOf('name');
  Project.validatesLengthOf('name', { max: 100 });
  Project.validatesLengthOf('description', { max: 500, allowBlank: true });
  Task.validatesPresenceOf('title');
  Task.validatesLengthOf('title', { max: 200 });
  Project.hasMany(Task, { as: 'tasks', foreignKey: 'projectId' });
  Task.belongsTo(Project, { as: 'project', foreignKey: 'projectId' });

  try {
    await schema.autoupdate();
    return { schema, Project, Task };
  } catch (error) {
    await schema.disconnect();
    throw error;
  }
}

// Reuse the same initialization across concurrent requests and development reloads.
const shared = globalThis as typeof globalThis & { notebookDatabase?: ReturnType<typeof openDatabase> };

export function getDatabase() {
  shared.notebookDatabase ??= openDatabase().catch((error) => {
    delete shared.notebookDatabase;
    throw error;
  });
  return shared.notebookDatabase;
}

export async function closeDatabase() {
  if (shared.notebookDatabase) {
    const database = await shared.notebookDatabase;
    delete shared.notebookDatabase;
    await database.schema.disconnect();
  }
}
