import http from 'node:http';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { createApp } from './app.js';
import { attachRealtime } from './realtime.js';

try {
  await connectDb();
  const server = http.createServer(createApp());
  attachRealtime(server);
  server.listen(env.port, () => console.log(`API listening on http://localhost:${env.port}`));
} catch (err) {
  console.error('Failed to start server:', err.message);
  process.exit(1);
}
