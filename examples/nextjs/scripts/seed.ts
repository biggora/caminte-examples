import nextEnv from '@next/env';
import { getDatabase, closeDatabase } from '../lib/database.ts';

nextEnv.loadEnvConfig(process.cwd());

try {
  const { Project, Task } = await getDatabase();
  if (await Project.count({})) {
    console.log('Projects already exist; keeping your data.');
  } else {
    const release = await Project.create({
      name: 'The next chapter',
      description: 'A project notebook, rendered on the server. Small steps toward something worth making.',
    });
    for (const [index, title] of [
      'Read a model on the server',
      'Give the first idea a name',
      'Create a task with a Server Action',
      'Keep the database on the server',
      'Make validation useful',
      'Try filtering the notebook',
      'Check the narrow-screen layout',
      'Write down what you learned',
      'Test a production build',
      'Start the next chapter',
    ].entries()) {
      await Task.create({ title, projectId: release.id, completed: index < 2 });
    }
    const weekend = await Project.create({
      name: 'Weekend ideas',
      description: 'A little room for curiosity.',
    });
    await Task.create({ title: 'Follow an interesting idea', projectId: weekend.id, completed: false });
    console.log('Created 2 projects and 11 tasks.');
  }
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
