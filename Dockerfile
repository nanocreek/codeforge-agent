# =============================================================================
# CodeForge — Multi-stage build with Node.js wrapper + OpenHands runtime
# =============================================================================

# ─── Stage 1: Build TypeScript wrapper ──────────────────────────────────────
FROM node:24-bookworm-slim AS wrapper-builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json tsconfig.json ./
RUN npm install

COPY src/ ./src/
RUN npm run build

# ─── Stage 2: Production runtime ────────────────────────────────────────────
FROM node:24-bookworm-slim AS runtime

# Security: pin OpenHands >=1.5.0 (fixes CVE-2026-33718 command injection)
ARG OPENHANDS_VERSION=0.34.0

# Install runtime dependencies:
# - python3 + pip for OpenHands
# - docker.io for sandbox container management
# - git, curl, jq, gh for dev tooling
# - build tools for runtime npm installs
RUN apt-get update && apt-get install -y --no-install-recommends \
    tini curl ca-certificates \
    python3 python3-pip python3-venv \
    docker.io \
    git make g++ \
    jq gh \
    && rm -rf /var/lib/apt/lists/*

# Install OpenHands in a virtual environment
RUN python3 -m venv /opt/openhands-venv && \
    /opt/openhands-venv/bin/pip install --no-cache-dir "openhands-ai>=1.5.0,<2.0.0" && \
    /opt/openhands-venv/bin/pip install --no-cache-dir playwright && \
    /opt/openhands-venv/bin/playwright install chromium || true

ENV PATH="/opt/openhands-venv/bin:${PATH}"
ENV PYTHONPATH="/opt/openhands-venv/lib/python3.11/site-packages"

# Copy Node.js wrapper from builder
WORKDIR /app
COPY --from=wrapper-builder /app/dist ./dist
COPY --from=wrapper-builder /app/node_modules ./node_modules
COPY package.json ./

# Create non-root user
RUN groupadd --system --gid 1001 codeforge && \
    useradd --system --uid 1001 --gid codeforge --shell /bin/bash --create-home codeforge

# Setup persistent data directories
ENV CODEFORGE_STATE_DIR=/data/.codeforge
ENV CODEFORGE_WORKSPACE_DIR=/data/workspace
ENV HOME=/data
ENV PORT=8080
ENV OPENHANDS_PORT=3000

RUN mkdir -p /data/.codeforge /data/workspace /data/.npm-global && \
    chown -R codeforge:codeforge /data

# npm global installs persist on the volume
ENV NPM_CONFIG_PREFIX=/data/.npm-global
ENV PATH="/data/.npm-global/bin:${PATH}"

USER codeforge

EXPOSE 8080

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/server.js"]
