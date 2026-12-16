const path = require('node:path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env'), quiet: true });

const root = path.resolve(__dirname, '..');

module.exports = {
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 3001),
  databaseFile: path.resolve(root, process.env.DATABASE_FILE || './data/projects.sqlite'),
  sessionDatabaseFile: process.env.SESSION_DATABASE_FILE
    ? path.resolve(root, process.env.SESSION_DATABASE_FILE)
    : undefined,
  sessionSecret: process.env.SESSION_SECRET,
  clientDirectory: path.resolve(root, process.env.CLIENT_DIRECTORY || '../react-vite/dist'),
};
