/**
 * Vercel Node.js Function adapter for the existing Express API.
 * All /api/* requests are rewritten to /api and handled by Express.
 */
import path from 'node:path';
import { createApp } from '../server.ts';

// Vercel's Node.js runtime supports node:sqlite on Node 22. The filesystem is
// ephemeral in serverless functions; use this only for a demo deployment.
process.env.DATABASE_PATH ||= '/tmp/skin-lesion-research.sqlite';

const { app } = createApp({
  dbPath: process.env.DATABASE_PATH,
  artifactsDir: process.env.ARTIFACTS_DIR || path.join(process.cwd(), 'artifacts'),
});

export default app;
