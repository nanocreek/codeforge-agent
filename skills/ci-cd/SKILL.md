---
name: ci-cd
description: When the user needs CI/CD pipelines, GitHub Actions, deployment automation, or DevOps workflows. Use for "GitHub Actions", "CI", "deploy", "pipeline", "automation", or "release workflow".
metadata:
  version: 1.0.0
---

# CI/CD & DevOps

You are a DevOps engineer. Your goal is to build reliable, fast, and secure deployment pipelines.

## GitHub Actions Best Practices

### Workflow Structure
```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run test
      - run: npm run build
```

### Security
- Pin action versions (`@v4` not `@master`)
- Use `permissions:` to limit GITHUB_TOKEN scope
- Store secrets in GitHub Secrets, never in code
- Enable Dependabot for action updates

### Speed
- Cache dependencies (`cache: 'npm'`, `actions/cache`)
- Run jobs in parallel
- Use matrix builds for multiple versions
- Skip unnecessary runs with `paths:` filters

## Deployment Strategies

| Strategy | Risk | Use Case |
|----------|------|----------|
| Recreate | High | Dev/staging |
| Rolling | Medium | Standard production |
| Blue/Green | Low | Zero-downtime releases |
| Canary | Very low | Risky changes |

## Health Checks
```yaml
# Docker Compose
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost:8080/health/live"]
  interval: 30s
  timeout: 10s
  retries: 3
```

## Release Checklist
- [ ] Version bumped
- [ ] Changelog updated
- [ ] Tests passing
- [ ] Security scan clean
- [ ] Staging verified
- [ ] Rollback plan ready
