# CodeForge — AI Coding Agent

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy)

Deploy a **complete AI software engineering team** to [Railway](https://railway.app) with one click. Built on [OpenHands](https://github.com/All-Hands-AI/OpenHands) with **20+ pre-installed coding skills**.

---

## What This Agent Does

This is not a generic chatbot. It is a **coding-native AI agent** that acts as your senior engineer:

| Role | What It Handles |
|------|-----------------|
| **Senior Engineer** | Debug, refactor, write features, review PRs |
| **DevOps** | CI/CD pipelines, Docker, infra-as-code |
| **Security Auditor** | Dependency scanning, secrets detection, OWASP |
| **Test Engineer** | Unit/integration tests, TDD, coverage |
| **Architect** | System design, API design, tech debt planning |

### Key Features

- 🏗️ **Sandboxed Execution** — Every task runs in an isolated Docker container
- 🧠 **SWE-bench Proven** — 68.4% verified score with Claude (real GitHub issues)
- 🔀 **GitHub Native** — Issue → branch → fix → test → PR, end-to-end
- 📋 **Planning Mode** — Approve the plan before any code is written
- 🤖 **Multi-Agent** — Spawn parallel sub-agents for large refactors
- 💬 **Multi-Channel** — Telegram, Discord, Slack, Web UI

---

## Quick Start

1. Click **Deploy on Railway** above
2. Set `SETUP_PASSWORD` (or let Railway auto-generate one)
3. Add a volume mounted at `/data` for persistent storage
4. Deploy and visit `https://your-app.railway.app/onboard`
5. Enter your password, configure LLM (Claude/OpenAI/Gemini), and start the agent
6. **Send your first message** — the agent will discover your project and start coding

---

## Architecture

```
User (Telegram/Discord/Slack/Web)
         │
         ▼
┌─────────────────────┐
│  Wrapper Server     │  ← Express 5, auth, dashboard
│  (Node.js/TypeScript)│
└─────────┬───────────┘
          │ proxy
┌─────────▼───────────┐
│  OpenHands Runtime  │  ← Agent loop, sandbox, MCP
│  (Python)           │
└─────────┬───────────┘
          │ Docker socket
┌─────────▼───────────┐
│  Sandbox Container  │  ← Isolated execution per task
│  (per conversation) │
└─────────────────────┘
```

---

## Pre-Bundled Coding Skills (20+)

All skills are **auto-enabled on startup**.

### Development
| Skill | Purpose |
|-------|---------|
| `code-review` | PR review, style checks, security audit |
| `debugging` | Systematic bug diagnosis, log analysis |
| `refactoring` | Code modernization, tech debt reduction |
| `testing` | Unit/integration test generation, TDD |
| `architecture` | Design patterns, system design, API design |

### DevOps
| Skill | Purpose |
|-------|---------|
| `ci-cd` | GitHub Actions, deployment pipelines |
| `docker` | Containerization, multi-stage builds |
| `infra-as-code` | Terraform, Pulumi |
| `monitoring` | Observability, alerting, SLOs |

### Languages
| Skill | Purpose |
|-------|---------|
| `typescript` | Type safety, DX, modern patterns |
| `python` | Pythonic patterns, typing |
| `rust` | Ownership, lifetimes |
| `go` | Concurrency, idiomatic Go |
| `sql` | Query optimization |

### Security
| Skill | Purpose |
|-------|---------|
| `security-audit` | Dependency vulns, secrets scanning |
| `secure-coding` | OWASP, input validation |

---

## Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `SETUP_PASSWORD` | Password for `/onboard` and `/lite` | — | **Yes** |
| `LLM_MODEL` | LiteLLM model string | `anthropic/claude-sonnet-4-5` | No |
| `LLM_API_KEY` | API key for your LLM provider | — | **Yes** |
| `LLM_BASE_URL` | Custom base URL (OpenRouter, local) | — | No |
| `PORT` | Wrapper server port | `8080` | No |
| `OPENHANDS_PORT` | Internal OpenHands port | `3000` | No |
| `CODEFORGE_STATE_DIR` | Config and state directory | `/data/.codeforge` | No |
| `CODEFORGE_WORKSPACE_DIR` | Code storage directory | `/data/workspace` | No |

### LLM Providers

CodeForge uses [LiteLLM](https://docs.litellm.ai/) for universal model access:

```bash
# Anthropic Claude
LLM_MODEL=anthropic/claude-sonnet-4-5
LLM_API_KEY=sk-ant-...

# OpenAI
LLM_MODEL=openai/gpt-4o
LLM_API_KEY=sk-...

# OpenRouter (auto-routing)
LLM_MODEL=openrouter/auto
LLM_API_KEY=sk-or-...
LLM_BASE_URL=https://openrouter.ai/api/v1

# Local (Ollama)
LLM_MODEL=ollama/llama3.1
LLM_BASE_URL=http://host.docker.internal:11434
```

---

## Local Development

```bash
# Clone
git clone <repo-url>
cd codeforge-agent

# Install dependencies
npm install

# Copy env
cp .env.example .env
# Edit .env with your SETUP_PASSWORD and LLM_API_KEY

# Run with docker-compose (includes OpenHands runtime)
docker-compose up --build

# Or run wrapper only (requires separate OpenHands)
npm run dev
```

Access at http://localhost:8080/onboard

---

## Security

- **Sandboxed execution** — All code runs inside Docker containers, isolated from the host
- **Password-protected** management endpoints (`SETUP_PASSWORD`)
- **Planning mode** — Agent proposes plans before executing; you approve/reject
- **Non-root container** — Runtime runs as `codeforge:codeforge` (UID 1001)
- **No OpenClaw** — We do not use OpenClaw (CVE-2026-25253, abandoned, no sandboxing)

---

## Why Not OpenClaw?

| | OpenClaw | CodeForge |
|--|----------|-----------|
| **Security** | CVE-2026-25253 (Critical RCE), 40K+ exposed instances | Sandboxed Docker execution |
| **Coding focus** | General computer-use agent | Purpose-built for software engineering |
| **SWE-bench** | N/A | 68.4% verified |
| **Sandboxing** | None (runs as host user) | Docker per task |
| **Maintenance** | Founder left for OpenAI | Active ($18.8M funded) |
| **GitHub PRs** | Manual shell | Native workflow |

---

## License

MIT License — see [LICENSE](LICENSE) for details.

---

Made for developers who want AI that actually ships code.
