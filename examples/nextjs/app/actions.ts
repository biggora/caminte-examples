'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getDatabase } from '../lib/database';

class InputError extends Error {}

function text(data: FormData, name: string, maximum: number, optional = false) {
  const value = data.get(name) ?? (optional ? '' : null);
  if (typeof value !== 'string' || value.trim().length > maximum || (!optional && !value.trim())) {
    throw new InputError(`${name} must be ${optional ? 'at most' : 'between 1 and'} ${maximum} characters.`);
  }
  return value.trim();
}

function id(data: FormData, name: string) {
  const value = data.get(name);
  if (
    typeof value !== 'string' ||
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < 1
  ) {
    throw new InputError(`Invalid ${name}.`);
  }
  return Number(value);
}

export async function mutate(_previous: { error: string | null }, data: FormData) {
  let destination: string | undefined;
  try {
    const intent = data.get('intent');
    const { Project, Task } = await getDatabase();
    if (intent === 'create-project') {
      const project = await Project.create({
        name: text(data, 'name', 100),
        description: text(data, 'description', 500, true),
      });
      destination = `/?project=${project.id}`;
    } else {
      const project = await Project.findById(id(data, 'projectId'));
      if (!project) throw new InputError('Project not found. Reload the notebook.');

      if (intent === 'edit-project') {
        await project.updateAttributes({
          name: text(data, 'name', 100),
          description: text(data, 'description', 500, true),
        });
      } else if (intent === 'delete-project') {
        await Task.remove({ where: { projectId: project.id } });
        await project.destroy();
        destination = '/';
      } else if (intent === 'create-task') {
        await Task.create({ title: text(data, 'title', 200), projectId: project.id, completed: false });
        destination = `/?project=${project.id}`;
      } else {
        const task = await Task.findById(id(data, 'taskId'));
        if (!task || task.projectId !== project.id) throw new InputError('Task not found in this project.');
        if (intent === 'edit-task') {
          await task.updateAttributes({ title: text(data, 'title', 200) });
        } else if (intent === 'toggle-task') {
          const completed = data.get('completed');
          if (completed !== 'true' && completed !== 'false') throw new InputError('Invalid task status.');
          await task.updateAttributes({ completed: completed === 'true' });
        } else if (intent === 'delete-task') {
          await task.destroy();
        } else {
          throw new InputError('Unknown action.');
        }
      }
    }
  } catch (error) {
    if (error instanceof InputError) return { error: error.message };
    console.error('Notebook mutation failed:', error);
    return { error: 'Could not save your changes. Please try again.' };
  }

  revalidatePath('/');
  // redirect throws a framework control-flow exception; keep it outside catch.
  if (destination) redirect(destination);
  return { error: null };
}
