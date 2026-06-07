/**
 * CodeForge Wrapper Server
 *
 * Express server that:
 * 1. Exposes health check endpoints
 * 2. Protects /onboard and /lite with SETUP_PASSWORD
 * 3. Spawns and monitors OpenHands runtime
 * 4. Reverse proxies traffic to OpenHands
 * 5. Handles WebSocket upgrades
 */

import express from 'express';
import { createServer } from 'http';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import archiver from 'archiver';

import healthRouter, { setRuntimeReady } from './health.js';
import { createAuthMiddleware } from './auth.js';
import { createProxy } from './proxy.js';
import { parse as parseCookies } from './cookie-parser.js';
import {
  startRuntime,
  stopRuntime,
  isRuntimeRunning,
  getRuntimeInfo,
  getRuntimeTarget,
  getRuntimePort
} from './openhands-bridge.js';
import { CHANNELS } from './channels.js';

const PORT = parseInt(process.env.PORT || '8080', 10);
const SETUP_PASSWORD = process.env.SETUP_PASSWORD;
function ensureDir(dir: string): string {
  try {
    mkdirSync(dir, { recursive: true });
    return dir;
  } catch (err: any) {
    if (err.code === 'EACCES' || err.code === 'EPERM') {
      const fallback = join(process.cwd(), '.local-data', dir.replace(/^\//, '').replace(/\//g, '-'));
      mkdirSync(fallback, { recursive: true });
      console.log(`Permission denied for ${dir}, using fallback: ${fallback}`);
      return fallback;
    }
    throw err;
  }
}

let CODEFORGE_STATE_DIR = process.env.CODEFORGE_STATE_DIR || '/data/.codeforge';
let CODEFORGE_WORKSPACE_DIR = process.env.CODEFORGE_WORKSPACE_DIR || '/data/workspace';

CODEFORGE_STATE_DIR = ensureDir(CODEFORGE_STATE_DIR);
CODEFORGE_WORKSPACE_DIR = ensureDir(CODEFORGE_WORKSPACE_DIR);

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Cookie parser
app.use((req, _res, next) => {
  req.cookies = parseCookies(req.headers.cookie || '');
  next();
});

// Health checks
app.use('/health', healthRouter);

// Auth middleware
const authMiddleware = createAuthMiddleware(SETUP_PASSWORD!);

// Create proxy to OpenHands
const { middleware: proxyMiddleware, upgradeHandler } = createProxy(getRuntimeTarget);

// ─────────────────────────────────────────────
// Onboarding & Dashboard (simplified HTML)
// ─────────────────────────────────────────────

function getOnboardHTML(): string {
  const isConfigured = existsSync(join(CODEFORGE_STATE_DIR, 'config.toml'));
  const running = isRuntimeRunning();
  const info = getRuntimeInfo();

  const channelsHtml = CHANNELS.map((ch) => `
    <div style="margin:8px 0;padding:12px;border:1px solid #ddd;border-radius:8px;">
      <strong>${ch.displayName}</strong> — ${ch.description}
      ${ch.fields.map((f) => `
        <div style="margin-top:8px;">
          <label>${f.label}${f.required ? ' *' : ''}</label><br/>
          <input type="${f.type}" name="${ch.name}_${f.id}" placeholder="${f.placeholder || ''}" />
          ${f.help ? `<small style="color:#666;">${f.help}</small>` : ''}
        </div>
      `).join('')}
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>CodeForge Setup</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; background: #f5f5f5; }
    .card { background: white; padding: 24px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-bottom: 20px; }
    h1 { color: #1a1a1a; }
    h2 { color: #333; font-size: 1.2rem; margin-top: 24px; }
    button { background: #0066ff; color: white; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-size: 1rem; }
    button:hover { background: #0052cc; }
    button:disabled { background: #ccc; cursor: not-allowed; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; font-weight: 500; }
    .status.running { background: #d4edda; color: #155724; }
    .status.stopped { background: #f8d7da; color: #721c24; }
    input, select { padding: 8px 12px; border: 1px solid #ddd; border-radius: 6px; font-size: 1rem; width: 100%; max-width: 400px; box-sizing: border-box; margin-top: 4px; }
    label { font-weight: 500; color: #444; }
    small { display: block; margin-top: 2px; }
    pre { background: #f4f4f4; padding: 12px; border-radius: 6px; overflow-x: auto; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="card">
    <h1>🔧 CodeForge Setup</h1>
    <p>Configure your AI coding agent. Connect channels, set your LLM, and start building.</p>
    <div style="margin-top:16px;">
      <span class="status ${running ? 'running' : 'stopped'}">${running ? '● Running' : '○ Stopped'}</span>
      ${info.pid ? `<span style="margin-left:12px;color:#666;font-size:0.9rem;">PID: ${info.pid}</span>` : ''}
    </div>
  </div>

  <div class="card">
    <h2>1. LLM Configuration</h2>
    <p>Set your LLM provider and API key. Supports Claude, OpenAI, Gemini, and more via LiteLLM.</p>
    <form id="llmForm">
      <div style="margin:12px 0;">
        <label>Model</label>
        <select name="model">
          <option value="anthropic/claude-sonnet-4-5">Claude Sonnet 4.5</option>
          <option value="anthropic/claude-opus-4-6">Claude Opus 4.6</option>
          <option value="openai/gpt-4o">GPT-4o</option>
          <option value="openai/gpt-4o-mini">GPT-4o Mini</option>
          <option value="google/gemini-2.5-pro">Gemini 2.5 Pro</option>
          <option value="openrouter/auto">OpenRouter Auto</option>
        </select>
      </div>
      <div style="margin:12px 0;">
        <label>API Key</label>
        <input type="password" name="apiKey" placeholder="sk-..." />
      </div>
      <div style="margin:12px 0;">
        <label>Base URL (optional)</label>
        <input type="text" name="baseUrl" placeholder="https://api.openai.com/v1" />
      </div>
      <button type="submit">Save LLM Config</button>
    </form>
  </div>

  <div class="card">
    <h2>2. Messaging Channels</h2>
    <p>Connect where you want to chat with your coding agent.</p>
    <form id="channelsForm">
      ${channelsHtml}
      <button type="submit" style="margin-top:16px;">Save Channels</button>
    </form>
  </div>

  <div class="card">
    <h2>3. Start Agent</h2>
    <form action="/onboard/start" method="post">
      <button type="submit" ${running ? 'disabled' : ''}>${running ? 'Already Running' : '▶ Start CodeForge'}</button>
    </form>
    ${running ? `<form action="/onboard/stop" method="post" style="margin-top:12px;"><button type="submit" style="background:#dc3545;">⏹ Stop</button></form>` : ''}
  </div>

  <div class="card">
    <h2>Workspace</h2>
    <pre>${CODEFORGE_WORKSPACE_DIR}</pre>
    <p style="color:#666;font-size:0.9rem;">Repos and code are stored here. Mount a persistent volume at <code>/data</code>.</p>
  </div>

  <script>
    document.getElementById('llmForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = await fetch('/onboard/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: fd.get('model'),
          apiKey: fd.get('apiKey'),
          baseUrl: fd.get('baseUrl')
        })
      });
      const data = await res.json();
      alert(data.success ? 'Saved!' : 'Error: ' + data.error);
    });
  </script>
</body>
</html>`;
}

// ─────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────

app.get('/login', (req, res) => {
  const redirect = req.query.redirect || '/onboard';
  if (req.cookies?.codeforge_auth === SETUP_PASSWORD) {
    return res.redirect(redirect as string);
  }
  res.send(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Login</title>
  <style>body{font-family:system-ui;max-width:400px;margin:80px auto;padding:20px;}
  .card{background:white;padding:32px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.1);}
  input{width:100%;padding:12px;margin:8px 0;border:1px solid #ddd;border-radius:8px;box-sizing:border-box;}
  button{width:100%;padding:12px;background:#0066ff;color:white;border:none;border-radius:8px;cursor:pointer;font-size:1rem;}
  .error{color:#dc3545;margin-top:8px;}</style>
</head><body>
  <div class="card">
    <h2>🔐 CodeForge Login</h2>
    <form method="post" action="/login?redirect=${encodeURIComponent(redirect as string)}">
      <input type="password" name="password" placeholder="Setup password" required autofocus />
      <button type="submit">Login</button>
      ${req.query.error ? '<p class="error">Invalid password</p>' : ''}
    </form>
  </div>
</body></html>`);
});

app.post('/login', (req, res) => {
  const { password } = req.body;
  const redirect = req.body.redirect || req.query.redirect || '/onboard';
  if (password === SETUP_PASSWORD) {
    res.cookie('codeforge_auth', password, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000
    });
    return res.redirect(redirect as string);
  }
  res.redirect(`/login?redirect=${encodeURIComponent(redirect as string)}&error=1`);
});

app.get('/onboard', authMiddleware, (_req, res) => {
  res.send(getOnboardHTML());
});

app.post('/onboard', authMiddleware, (_req, res) => {
  res.send(getOnboardHTML());
});

app.post('/onboard/start', authMiddleware, async (_req, res) => {
  try {
    await startRuntime();
    setRuntimeReady(true);
    res.redirect('/onboard');
  } catch (err: any) {
    res.status(500).send(`<h2>Error starting runtime</h2><pre>${err.message}</pre><a href="/onboard">Back</a>`);
  }
});

app.post('/onboard/stop', authMiddleware, async (_req, res) => {
  try {
    await stopRuntime();
    setRuntimeReady(false);
    res.redirect('/onboard');
  } catch (err: any) {
    res.status(500).send(`<h2>Error stopping runtime</h2><pre>${err.message}</pre><a href="/onboard">Back</a>`);
  }
});

app.post('/onboard/api/config', authMiddleware, (req, res) => {
  try {
    const { model, apiKey, baseUrl } = req.body;
    const configPath = join(CODEFORGE_STATE_DIR, 'config.toml');

    const config = `
[core]
workspace_base = "${CODEFORGE_WORKSPACE_DIR}"
debug = false

[llm]
model = "${model || 'anthropic/claude-sonnet-4-5'}"
api_key = "${apiKey || ''}"
base_url = "${baseUrl || ''}"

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
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/onboard/export', authMiddleware, (_req, res) => {
  const archive = archiver('tar', { gzip: true });
  res.attachment('codeforge-backup.tar.gz');
  archive.pipe(res);
  if (existsSync(CODEFORGE_STATE_DIR)) {
    archive.directory(CODEFORGE_STATE_DIR, '.codeforge');
  }
  if (existsSync(CODEFORGE_WORKSPACE_DIR)) {
    archive.directory(CODEFORGE_WORKSPACE_DIR, 'workspace');
  }
  archive.finalize();
});

// Dashboard (/lite)
app.get('/lite', authMiddleware, (_req, res) => {
  const isConfigured = existsSync(join(CODEFORGE_STATE_DIR, 'config.toml'));
  if (!isConfigured) {
    return res.redirect('/onboard');
  }

  const info = getRuntimeInfo();
  res.send(`<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>CodeForge Dashboard</title>
  <style>body{font-family:system-ui;max-width:1000px;margin:0 auto;padding:20px;background:#f5f5f5;}
  .card{background:white;padding:20px;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,0.1);margin-bottom:16px;}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;}
  .metric{font-size:2rem;font-weight:700;color:#0066ff;}
  .label{color:#666;font-size:0.9rem;}
  .status{display:inline-block;padding:4px 12px;border-radius:12px;font-size:0.85rem;}
  .status.running{background:#d4edda;color:#155724;}
  .status.stopped{background:#f8d7da;color:#721c24;}
  button{padding:10px 20px;border:none;border-radius:8px;cursor:pointer;font-size:0.95rem;margin-right:8px;}
  .primary{background:#0066ff;color:white;} .danger{background:#dc3545;color:white;}
  iframe{width:100%;height:600px;border:1px solid #ddd;border-radius:8px;background:white;}</style>
</head><body>
  <div class="card"><h1>📊 CodeForge Dashboard</h1>
    <span class="status ${info.running ? 'running' : 'stopped'}">${info.running ? '● Running' : '○ Stopped'}</span>
    <div style="margin-top:16px;">
      <button class="primary" onclick="fetch('/lite/api/start',{method:'POST'}).then(()=>location.reload())" ${info.running ? 'disabled' : ''}>Start</button>
      <button class="danger" onclick="fetch('/lite/api/stop',{method:'POST'}).then(()=>location.reload())" ${!info.running ? 'disabled' : ''}>Stop</button>
      <button onclick="fetch('/lite/api/restart',{method:'POST'}).then(()=>location.reload())">Restart</button>
    </div>
  </div>
  <div class="grid">
    <div class="card"><div class="metric">${info.pid || '—'}</div><div class="label">Process ID</div></div>
    <div class="card"><div class="metric">${info.port || '—'}</div><div class="label">Port</div></div>
    <div class="card"><div class="metric">${info.startTime ? new Date(info.startTime).toLocaleTimeString() : '—'}</div><div class="label">Started</div></div>
  </div>
  ${info.running ? `<div class="card"><h3>OpenHands UI</h3><iframe src="/openhands/"></iframe></div>` : ''}
</body></html>`);
});

app.post('/lite/api/start', authMiddleware, async (_req, res) => {
  try {
    await startRuntime();
    setRuntimeReady(true);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/lite/api/stop', authMiddleware, async (_req, res) => {
  try {
    await stopRuntime();
    setRuntimeReady(false);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/lite/api/restart', authMiddleware, async (_req, res) => {
  try {
    if (isRuntimeRunning()) await stopRuntime();
    await startRuntime();
    setRuntimeReady(true);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Reverse proxy all other traffic to OpenHands
app.use('/', (req, res) => {
  if (!isRuntimeRunning()) {
    return res.status(503).json({
      error: 'Runtime not running',
      message: 'Start the agent at /onboard first'
    });
  }
  proxyMiddleware(req, res);
});

// Create HTTP server
const server = createServer(app);

// WebSocket upgrade
server.on('upgrade', (request, socket, head) => {
  if (!isRuntimeRunning()) {
    socket.destroy();
    return;
  }
  upgradeHandler(request, socket, head);
});

server.listen(PORT, () => {
  console.log(`CodeForge wrapper server listening on port ${PORT}`);
  console.log(`Workspace: ${CODEFORGE_WORKSPACE_DIR}`);
  console.log(`State: ${CODEFORGE_STATE_DIR}`);
  if (!SETUP_PASSWORD) {
    console.error('WARNING: SETUP_PASSWORD is not set. The setup wizard is UNPROTECTED.');
  }
});
