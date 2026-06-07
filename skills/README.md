# CodeForge Skills

Skills are markdown-based expertise packages that the agent can reference during conversations.

## How Skills Work

Each skill is a directory containing:
- `SKILL.md` — The expertise content (markdown with YAML frontmatter)

### Frontmatter Format

```yaml
---
name: skill-name
description: When to use this skill (natural language trigger)
metadata:
  version: 1.0.0
---
```

The `description` field is critical — it tells the agent *when* to load and use this skill.

## Adding a New Skill

1. Create a directory: `mkdir skills/my-skill`
2. Write `SKILL.md` with frontmatter + content
3. Restart the agent — skills are auto-discovered

## Built-in Skills

| Skill | Category | Description |
|-------|----------|-------------|
| `code-review` | Development | PR review, style, security audit |
| `debugging` | Development | Systematic bug diagnosis |
| `refactoring` | Development | Code modernization |
| `testing` | Development | Test generation, TDD |
| `architecture` | Development | System design, APIs |
| `ci-cd` | DevOps | GitHub Actions, pipelines |
| `docker` | DevOps | Containerization |
| `typescript` | Languages | TypeScript best practices |
| `python` | Languages | Pythonic patterns |
| `security-audit` | Security | Vulnerability scanning |
