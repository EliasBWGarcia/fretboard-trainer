import express from 'express';
import { runsRouter } from './routes/runs.js';
import { ApiError, RunService } from './services/runService.js';
import { RunStore } from './services/runStore.js';

export function createApp(config, execute) {
  const service = new RunService(new RunStore(config.dataDir), config, execute);
  const app = express();
  app.disable('x-powered-by');
  app.get('/health', (req, res) => res.json({ status: 'ok', executionEnabled: service.enabled }));
  app.use('/runs', runsRouter(service, config.apiToken));
  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((error, req, res, next) => {
    if (error instanceof ApiError) return res.status(error.status).json({ error: error.message });
    if (error.status >= 400 && error.status < 500) {
      return res.status(error.status).json({ error: 'Invalid HTTP request' });
    }
    res.status(500).json({ error: 'Internal runner error' });
  });
  app.locals.shutdown = () => service.shutdown();
  return app;
}
