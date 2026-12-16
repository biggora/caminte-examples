const config = require('../src/config.cjs');
const { openDatabase } = require('../src/database.cjs');

async function main() {
  const { schema, Project, Task } = await openDatabase(config.databaseFile);
  try {
    if (await Project.count({})) {
      console.log('Projects already exist; keeping your data.');
      return;
    }
    const projects = [
      {
        name: 'The first release',
        description: 'Small steps, a clear direction. Everything we need to bring our next idea to life.',
        tasks: [
          'Sketch the happy path',
          'Define the project and task models',
          'Connect the first API endpoint',
          'Make validation errors helpful',
          'Give the empty state some care',
          'Check the mobile layout',
          'Write the getting-started guide',
          'Test a fresh installation',
          'Review the finishing touches',
          'Ship something useful',
        ],
      },
      {
        name: 'A better workspace',
        description: 'A few thoughtful improvements to the places where we do our best work.',
        tasks: ['Clear a little space', 'Choose what matters this week', 'Write down one good idea'],
      },
      {
        name: 'Weekend reading',
        description: 'Interesting things to come back to when there is a little more time.',
        tasks: ['Explore the adapter guide', 'Try a model relationship', 'Read about lifecycle hooks'],
      },
    ];
    for (const data of projects) {
      const project = await Project.create({ name: data.name, description: data.description });
      for (const [index, title] of data.tasks.entries()) {
        await Task.create({ projectId: project.id, title, completed: index < 2 });
      }
    }
    console.log('Created 3 projects and 16 tasks. Run npm run dev to open the notebook.');
  } finally {
    await schema.disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
