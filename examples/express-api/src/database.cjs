const fs = require('node:fs');
const path = require('node:path');
const { Schema } = require('caminte');

async function openDatabase(databaseFile) {
  fs.mkdirSync(path.dirname(databaseFile), { recursive: true });
  const schema = new Schema('sqlite3', { database: databaseFile });
  const Project = require('../models/Project')(schema);
  const Task = require('../models/Task')(schema);

  Project.hasMany(Task, { as: 'tasks', foreignKey: 'projectId' });
  Task.belongsTo(Project, { as: 'project', foreignKey: 'projectId' });

  try {
    // Finish creating tables before the HTTP server can accept requests.
    await schema.autoupdate();
    return { schema, Project, Task };
  } catch (error) {
    await schema.disconnect();
    throw error;
  }
}

module.exports = { openDatabase };
