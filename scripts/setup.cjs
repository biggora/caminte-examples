const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');

const directory = path.resolve(__dirname, '../examples/express-api');
const destination = path.join(directory, '.env');
if (!fs.existsSync(destination)) {
  const template = fs.readFileSync(path.join(directory, '.env.example'), 'utf8');
  fs.writeFileSync(
    destination,
    template.replace('SESSION_SECRET=', `SESSION_SECRET=${randomBytes(32).toString('hex')}`),
  );
  console.log('Created examples/express-api/.env with a random session secret.');
} else {
  console.log('Keeping the existing examples/express-api/.env.');
}
