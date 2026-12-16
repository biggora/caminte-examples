// Ask the real Next CLI to use its normal SIGTERM handler on Windows too.
process.on('message', (message) => {
  if (message === 'shutdown') process.emit('SIGTERM', 'SIGTERM');
});
process.argv = [process.execPath, require.resolve('next/dist/bin/next'), ...process.argv.slice(2)];
require('next/dist/bin/next');
