/**
 * Health check endpoints for CodeForge wrapper server
 */

import { Router } from 'express';

const router = Router();

let runtimeReady = false;
let lastRuntimeCheck: string | null = null;

export function setRuntimeReady(ready: boolean) {
  runtimeReady = ready;
  lastRuntimeCheck = new Date().toISOString();
}

export function getRuntimeStatus() {
  return {
    ready: runtimeReady,
    lastCheck: lastRuntimeCheck
  };
}

// Basic health check
router.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'codeforge-agent',
    timestamp: new Date().toISOString()
  });
});

// Liveness probe
router.get('/live', (_req, res) => {
  res.json({
    status: 'alive',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Readiness probe
router.get('/ready', (_req, res) => {
  const status = getRuntimeStatus();
  if (status.ready) {
    res.json({
      status: 'ready',
      runtime: 'running',
      lastCheck: status.lastCheck,
      timestamp: new Date().toISOString()
    });
  } else {
    res.status(503).json({
      status: 'not_ready',
      runtime: 'not_started',
      message: 'Complete setup at /onboard to start the agent',
      lastCheck: status.lastCheck,
      timestamp: new Date().toISOString()
    });
  }
});

export default router;
