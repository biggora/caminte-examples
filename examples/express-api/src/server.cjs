const config = require('./config.cjs');
const { createApplication } = require('./app.cjs');

async function main() {
  const application = await createApplication(config);
  const server = application.app.listen(config.port, config.host);
  server.once('listening', () => {
    console.log(`Caminte API: http://${config.host}:${server.address().port}`);
    console.log('Sessions use memory and reset when this process stops.');
    if (process.send) process.send({ port: server.address().port });
  });
  server.once('error', async (error) => {
    console.error(error.message);
    await application.close();
    process.exitCode = 1;
  });

  let stopping = false;
  function shutdown() {
    if (stopping) return;
    stopping = true;
    server.close(async () => {
      try {
        await application.close();
      } catch (error) {
        console.error(error);
        process.exitCode = 1;
      }
      if (process.connected) process.disconnect();
    });
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  // IPC makes the same graceful path testable on Windows, without taskkill.
  process.on('message', (message) => {
    if (message === 'shutdown') shutdown();
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
  if (process.connected) process.disconnect();
});
