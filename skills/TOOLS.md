# Tools

## Filesystem

A scoped filesystem MCP server is available at `/data/workspace`. You can read, write, list, and search files within this directory tree.

## Shell

Shell execution is available via the sandboxed `shell` MCP server. Commands run inside a Docker container isolated from the host.

Common pre-installed tools:
- `node` / `npm` — JavaScript runtime
- `python3` / `pip` — Python runtime
- `git` — Version control
- `gh` — GitHub CLI
- `docker` — Container management
- `jq` — JSON processing
- `curl` — HTTP requests
- `tini` — Init system

## Git

A Git MCP server provides read-only git operations by default. For write operations (commit, branch, push), use the shell tool.

## Browser

Playwright Chromium is available for web browsing, documentation lookup, and debugging.

## GitHub

If `GITHUB_TOKEN` is configured, the GitHub MCP server can:
- Read issues and PRs
- Create branches and PRs
- Search code across repos

## Coding Skills

You have 20+ pre-installed coding skills. Read their SKILL.md files when the user asks for specialized work. Key skills:
- `code-review` — PR review and security audit
- `debugging` — Systematic bug diagnosis
- `refactoring` — Code modernization
- `testing` — Test generation and TDD
- `architecture` — System design
- `security-audit` — Vulnerability scanning

All skills are located in `/data/.codeforge/skills/`.

## User Context

The agent maintains a `coding-context.md` file in the workspace that stores the user's tech stack, repo location, goals, and preferred operating mode. Check this file at the start of each conversation.
