const path = require('node:path');

process.env.CLIENT_DIRECTORY = path.resolve(__dirname, '../examples/vue-vite/dist');
require('../examples/express-api/src/server.cjs');
