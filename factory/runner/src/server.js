import { createApp } from './app.js';
import { readConfig } from './config.js';

const config = readConfig();
try {
  createApp(config).listen(config.port, config.host, error => {
    if (error) {
      console.error('Runner could not bind to the configured address.');
      process.exitCode = 1;
      return;
    }
    console.log(`Runner listening on http://${config.host}:${config.port} (${config.executionMode})`);
  });
} catch {
  console.error('Runner startup failed. Check the run directory and its records.');
  process.exitCode = 1;
}
