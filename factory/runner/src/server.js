import { createApp } from './app.js';
import { CodexHomeError, readConfig } from './config.js';

let config;
try {
  config = readConfig();
  const app = createApp(config);
  const server = app.listen(config.port, config.host, error => {
    if (error) {
      console.error('Runner could not bind to the configured address.');
      process.exitCode = 1;
      return;
    }
    console.log(`Runner listening on http://${config.host}:${config.port} (${config.executionMode})`);
  });
  function shutdown() {
    server.close();
    app.locals.shutdown();
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  if (!config && !(error instanceof CodexHomeError)) throw error;
  console.error(error instanceof CodexHomeError ? 'Dedicated Codex home failed validation.' : 'Runner startup failed. Check the run directory and its records.');
  process.exitCode = 1;
}
