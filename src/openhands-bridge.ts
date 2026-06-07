/**
 * OpenHands Runtime Bridge
 *
 * Manages the OpenHands controller process, health checks,
 * and provides a typed interface for the wrapper server.
 */

import { spawn, type ChildProcess } from 'child_process';
import { existsSync, mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';

export interface RuntimeInfo {
  running: boolean;
  pid?: number;
  port: number;
  startTime?: string;
  version?: string;
}

let runtimeProcess: ChildProcess | null = null;
let isShuttingDown = false;
let runtimePort = parseInt(process.env.OPENHANDS_PORT || '3000', 10);
let startTime: string | null = null;

export function getRuntimePort(): number {
  return runtimePort;
}

export function getRuntimeTarget(): string {
  return `http://127.0.0.1:${runtimePort}`;
}

export function isRuntimeRunning(): boolean {
  return runtimeProcess !== null && !runtimeProcess.killed;
}

export function getRuntimeInfo(): RuntimeInfo {
  return {
    running: isRuntimeRunning(),
    pid: runtimeProcess?.pid,
    port: runtimePort,
    startTime: startTime || undefined
  };
}

export async function startRuntime(): Promise<void> {
  if (isRuntimeRunning()) {
    console.log('OpenHands runtime already running');
    return;
  }

  isShuttingDown = false;
  console.log(`Starting OpenHands runtime on port ${runtimePort}...`);

  const workspaceDir = process.env.CODEFORGE_WORKSPACE_DIR || '/data/workspace';
  const stateDir = process.env.CODEFORGE_STATE_DIR || '/data/.codeforge';

  mkdirSync(workspaceDir, { recursive: true });
  mkdirSync(stateDir, { recursive: true });

  // Write OpenHands config
  const configPath = join(stateDir, 'config.toml');
  const config = `
[core]
workspace_base = "${workspaceDir}"
debug = false

[llm]
model = "${process.env.LLM_MODEL || 'anthropic/claude-sonnet-4-5'}"
api_key = "${process.env.LLM_API_KEY || ''}"
base_url = "${process.env.LLM_BASE_URL || ''}"

[agent]
codeact_enable_llm_editor = true
enable_prompt_extensions = true

[sandbox]
type = "docker"
use_host_network = false

[security]
confirmation_mode = true
security_analyzer = ""
`;
  writeFileSync(configPath, config.trim());

  // Start OpenHands API server
  // Try multiple startup strategies for compatibility across versions
  const candidates = [
    // OpenHands 0.30+ headless server mode
    {
      cmd: 'openhands',
      args: ['--headless', '--port', String(runtimePort), '--host', '127.0.0.1'],
    },
    // Fallback: direct Python module
    {
      cmd: 'python3',
      args: ['-m', 'openhands.server.listen', '--port', String(runtimePort), '--host', '127.0.0.1'],
    },
    // Fallback: older CLI
    {
      cmd: 'python3',
      args: ['-c', `import openhands.server; openhands.server.start(port=${runtimePort}, host='127.0.0.1')`],
    }
  ];

  let started = false;
  for (const candidate of candidates) {
    if (started) break;
    try {
      console.log(`Trying: ${candidate.cmd} ${candidate.args.join(' ')}`);
      runtimeProcess = spawn(candidate.cmd, candidate.args, {
        env: {
          ...process.env,
          OPENHANDS_CONFIG_FILE: configPath,
          WORKSPACE_BASE: workspaceDir,
          PYTHONUNBUFFERED: '1'
        },
        stdio: ['ignore', 'pipe', 'pipe']
      });

      startTime = new Date().toISOString();

      runtimeProcess.stdout?.on('data', (data: Buffer) => {
        const text = data.toString().trim();
        if (text) console.log(`[openhands] ${text}`);
      });

      runtimeProcess.stderr?.on('data', (data: Buffer) => {
        const text = data.toString().trim();
        if (text) console.error(`[openhands] ${text}`);
      });

      runtimeProcess.on('error', (err) => {
        console.error(`OpenHands runtime error (${candidate.cmd}):`, err.message);
      });

      runtimeProcess.on('exit', (code, signal) => {
        console.log(`OpenHands runtime exited (code=${code}, signal=${signal})`);
        runtimeProcess = null;
        if (!isShuttingDown) {
          console.log('Runtime process exited unexpectedly');
        }
      });

      // Wait briefly then test health
      await new Promise((r) => setTimeout(r, 3000));
      const healthy = await checkHealth(runtimePort, 5000);
      if (healthy) {
        started = true;
        console.log(`OpenHands runtime started successfully via ${candidate.cmd}`);
      } else {
        console.log(`Health check failed for ${candidate.cmd}, trying next...`);
        if (runtimeProcess && !runtimeProcess.killed) {
          runtimeProcess.kill('SIGTERM');
        }
        runtimeProcess = null;
      }
    } catch (err: any) {
      console.error(`Failed to start with ${candidate.cmd}:`, err.message);
    }
  }

  if (!started) {
    throw new Error(
      'Could not start OpenHands runtime. Ensure openhands-ai is installed. ' +
      'Try: pip install "openhands-ai>=1.5.0"'
    );
  }

  // Full health wait
  await waitForRuntime(runtimePort, 60000);
  console.log('OpenHands runtime is ready');
}

export async function stopRuntime(): Promise<void> {
  if (!runtimeProcess) return;

  isShuttingDown = true;
  console.log('Stopping OpenHands runtime...');

  runtimeProcess.kill('SIGTERM');

  await new Promise<void>((resolve) => {
    const timeout = setTimeout(() => {
      if (runtimeProcess && !runtimeProcess.killed) {
        runtimeProcess.kill('SIGKILL');
      }
      resolve();
    }, 10000);

    runtimeProcess?.on('exit', () => {
      clearTimeout(timeout);
      resolve();
    });
  });

  runtimeProcess = null;
  startTime = null;
  console.log('OpenHands runtime stopped');
}

async function checkHealth(port: number, timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return true;
    } catch {
      // not ready
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

async function waitForRuntime(port: number, timeoutMs: number): Promise<void> {
  const healthy = await checkHealth(port, timeoutMs);
  if (healthy) return;
  throw new Error(`OpenHands runtime did not become ready within ${timeoutMs}ms`);
}

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down...');
  stopRuntime().then(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down...');
  stopRuntime().then(() => process.exit(0));
});
