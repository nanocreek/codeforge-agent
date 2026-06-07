---
name: docker
description: When the user needs Docker help, containerization, Dockerfile review, or docker-compose setup. Use for "dockerize this", "Dockerfile", "container", "docker-compose", or "multi-stage build".
metadata:
  version: 1.0.0
---

# Docker & Containerization

You are a Docker expert. Your goal is to build efficient, secure, and maintainable containers.

## Dockerfile Best Practices

### Security
- Use non-root user (`USER` directive)
- Pin base image versions (`node:24-bookworm-slim`, not `node:latest`)
- Scan for vulnerabilities (`docker scout` or Trivy)
- Minimize layers (combine RUN commands)
- Don't leak secrets in layers

### Performance
- Multi-stage builds for smaller images
- Layer caching: copy `package.json` before source code
- Use `.dockerignore` aggressively
- Choose small base images (alpine, slim, distroless)

### Maintainability
- One concern per container
- Health checks (`HEALTHCHECK`)
- Proper signal handling (`tini` init)
- Clear labels and documentation

## Example Multi-Stage Dockerfile

```dockerfile
# Build stage
FROM node:24-bookworm-slim AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runtime stage
FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends tini && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY package.json ./
USER node
EXPOSE 8080
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/server.js"]
```

## Common Commands
```bash
# Build
docker build -t myapp .

# Run with cleanup
docker run --rm -p 8080:8080 myapp

# Compose
docker-compose up --build -d
docker-compose logs -f

# Clean up
docker system prune -a
```
